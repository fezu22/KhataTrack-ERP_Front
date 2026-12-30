import React, { useEffect, useMemo, useState } from 'react';
import { Printer, Check } from 'lucide-react';
import { formatPKR, getTodayDate } from '../../utils/index.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
// Receive-All (per-city) — bulk payment collection.
//
// The user picks a city; every customer in that city with a positive
// balance is shown pre-checked. They can tweak each amount (default = full
// balance), uncheck anyone who did not pay, and hit "Receive All". We then
// post one minus-ledger entry per included customer in a single state
// update, and offer a printable receipt.
// ============================================================================
function ReceiveAllCityModal({ customers, onSubmit, onClose, onShowToast, shopName }) {
  const cities = useMemo(() => {
    const unique = Array.from(new Set(customers.map((c) => (c.city || 'Unspecified').trim()))).sort();
    return unique;
  }, [customers]);

  const [city, setCity]   = useState(cities[0] || '');
  const [date, setDate]   = useState(getTodayDate());
  const [note, setNote]   = useState('Bulk payment received');
  // { partyId: { include, amount, method } }. amount null = full balance until the user
  // types, so an untouched row follows payments saved on another device.
  const [rows, setRows]   = useState({});

  // Only when the city changes. `customers` also changes when another device
  // saves, and that must not reset what the user has typed. A customer who
  // appears later has no row and so stays unselected.
  useEffect(() => {
    const next = {};
    customers
      .filter((c) => (c.city || 'Unspecified').trim() === city && Number(c.balance) > 0)
      .forEach((c) => {
        next[c.id] = { include: true, amount: null, method: 'Cash' };
      });
    setRows(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city]);

  const amountOf = (c) => rows[c.id]?.amount ?? Number(c.balance);
  const methodOf = (c) => rows[c.id]?.method || 'Cash';

  const cityCustomers = customers
    .filter((c) => (c.city || 'Unspecified').trim() === city && Number(c.balance) > 0)
    .sort((a, b) => a.name.localeCompare(b.name));

  const totalSelected = cityCustomers.reduce((sum, c) => {
    const row = rows[c.id];
    return row && row.include ? sum + (Number(amountOf(c)) || 0) : sum;
  }, 0);
  const totalOf = (method) => cityCustomers.reduce((sum, c) => (
    rows[c.id]?.include && methodOf(c) === method ? sum + (Number(amountOf(c)) || 0) : sum), 0);
  const selectedCount = cityCustomers.filter((c) => rows[c.id]?.include).length;

  const toggleAll = (on) => {
    const next = { ...rows };
    cityCustomers.forEach((c) => {
      next[c.id] = { include: on, amount: next[c.id]?.amount ?? null, method: methodOf(c) };
    });
    setRows(next);
  };

  const buildPayload = () =>
    cityCustomers
      .filter((c) => rows[c.id]?.include && Number(amountOf(c)) > 0)
      .map((c) => ({
        partyId: c.id,
        partyName: c.name,
        phone: c.phone || '',
        address: c.address || '',
        amount: Number(amountOf(c)),
        method: methodOf(c),
        date,
        note
      }));

  const handleSubmit = () => {
    // Never leave out a ticked customer without saying so.
    const blank = cityCustomers.filter((c) => rows[c.id]?.include && !(Number(amountOf(c)) > 0));
    if (blank.length) {
      onShowToast?.(`Amount likhein ya tick hatayein: ${blank.map((c) => c.name).join(', ')}`, 'error');
      return;
    }
    const payload = buildPayload();
    if (payload.length === 0) {
      onShowToast?.('Kisi customer ke liye amount select nahi kiya');
      return;
    }
    onSubmit({ city, date, note, entries: payload });
  };

  const handlePrint = () => {
    const payload = buildPayload();
    if (payload.length === 0) {
      onShowToast?.('Print se pehle amounts select karein');
      return;
    }
    const rowsHtml = payload
      .map(
        (p, i) => `
        <tr>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top">${i + 1}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top">
            <div style="font-weight:600">${escape(p.partyName)}</div>
            <div style="font-size:10px;color:#64748b">${escape(p.phone || '—')}</div>
            <div style="font-size:10px;color:#64748b">${escape(p.address || '')}</div>
          </td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top">${p.method}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;vertical-align:top">Rs. ${Number(p.amount).toLocaleString('en-PK')}</td>
          <td style="padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top">&nbsp;</td>
        </tr>`
      )
      .join('');
    const total = payload.reduce((s, p) => s + p.amount, 0);
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Receive All - ${escape(city)}</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;color:#0f172a}
      h1{margin:0 0 4px;font-size:18px}
      .meta{color:#64748b;font-size:12px;margin-bottom:16px}
      table{width:100%;border-collapse:collapse;font-size:12px}
      th{background:#f1f5f9;text-align:left;padding:6px 8px;border-bottom:2px solid #cbd5e1}
      .total{margin-top:12px;text-align:right;font-weight:700;font-size:14px}
      </style></head><body>
      <h1>${escape(shopName || 'Iftikhar Textile')}</h1>
      <div class="meta">City: <b>${escape(city)}</b> &middot; Date: ${escape(date)} &middot; ${payload.length} customers</div>
      <table>
        <thead><tr>
          <th>#</th>
          <th>Customer / Contact / Address</th>
          <th>Cash / Bank</th>
          <th style="text-align:right">Amount</th>
          <th style="width:130px">Received</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="total" style="font-weight:400;font-size:12px">Cash: Rs. ${totalOf('Cash').toLocaleString('en-PK')} &middot; Bank: Rs. ${totalOf('Bank').toLocaleString('en-PK')}</div>
      <div class="total" style="margin-top:4px">Total: Rs. ${total.toLocaleString('en-PK')}</div>
      <p style="margin-top:28px;font-size:11px;color:#64748b">Received By: __________________________</p>
      <script>window.onload=()=>setTimeout(()=>window.print(),120)</script>
      </body></html>`;
    const w = window.open('', '_blank', 'width=820,height=900');
    if (w) { w.document.write(html); w.document.close(); }
    else   { onShowToast?.('Popup blocked — please allow popups to print'); }
  };

  return (
    <ModalShell
      title="Receive All — City Collection"
      subtitle="Ek city ke sare customers se ek saath payment collect karein"
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="text-[11px] font-semibold text-slate-600">
            City
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {cities.length === 0 && <option>—</option>}
              {cities.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-[11px] font-semibold text-slate-600">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            />
          </label>
          <label className="text-[11px] font-semibold text-slate-600">
            Note
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            />
          </label>
        </div>

        {cityCustomers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-400">
            Is city mein koi customer "lena-dena" baqi nahi.
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-[11px]">
              <div className="space-x-2">
                <button onClick={() => toggleAll(true)}  className="px-2 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold">Select All</button>
                <button onClick={() => toggleAll(false)} className="px-2 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold">Clear</button>
              </div>
              <div className="text-slate-500">
                {selectedCount} selected · <span className="font-bold text-[#0F766E]">{formatPKR(totalSelected)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 max-h-80 overflow-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-500 sticky top-0">
                  <tr>
                    <th className="px-2.5 py-2 text-left"> </th>
                    <th className="px-2.5 py-2 text-left">Customer</th>
                    <th className="px-2.5 py-2 text-right">Balance</th>
                    <th className="px-2.5 py-2 text-right">Receive</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cityCustomers.map((c) => {
                    const row = rows[c.id] || { include: false, amount: null };
                    return (
                      <tr key={c.id} className={row.include ? 'bg-emerald-50/40' : ''}>
                        <td className="px-2.5 py-2">
                          <input
                            type="checkbox"
                            checked={row.include}
                            onChange={(e) => setRows((r) => ({
                              ...r,
                              [c.id]: { ...row, include: e.target.checked }
                            }))}
                          />
                        </td>
                        <td className="px-2.5 py-2">
                          <p className="font-semibold text-slate-800">{c.name}</p>
                          <p className="text-[10px] text-slate-400">{c.phone || 'No phone'}</p>
                        </td>
                        <td className="px-2.5 py-2 text-right font-bold text-[#10B981] tabular-nums">
                          {formatPKR(c.balance)}
                        </td>
                        <td className="px-2.5 py-2">
                          <div className="flex flex-col-reverse items-end gap-1.5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                            <div role="group" aria-label={`${c.name}: cash ya bank`} className="inline-flex rounded-md border border-slate-200 bg-white p-0.5">
                              {['Cash', 'Bank'].map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  aria-pressed={methodOf(c) === m}
                                  onClick={() => setRows((r) => ({ ...r, [c.id]: { ...row, method: m } }))}
                                  className={`rounded px-2 py-1 text-[11px] font-semibold ${
                                    methodOf(c) !== m ? 'text-slate-500 hover:bg-slate-50'
                                      : m === 'Cash' ? 'bg-[#0F766E] text-white' : 'bg-sky-700 text-white'
                                  }`}
                                >
                                  {m}
                                </button>
                              ))}
                            </div>
                            <input
                              type="number"
                              min="0"
                              value={amountOf(c)}
                              onChange={(e) => setRows((r) => ({
                                ...r,
                                [c.id]: { ...row, amount: e.target.value }
                              }))}
                              className="w-28 px-2 py-1 text-right text-xs border border-slate-200 rounded-md"
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-teal-50/60 border-t-2 border-teal-200">
                  <tr>
                    <td colSpan={3} className="px-2.5 py-2 text-right font-bold text-slate-700 text-xs">
                      <span className="block sm:inline sm:mr-3 font-semibold text-slate-500">
                        Cash {formatPKR(totalOf('Cash'))} · Bank {formatPKR(totalOf('Bank'))}
                      </span>
                      TOTAL ({selectedCount})
                    </td>
                    <td className="px-2.5 py-2 text-right font-extrabold text-[#0F766E] tabular-nums">
                      {formatPKR(totalSelected)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handlePrint}
            disabled={selectedCount === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg disabled:opacity-50 hover:bg-slate-50"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={selectedCount === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg disabled:opacity-50 hover:bg-[#0D635C]"
          >
            <Check className="w-3.5 h-3.5" />
            Receive {formatPKR(totalSelected)}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function escape(s = '') {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export default ReceiveAllCityModal;
