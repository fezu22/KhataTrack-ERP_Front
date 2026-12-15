import { escapeHtml, escapePdfText, formatPartyLocation, formatPKR, getTodayDate } from './appData.js';

// PURE-JS MULTI-PAGE A5 PDF GENERATOR (COMPLETE STATEMENT)
// ============================================================================
const generateA5StatementPdfBlob = ({
  shopName,
  shopWhatsapp,
  party,
  statements,
  docNumber,
  openingBalance = 0,
  dateRangeLabel = 'All Time'
}) => {
  const isCustomer = party.type === 'customer';
  const totalPlus = statements
    .filter((r) => r.type === 'plus')
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const totalMinus = statements
    .filter((r) => r.type === 'minus')
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const closingBalance =
    statements.length > 0 ? statements[statements.length - 1].runningBalance : openingBalance;

  const pageChunks = [];
  if (statements.length === 0) {
    pageChunks.push([]);
  } else {
    const firstPageLimit = 17;
    const nextPageLimit = 25;
    pageChunks.push(statements.slice(0, firstPageLimit));
    for (let i = firstPageLimit; i < statements.length; i += nextPageLimit) {
      pageChunks.push(statements.slice(i, i + nextPageLimit));
    }
  }

  const pageStreams = pageChunks.map((rows, pageIdx) => {
    const lines = [];
    const addText = (x, y, size, fontKey, text) => {
      lines.push(`BT /${fontKey} ${size} Tf ${x} ${y} Td (${escapePdfText(text)}) Tj ET`);
    };
    const addLine = (x1, y1, x2, y2) => {
      lines.push(`${x1} ${y1} m ${x2} ${y2} l S`);
    };

    let y;
    if (pageIdx === 0) {
      addText(24, 564, 13.5, 'F2', shopName || 'Iftikhar Textile');
      addText(24, 550, 8, 'F1', `Shop WhatsApp: ${shopWhatsapp || 'N/A'}`);
      addText(
        235,
        564,
        10,
        'F2',
        isCustomer ? 'CUSTOMER FULL STATEMENT' : 'SUPPLIER FULL STATEMENT'
      );
      addText(235, 550, 8, 'F1', `Doc #: ${docNumber} | Date: ${getTodayDate()}`);
      addLine(24, 541, 395, 541);

      addText(24, 526, 9.5, 'F2', `${isCustomer ? 'Customer' : 'Supplier'}: ${party.name}`);
      addText(24, 514, 8, 'F1', `Phone: ${party.phone || 'N/A'} | Period: ${dateRangeLabel}`);
      addText(24, 502, 8, 'F1', `Address: ${formatPartyLocation(party).slice(0, 56)}`);

      const netLabel = isCustomer ? 'Closing Receivable' : 'Closing Payable';
      addText(270, 526, 8, 'F1', netLabel);
      addText(270, 511, 11.5, 'F2', formatPKR(closingBalance));
      addLine(24, 492, 395, 492);

      addText(24, 479, 7.5, 'F1', `Opening: ${formatPKR(openingBalance)}`);
      addText(
        130,
        479,
        7.5,
        'F2',
        `${isCustomer ? 'Bills' : 'Purchases'} (+): ${formatPKR(totalPlus)}`
      );
      addText(262, 479, 7.5, 'F2', `Paid/Ret (-): ${formatPKR(totalMinus)}`);
      addLine(24, 471, 395, 471);

      addText(24, 458, 7.5, 'F2', 'DATE');
      addText(76, 458, 7.5, 'F2', 'PARCHI / DETAIL');
      addText(224, 458, 7.5, 'F2', 'BILL (+)');
      addText(282, 458, 7.5, 'F2', 'PAID (-)');
      addText(340, 458, 7.5, 'F2', 'BALANCE');
      addLine(24, 452, 395, 452);
      y = 438;
    } else {
      addText(24, 564, 10, 'F2', `${shopName || 'Iftikhar Textile'} — ${party.name}`);
      addText(295, 564, 8, 'F1', `Page ${pageIdx + 1} of ${pageChunks.length}`);
      addLine(24, 554, 395, 554);

      addText(24, 541, 7.5, 'F2', 'DATE');
      addText(76, 541, 7.5, 'F2', 'PARCHI / DETAIL');
      addText(224, 541, 7.5, 'F2', 'BILL (+)');
      addText(282, 541, 7.5, 'F2', 'PAID (-)');
      addText(340, 541, 7.5, 'F2', 'BALANCE');
      addLine(24, 535, 395, 535);
      y = 521;
    }

    if (rows.length === 0) {
      addText(24, y, 8.5, 'F1', 'No ledger entries recorded in this period.');
    } else {
      rows.forEach((row) => {
        const prefix = row.parchiNo ? `[${row.parchiNo}] ` : '';
        const detail = `${prefix}${row.note || row.category}`.slice(0, 31);
        addText(24, y, 7.5, 'F1', row.date || '');
        addText(76, y, 7.5, 'F1', detail);
        addText(224, y, 7.5, 'F2', row.type === 'plus' ? formatPKR(row.amount) : '-');
        addText(282, y, 7.5, 'F2', row.type === 'minus' ? formatPKR(row.amount) : '-');
        addText(340, y, 7.5, 'F1', formatPKR(row.runningBalance));
        y -= 17;
      });
    }

    addLine(24, 46, 395, 46);
    addText(24, 33, 7.5, 'F1', `Iftikhar Textile CRP • Page ${pageIdx + 1}/${pageChunks.length}  •  Software by Faraz 03197794021`);
    addText(282, 33, 7.5, 'F2', `Closing: ${formatPKR(closingBalance)}`);
    return lines.join('\n');
  });

  const kidsRefs = pageStreams.map((_, idx) => `${5 + idx * 2} 0 R`).join(' ');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    `2 0 obj\n<< /Type /Pages /Kids [${kidsRefs}] /Count ${pageStreams.length} >>\nendobj\n`,
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n'
  ];

  pageStreams.forEach((streamContent, idx) => {
    const pageObjId = 5 + idx * 2;
    const streamObjId = 6 + idx * 2;
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 419.53 595.28] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamObjId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${streamObjId} 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`
    );
  });

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
};

// ============================================================================
// PRINT HELPERS (HIDDEN IFRAME — CLEAN A4 PRINTOUTS WITHOUT POPUP BLOCKERS)
// ============================================================================
const triggerHiddenIframePrint = (html) => {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const docObj = iframe.contentWindow?.document;
  if (docObj) {
    docObj.open();
    docObj.write(html);
    docObj.close();
    setTimeout(() => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } catch (err) {
        console.error('Print error:', err);
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 1500);
      }
    }, 250);
  }
};

const printFullPartyStatementHtml = ({
  shopName,
  shopWhatsapp,
  party,
  rows,
  openingBalance,
  totalPlus,
  totalMinus,
  closingBalance,
  dateRangeLabel
}) => {
  const isCustomer = party.type === 'customer';
  const docTitle = isCustomer
    ? 'CUSTOMER COMPLETE KHATA STATEMENT'
    : 'SUPPLIER COMPLETE KHATA STATEMENT';
  const plusColLabel = isCustomer ? 'Udhar / Bill (+)' : 'Purchase Bill (+)';
  const minusColLabel = isCustomer ? 'Received (-)' : 'Paid / Return (-)';
  const netLabel = isCustomer ? 'Closing Receivable (Lena Hai)' : 'Closing Payable (Dena Hai)';

  const rowsHtml =
    rows.length === 0
      ? `<tr><td colspan="7" style="text-align:center;color:#64748b;padding:16px;">No ledger entries found in this period.</td></tr>`
      : rows
          .map(
            (r, idx) => `
          <tr>
            <td style="text-align:center;color:#64748b;">${idx + 1}</td>
            <td style="white-space:nowrap;">${escapeHtml(r.date || '')}</td>
            <td style="white-space:nowrap;">
              ${r.parchiNo ? `<strong>${escapeHtml(r.parchiNo)}</strong>` : '—'}
              ${
                r.dueDate
                  ? `<div style="font-size:9px;color:#b45309;">Vaada: ${escapeHtml(r.dueDate)}</div>`
                  : ''
              }
            </td>
            <td>
              <div style="white-space:pre-line;">${escapeHtml(r.note || r.category)}</div>
              <div style="font-size:9px;color:#64748b;">${escapeHtml(r.category)}</div>
            </td>
            <td style="text-align:right;font-weight:700;color:#047857;white-space:nowrap;">${
              r.type === 'plus' ? escapeHtml(formatPKR(r.amount)) : '—'
            }</td>
            <td style="text-align:right;font-weight:700;color:#b91c1c;white-space:nowrap;">${
              r.type === 'minus' ? escapeHtml(formatPKR(r.amount)) : '—'
            }</td>
            <td style="text-align:right;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(
              formatPKR(r.runningBalance)
            )}</td>
          </tr>`
          )
          .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(party.name)} - Full Khata Statement</title>
  <style>
    @page { size: A4; margin: 13mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; font-size: 11.5px; margin: 0; }
    .doc-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 10px; margin-bottom: 12px; }
    .shop-name { font-size: 18px; font-weight: 800; color: #0f766e; margin: 0; }
    .meta { font-size: 10.5px; color: #475569; margin: 2px 0 0; }
    .party-box { display: flex; justify-content: space-between; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; margin-bottom: 12px; }
    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
    .summary-card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 10px; background: #ffffff; }
    .summary-card .label { font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .summary-card .val { font-size: 13px; font-weight: 800; margin-top: 3px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 7px; text-align: left; font-size: 10.5px; vertical-align: top; }
    th { background: #f1f5f9; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.04em; color: #334155; }
    tfoot td { background: #f0fdfa; font-weight: 800; border-top: 2px solid #0f766e; }
    .footer-sign { margin-top: 24px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
    .sign-line { width: 160px; border-top: 1px solid #94a3b8; padding-top: 4px; text-align: center; }
  </style>
</head>
<body>
  <div class="doc-header">
    <div>
      <p class="shop-name">${escapeHtml(shopName || 'Iftikhar Textile')}</p>
      <p class="meta">Shop WhatsApp / Contact: ${escapeHtml(shopWhatsapp || 'N/A')}</p>
    </div>
    <div style="text-align:right;">
      <h2 style="font-size:13px;margin:0;color:#0f172a;">${escapeHtml(docTitle)}</h2>
      <p class="meta">Period: <strong>${escapeHtml(dateRangeLabel)}</strong> &nbsp;|&nbsp; Printed: ${escapeHtml(getTodayDate())}</p>
    </div>
  </div>
  <div class="party-box">
    <div>
      <div style="font-size:13.5px;font-weight:800;color:#0f172a;">${escapeHtml(party.name)}</div>
      <div class="meta"><strong>Phone / WhatsApp:</strong> ${escapeHtml(party.phone || '—')}</div>
      <div class="meta"><strong>City & Address:</strong> ${escapeHtml(formatPartyLocation(party))}</div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:9.5px;text-transform:uppercase;color:#64748b;font-weight:700;">${escapeHtml(netLabel)}</div>
      <div style="font-size:17px;font-weight:800;color:${
        closingBalance > 0 ? (isCustomer ? '#047857' : '#b91c1c') : '#0f172a'
      };margin-top:2px;">${escapeHtml(formatPKR(closingBalance))}</div>
    </div>
  </div>
  <div class="summary-grid">
    <div class="summary-card"><div class="label">Opening Balance</div><div class="val">${escapeHtml(formatPKR(openingBalance))}</div></div>
    <div class="summary-card"><div class="label">${escapeHtml(plusColLabel)}</div><div class="val" style="color:#047857;">+ ${escapeHtml(formatPKR(totalPlus))}</div></div>
    <div class="summary-card"><div class="label">${escapeHtml(minusColLabel)}</div><div class="val" style="color:#b91c1c;">- ${escapeHtml(formatPKR(totalMinus))}</div></div>
    <div class="summary-card" style="background:#f0fdfa;border-color:#99f6e4;"><div class="label">Closing Balance</div><div class="val" style="color:#0f766e;">${escapeHtml(formatPKR(closingBalance))}</div></div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:28px;text-align:center;">#</th>
        <th style="width:76px;">Date</th>
        <th style="width:88px;">Parchi / Vaada</th>
        <th>Particulars / Note</th>
        <th style="width:92px;text-align:right;">${escapeHtml(plusColLabel)}</th>
        <th style="width:92px;text-align:right;">${escapeHtml(minusColLabel)}</th>
        <th style="width:96px;text-align:right;">Balance</th>
      </tr>
    </thead>
    <tbody>
      ${
        openingBalance !== 0
          ? `<tr style="background:#f8fafc;">
              <td style="text-align:center;">—</td><td>—</td><td>Opening</td>
              <td><strong>Brought Forward (Opening Balance)</strong></td>
              <td style="text-align:right;">—</td><td style="text-align:right;">—</td>
              <td style="text-align:right;font-weight:700;">${escapeHtml(formatPKR(openingBalance))}</td>
            </tr>`
          : ''
      }
      ${rowsHtml}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="4" style="text-align:right;">TOTALS (${rows.length} Entries)</td>
        <td style="text-align:right;color:#047857;">${escapeHtml(formatPKR(totalPlus))}</td>
        <td style="text-align:right;color:#b91c1c;">${escapeHtml(formatPKR(totalMinus))}</td>
        <td style="text-align:right;color:#0f766e;">${escapeHtml(formatPKR(closingBalance))}</td>
      </tr>
    </tfoot>
  </table>
  <div class="footer-sign">
    <div>Generated by Iftikhar Textile CRP &nbsp;•&nbsp; Software by Faraz 03197794021</div>
    <div class="sign-line">Authorized Signature / Stamp</div>
  </div>
</body>
</html>`;

  triggerHiddenIframePrint(html);
};

