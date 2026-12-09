import React, { useState, useMemo } from 'react';
import { Printer, Download, Send, Phone } from 'lucide-react';
import { formatPKR, getTodayDate, getOffsetDate, formatPartyLocation, generateA5StatementPdfBlob, printFullPartyStatementHtml } from '../../utils/index.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
function FullStatementModal({
  party,
  ledgerEntries,
  whatsappSettings,
  onShowToast,
  onOpenPdfPreview,
  onClose
}) {
  const isCustomer = party.type === 'customer';
  const [rangePreset, setRangePreset] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const applyPreset = (preset) => {
    setRangePreset(preset);
    if (preset === 'all') {
      setFromDate('');
      setToDate('');
    } else if (preset === 'this_month') {
      const today = getTodayDate();
      setFromDate(`${today.slice(0, 7)}-01`);
      setToDate(today);
    } else if (preset === 'last_30') {
      setFromDate(getOffsetDate(-30));
      setToDate(getTodayDate());
    }
  };

  const statementData = useMemo(() => {
    const allSorted = ledgerEntries
      .filter((e) => e.partyId === party.id)
      .sort((a, b) => {
        const dA = a.date || '';
        const dB = b.date || '';
        if (dA !== dB) return dA.localeCompare(dB);
        return new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date);
      });

    let openingBalance = 0;
    const filteredRows = [];

    allSorted.forEach((entry) => {
      const amt = Number(entry.amount) || 0;
      const eDate = entry.date || '';
      if (fromDate && eDate < fromDate) {
        openingBalance = entry.type === 'plus' ? openingBalance + amt : openingBalance - amt;
        return;
      }
      if (toDate && eDate > toDate) return;
      filteredRows.push(entry);
    });

    let running = openingBalance;
    let totalPlus = 0;
    let totalMinus = 0;

    const rows = filteredRows.map((entry) => {
      const amt = Number(entry.amount) || 0;
      if (entry.type === 'plus') {
        running += amt;
        totalPlus += amt;
      } else {
        running -= amt;
        totalMinus += amt;
      }
      return { ...entry, runningBalance: running };
    });

    return {
      rows,
      openingBalance,
      totalPlus,
      totalMinus,
      closingBalance: running,
      dateRangeLabel:
        fromDate || toDate ? `${fromDate || 'Start'} to ${toDate || 'Today'}` : 'All Time'
    };
  }, [ledgerEntries, party.id, fromDate, toDate]);

  const docNumber = useMemo(
    () => `STMT-${(party.id || '001').slice(-4).toUpperCase()}-${getTodayDate().replace(/-/g, '')}`,
    [party.id]
  );

  const handlePrintA4 = () => {
    printFullPartyStatementHtml({
      shopName: whatsappSettings.shopName,
      shopWhatsapp: whatsappSettings.shopContactWhatsapp,
      party,
      ...statementData
    });
    onShowToast(`Opening full statement print for ${party.name}`);
  };

  const handleDownloadFullPdf = () => {
    const blob = generateA5StatementPdfBlob({
      shopName: whatsappSettings.shopName,
      shopWhatsapp: whatsappSettings.shopContactWhatsapp,
      party,
      statements: statementData.rows,
      docNumber,
      openingBalance: statementData.openingBalance,
      dateRangeLabel: statementData.dateRangeLabel
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${docNumber}_${party.name.replace(/\s+/g, '_')}_Full_Statement.pdf`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('Complete Statement PDF downloaded');
  };

  return (
    <ModalShell
      title={`${isCustomer ? 'Customer' : 'Supplier'} Complete Statement — ${party.name}`}
      subtitle={`${formatPartyLocation(party)} • ${party.phone || 'No Phone'}`}
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2.5 bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0]">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'All Time' },
              { id: 'this_month', label: 'This Month' },
              { id: 'last_30', label: 'Last 30 Days' }
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                  rangePreset === p.id
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : 'bg-white text-slate-600 border-[#E2E8F0]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500">From</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setRangePreset('custom');
                }}
                className="px-2 py-1 text-[11px] bg-white border border-[#E2E8F0] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500">To</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setRangePreset('custom');
                }}
                className="px-2 py-1 text-[11px] bg-white border border-[#E2E8F0] rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-2.5 rounded-xl border border-[#E2E8F0] bg-white">
            <p className="text-[10px] font-semibold uppercase text-slate-500">Opening Balance</p>
            <p className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
              {formatPKR(statementData.openingBalance)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl border border-[#E2E8F0] bg-white">
            <p className="text-[10px] font-semibold uppercase text-slate-500">
              {isCustomer ? 'Total Bills (+)' : 'Total Purchases (+)'}
            </p>
            <p className="text-sm font-bold text-[#10B981] tabular-nums mt-0.5">
              + {formatPKR(statementData.totalPlus)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl border border-[#E2E8F0] bg-white">
            <p className="text-[10px] font-semibold uppercase text-slate-500">
              {isCustomer ? 'Total Received (-)' : 'Paid / Returns (-)'}
            </p>
            <p className="text-sm font-bold text-[#EF4444] tabular-nums mt-0.5">
              - {formatPKR(statementData.totalMinus)}
            </p>
          </div>
          <div className="p-2.5 rounded-xl border border-teal-200 bg-teal-50/60">
            <p className="text-[10px] font-semibold uppercase text-[#0F766E]">
              {isCustomer ? 'Net Receivable' : 'Net Payable'}
            </p>
            <p className="text-sm font-extrabold text-[#0F766E] tabular-nums mt-0.5">
              {formatPKR(statementData.closingBalance)}
            </p>
          </div>
        </div>

        <div className="border border-[#E2E8F0] rounded-xl overflow-hidden bg-white">
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-[#F8FAFC] border-b border-[#E2E8F0]">
                <tr className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Parchi / Vaada</th>
                  <th className="px-3 py-2">Details / Note</th>
                  <th className="px-3 py-2 text-right">
                    {isCustomer ? 'Bill (+)' : 'Purchase (+)'}
                  </th>
                  <th className="px-3 py-2 text-right">
                    {isCustomer ? 'Received (-)' : 'Paid/Ret (-)'}
                  </th>
                  <th className="px-3 py-2 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {statementData.openingBalance !== 0 && (
                  <tr className="bg-slate-50/80 font-semibold text-slate-700">
                    <td className="px-3 py-2 text-[11px]">—</td>
                    <td className="px-3 py-2 text-[11px]">Opening</td>
                    <td className="px-3 py-2 text-[11px]">Brought Forward Balance</td>
                    <td className="px-3 py-2 text-right">—</td>
                    <td className="px-3 py-2 text-right">—</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {formatPKR(statementData.openingBalance)}
                    </td>
                  </tr>
                )}
                {statementData.rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      No transactions in this date range.
                    </td>
                  </tr>
                ) : (
                  statementData.rows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2 text-[11px] text-slate-500 whitespace-nowrap">
                        {row.date}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="text-[11px] font-mono font-semibold text-slate-700">
                          {row.parchiNo || '—'}
                        </div>
                        {row.dueDate && (
                          <div className="text-[9.5px] text-amber-700 font-semibold">
                            Vaada: {row.dueDate}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-slate-800">
                        <div className="whitespace-pre-line">{row.note}</div>
                        <span className="text-[10px] text-slate-400">{row.category}</span>
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-[#10B981] tabular-nums whitespace-nowrap">
                        {row.type === 'plus' ? formatPKR(row.amount) : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-[#EF4444] tabular-nums whitespace-nowrap">
                        {row.type === 'minus' ? formatPKR(row.amount) : '—'}
                      </td>
                      <td className="px-3 py-2 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatPKR(row.runningBalance)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-teal-50/70 border-t-2 border-teal-200 font-bold text-xs">
                <tr>
                  <td colSpan={3} className="px-3 py-2 text-right text-slate-700">
                    TOTAL ({statementData.rows.length} Entries)
                  </td>
                  <td className="px-3 py-2 text-right text-[#10B981] tabular-nums whitespace-nowrap">
                    {formatPKR(statementData.totalPlus)}
                  </td>
                  <td className="px-3 py-2 text-right text-[#EF4444] tabular-nums whitespace-nowrap">
                    {formatPKR(statementData.totalMinus)}
                  </td>
                  <td className="px-3 py-2 text-right text-[#0F766E] tabular-nums whitespace-nowrap">
                    {formatPKR(statementData.closingBalance)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => onOpenPdfPreview(party)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send on WhatsApp PDF</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadFullPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-[#E2E8F0] hover:bg-slate-50 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Full PDF</span>
            </button>
            <button
              type="button"
              onClick={handlePrintA4}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Full Statement (A4)</span>
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

// ============================================================================
export default FullStatementModal;
