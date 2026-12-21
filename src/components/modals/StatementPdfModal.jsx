import React, { useState, useMemo } from 'react';
import { Download, Share2 } from 'lucide-react';
import { formatPKR, getTodayDate, normalizePhone, formatPartyLocation, generateA5StatementPdfBlob } from '../../utils/index.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
function StatementPdfModal({ party, ledgerEntries, whatsappSettings, onShowToast, onClose }) {
  const [recipientPhone, setRecipientPhone] = useState(party.phone || '');
  const [sending, setSending] = useState(false);

  const docNumber = useMemo(
    () => `INV-${(party.id || '001').slice(-4).toUpperCase()}-${getTodayDate().replace(/-/g, '')}`,
    [party.id]
  );

  const statements = useMemo(() => {
    const entries = ledgerEntries
      .filter((e) => e.partyId === party.id)
      .sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date));
    let running = 0;
    return entries.map((e) => {
      running = e.type === 'plus' ? running + Number(e.amount) : running - Number(e.amount);
      return { ...e, runningBalance: running };
    });
  }, [ledgerEntries, party.id]);

  const totalPlus = statements
    .filter((r) => r.type === 'plus')
    .reduce((s, r) => s + (Number(r.amount) || 0), 0);
  const totalMinus = statements
    .filter((r) => r.type === 'minus')
    .reduce((s, r) => s + (Number(r.amount) || 0), 0);

  const buildPdfFile = () => {
    const blob = generateA5StatementPdfBlob({
      shopName: whatsappSettings.shopName,
      shopWhatsapp: whatsappSettings.shopContactWhatsapp,
      party,
      statements,
      docNumber
    });
    return new File([blob], `${docNumber}_${party.name.replace(/\s+/g, '_')}.pdf`, {
      type: 'application/pdf'
    });
  };

  const handleSendWhatsAppPdf = async () => {
    let inputNorm = normalizePhone(recipientPhone);
    if (!inputNorm) {
      onShowToast('WhatsApp number dalein', 'error');
      return;
    }
    // wa.me needs the international form without a leading +. Pakistani numbers
    // typed as "03xx-xxxxxxx" → "923xx…"; leave anything already in a country
    // code alone.
    if (inputNorm.startsWith('0')) inputNorm = '92' + inputNorm.slice(1);

    setSending(true);
    try {
      const pdfFile = buildPdfFile();

      // 1. Download the PDF so the user can attach it in WhatsApp
      const url = URL.createObjectURL(pdfFile);
      const a = document.createElement('a');
      a.href = url;
      a.download = pdfFile.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);

      // 2. Build the pre-filled message
      const shopLine = whatsappSettings.shopName ? `*${whatsappSettings.shopName}*\n` : '';
      const message =
        `${shopLine}Statement ${docNumber}\n` +
        `Party: ${party.name}\n` +
        `Closing Balance: ${formatPKR(party.balance)}\n\n` +
        `PDF statement attached. Shukriya!`;

      // 3. Open WhatsApp (Desktop if installed, else Web) with the chat open
      const waUrl = `https://wa.me/${inputNorm}?text=${encodeURIComponent(message)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');

      onShowToast('PDF download ho gaya. WhatsApp me clip icon se attach karein.');
      onClose();
    } catch (err) {
      onShowToast(err?.message || 'WhatsApp open nahi ho saka', 'error');
    } finally {
      setSending(false);
    }
  };

  const handleDownloadOnly = () => {
    const file = buildPdfFile();
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('A5 PDF downloaded');
  };

  return (
    <ModalShell
      title="WhatsApp PDF Statement"
      subtitle="PDF download hoga aur WhatsApp me chat khulegi — clip icon se PDF attach karein"
      maxWidth="max-w-lg"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        <div className="border border-[#E2E8F0] rounded-xl p-3.5 bg-white space-y-2.5 text-xs">
          <div className="flex justify-between items-start border-b border-[#E2E8F0] pb-2">
            <div>
              <p className="font-bold text-slate-900">{whatsappSettings.shopName}</p>
              <p className="text-[10px] text-slate-500">
                Shop Contact: {whatsappSettings.shopContactWhatsapp}
              </p>
            </div>
            <div className="text-right">
              <p className="font-bold text-[#0F766E]">{docNumber}</p>
              <p className="text-[10px] text-slate-500">A5 Full Statement • {getTodayDate()}</p>
            </div>
          </div>

          <div className="flex justify-between items-start">
            <div>
              <p className="font-bold text-slate-800">{party.name}</p>
              <p className="text-[11px] text-slate-500">{formatPartyLocation(party)}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-500 uppercase">Closing Balance</p>
              <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                {formatPKR(party.balance)}
              </p>
            </div>
          </div>

          <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="max-h-44 overflow-y-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="bg-[#F8FAFC] text-[9.5px] uppercase text-slate-500 border-b border-[#E2E8F0] sticky top-0">
                  <tr>
                    <th className="px-2 py-1.5">Date</th>
                    <th className="px-2 py-1.5">Detail</th>
                    <th className="px-2 py-1.5 text-right">+ / -</th>
                    <th className="px-2 py-1.5 text-right">Bal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {statements.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-2 py-4 text-center text-slate-400">
                        No ledger entries yet.
                      </td>
                    </tr>
                  ) : (
                    statements.map((row) => (
                      <tr key={row.id}>
                        <td className="px-2 py-1.5 text-slate-500 whitespace-nowrap">{row.date}</td>
                        <td className="px-2 py-1.5 text-slate-800 truncate max-w-[160px]">
                          {row.parchiNo ? `[${row.parchiNo}] ` : ''}
                          {(row.note || row.category || '').split('\n')[0]}
                        </td>
                        <td
                          className={`px-2 py-1.5 text-right font-bold tabular-nums whitespace-nowrap ${
                            row.type === 'plus' ? 'text-[#10B981]' : 'text-[#EF4444]'
                          }`}
                        >
                          {row.type === 'plus' ? '+' : '-'} {formatPKR(row.amount)}
                        </td>
                        <td className="px-2 py-1.5 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatPKR(row.runningBalance)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-2.5 py-1.5 bg-slate-50 border-t border-[#E2E8F0] flex justify-between text-[10px] font-semibold">
              <span className="text-[#10B981]">Total (+): {formatPKR(totalPlus)}</span>
              <span className="text-[#EF4444]">Total (-): {formatPKR(totalMinus)}</span>
              <span className="text-slate-800">{statements.length} Entries</span>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            WhatsApp Number (03xx-xxxxxxx ya +92...)
          </label>
          <input
            type="text"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleDownloadOnly}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download A5 PDF</span>
          </button>

          <button
            type="button"
            disabled={sending}
            onClick={handleSendWhatsAppPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10B981] hover:bg-emerald-600 rounded-lg disabled:opacity-50"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{sending ? 'Opening WhatsApp...' : 'Download & Open WhatsApp'}</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

// ============================================================================
export default StatementPdfModal;