const printCityDirectoryHtml = ({
  shopName,
  shopWhatsapp,
  partyType,
  selectedCity,
  groupedByCity,
  includeStatements = false,
  ledgerEntries = []
}) => {
  const isCustomer = partyType === 'customer';
  const titleLabel = isCustomer
    ? includeStatements
      ? 'Customer Full Statements by City'
      : 'Customer Directory & Khata Summary'
    : includeStatements
    ? 'Supplier Full Statements by City'
    : 'Supplier Directory & Khata Summary';
  const balanceHeader = isCustomer ? 'Receivable (Lena)' : 'Payable (Dena)';
  const plusColLabel = isCustomer ? 'Bill (+)' : 'Purchase (+)';
  const minusColLabel = isCustomer ? 'Paid (-)' : 'Paid/Ret (-)';
  const grandTotal = groupedByCity.reduce(
    (sum, group) => sum + group.items.reduce((s, p) => s + (Number(p.balance) || 0), 0),
    0
  );
  const totalCount = groupedByCity.reduce((sum, g) => sum + g.items.length, 0);

  const sectionsHtml = groupedByCity
    .map((group) => {
      const citySubtotal = group.items.reduce((s, p) => s + (Number(p.balance) || 0), 0);

      if (includeStatements) {
        const partyStatementsHtml = group.items
          .map((p) => {
            const pEntries = ledgerEntries
              .filter((e) => e.partyId === p.id)
              .sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date));
            let running = 0;
            let pPlus = 0;
            let pMinus = 0;
            const stmtRowsHtml =
              pEntries.length === 0
                ? `<tr><td colspan="6" style="text-align:center;color:#64748b;">No ledger entries recorded.</td></tr>`
                : pEntries
                    .map((e) => {
                      const amt = Number(e.amount) || 0;
                      if (e.type === 'plus') {
                        running += amt;
                        pPlus += amt;
                      } else {
                        running -= amt;
                        pMinus += amt;
                      }
                      return `
                        <tr>
                          <td style="white-space:nowrap;">${escapeHtml(e.date || '')}</td>
                          <td style="white-space:nowrap;">${escapeHtml(e.parchiNo || '—')}</td>
                          <td style="white-space:pre-line;">${escapeHtml(e.note || e.category)}</td>
                          <td style="text-align:right;color:#047857;">${e.type === 'plus' ? escapeHtml(formatPKR(amt)) : '—'}</td>
                          <td style="text-align:right;color:#b91c1c;">${e.type === 'minus' ? escapeHtml(formatPKR(amt)) : '—'}</td>
                          <td style="text-align:right;font-weight:700;">${escapeHtml(formatPKR(running))}</td>
                        </tr>`;
                    })
                    .join('');

            return `
              <div class="party-stmt-block">
                <div class="party-stmt-head">
                  <div><strong>${escapeHtml(p.name)}</strong> &nbsp;|&nbsp; ${escapeHtml(p.phone || 'No Phone')} &nbsp;|&nbsp; ${escapeHtml(p.address || '')}</div>
                  <div style="font-weight:800;color:${Number(p.balance) > 0 ? (isCustomer ? '#047857' : '#b91c1c') : '#334155'};">${balanceHeader}: ${escapeHtml(formatPKR(p.balance))}</div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th style="width:74px;">Date</th><th style="width:74px;">Parchi</th><th>Detail / Note</th>
                      <th style="width:82px;text-align:right;">${plusColLabel}</th>
                      <th style="width:82px;text-align:right;">${minusColLabel}</th>
                      <th style="width:88px;text-align:right;">Balance</th>
                    </tr>
                  </thead>
                  <tbody>${stmtRowsHtml}</tbody>
                  <tfoot>
                    <tr style="background:#f8fafc;font-weight:700;">
                      <td colspan="3" style="text-align:right;">Party Totals</td>
                      <td style="text-align:right;color:#047857;">${escapeHtml(formatPKR(pPlus))}</td>
                      <td style="text-align:right;color:#b91c1c;">${escapeHtml(formatPKR(pMinus))}</td>
                      <td style="text-align:right;">${escapeHtml(formatPKR(p.balance))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>`;
          })
          .join('');

        return `
          <div class="city-block">
            <div class="city-header" style="border-bottom:1px solid #cbd5e1;margin-bottom:8px;">
              <span>City: ${escapeHtml(group.city)} (${group.items.length} ${isCustomer ? 'Customers' : 'Suppliers'})</span>
              <span>City Subtotal: ${escapeHtml(formatPKR(citySubtotal))}</span>
            </div>
            ${partyStatementsHtml}
          </div>`;
      }

      const rowsHtml = group.items
        .map(
          (p, idx) => `
          <tr>
            <td style="text-align:center;color:#64748b;">${idx + 1}</td>
            <td><strong>${escapeHtml(p.name)}</strong></td>
            <td>${escapeHtml(p.address || '—')}</td>
            <td style="text-align:right;font-weight:700;color:${Number(p.balance) > 0 ? (isCustomer ? '#047857' : '#b91c1c') : '#334155'};">${escapeHtml(formatPKR(p.balance))}</td>
            <td style="width:120px;">&nbsp;</td>
          </tr>`
        )
        .join('');

      return `
        <div class="city-block">
          <div class="city-header">
            <span>City: ${escapeHtml(group.city)} (${group.items.length} ${isCustomer ? 'Customers' : 'Suppliers'})</span>
            <span>Subtotal: ${escapeHtml(formatPKR(citySubtotal))}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th style="width:36px;text-align:center;">#</th>
                <th style="width:30%;">Party Name</th>
                <th>Market / Street Address</th>
                <th style="width:18%;text-align:right;">${balanceHeader}</th>
                <th style="width:120px;">Amount Paid</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>`;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(titleLabel)} - ${escapeHtml(selectedCity)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; font-size: 12px; margin: 0; }
    .doc-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f766e; padding-bottom: 10px; margin-bottom: 16px; }
    .shop-name { font-size: 18px; font-weight: 800; color: #0f766e; margin: 0; }
    .meta { font-size: 11px; color: #475569; margin-top: 3px; }
    .doc-title { text-align: right; }
    .doc-title h2 { font-size: 14px; margin: 0; color: #0f172a; }
    .city-block { margin-bottom: 18px; }
    .city-header { display: flex; justify-content: space-between; background: #f1f5f9; border: 1px solid #cbd5e1; border-bottom: none; padding: 6px 10px; font-weight: 700; font-size: 12px; color: #0f172a; }
    .party-stmt-block { margin-bottom: 12px; page-break-inside: avoid; }
    .party-stmt-head { display: flex; justify-content: space-between; background: #f8fafc; border: 1px solid #cbd5e1; border-bottom: none; padding: 5px 8px; font-size: 10.5px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; font-size: 10.5px; }
    th { background: #f8fafc; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.04em; color: #475569; }
    .summary-footer { margin-top: 14px; padding: 10px 12px; background: #f0fdfa; border: 1px solid #99f6e4; display: flex; justify-content: space-between; font-weight: 700; font-size: 12px; }
    .print-note { margin-top: 10px; font-size: 10px; color: #64748b; text-align: center; }
  </style>
</head>
<body>
  <div class="doc-header">
    <div>
      <p class="shop-name">${escapeHtml(shopName || 'Iftikhar Textile')}</p>
      <p class="meta">Contact: ${escapeHtml(shopWhatsapp || 'N/A')}</p>
    </div>
    <div class="doc-title">
      <h2>${escapeHtml(titleLabel)}</h2>
      <p class="meta">City Filter: <strong>${escapeHtml(selectedCity)}</strong> &nbsp;|&nbsp; Printed: ${escapeHtml(getTodayDate())}</p>
    </div>
  </div>
  ${sectionsHtml}
  <div class="summary-footer">
    <span>Total Listed: ${totalCount} ${isCustomer ? 'Customers' : 'Suppliers'} (${groupedByCity.length} ${groupedByCity.length === 1 ? 'City' : 'Cities'})</span>
    <span>Grand Total ${balanceHeader}: ${escapeHtml(formatPKR(grandTotal))}</span>
  </div>
  <p class="print-note">Printed from Iftikhar Textile CRP &nbsp;•&nbsp; Software by Faraz 03197794021</p>
</body>
</html>`;

  triggerHiddenIframePrint(html);
};

// ============================================================================

export { generateA5StatementPdfBlob, triggerHiddenIframePrint, printFullPartyStatementHtml, printCityDirectoryHtml };
