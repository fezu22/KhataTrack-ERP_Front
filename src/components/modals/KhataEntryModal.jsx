import React, { useState } from 'react';
import { formatPKR, getTodayDate } from '../../utils/index.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
function KhataEntryModal({ party, type, entry, onSubmit, onClose }) {
  const isEdit     = !!entry;
  const isPlus     = (entry?.type || type) === 'plus';
  const isCustomer = party.type === 'customer';
  const [amount,   setAmount]   = useState(isEdit ? String(entry.amount || '') : '');
  const [date,     setDate]     = useState(isEdit ? (entry.date || getTodayDate()) : getTodayDate());
  const [parchiNo, setParchiNo] = useState(isEdit ? (entry.parchiNo || '') : '');
  const [dueDate,  setDueDate]  = useState(isEdit ? (entry.dueDate  || '') : '');
  const [note,     setNote]     = useState(isEdit ? (entry.note     || '') : '');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!Number(amount) || Number(amount) <= 0) return;
    onSubmit({
      ...(isEdit ? { entryId: entry.id } : {}),
      partyId: party.id,
      type: entry?.type || type,
      amount: Number(amount), date, parchiNo, dueDate, note
    });
  };

  return (
    <ModalShell
      title={`${isEdit ? 'Edit' : (isPlus ? '+' : '-')} ${
        isCustomer
          ? isPlus
            ? 'Udhar / Bill'
            : 'Payment Received'
          : isPlus
          ? 'Purchase Bill'
          : 'Payment Paid'
      }`}
      subtitle={`${party.name} • Current Balance: ${formatPKR(party.balance)}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Amount (PKR) *
            </label>
            <input
              required
              autoFocus
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g., 50000"
              className="w-full px-3 py-2 text-xs font-bold border border-[#E2E8F0] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Parchi / Bill No.
            </label>
            <input
              type="text"
              value={parchiNo}
              onChange={(e) => setParchiNo(e.target.value)}
              placeholder="e.g., PRC-112"
              className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
            />
          </div>
          {isPlus && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Vaada / Due Date (Optional)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Note / Detail
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              isPlus
                ? 'e.g., 20 Thaan Lawn 90/70 dispatched'
                : 'e.g., Cash / Meezan Bank transfer'
            }
            className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`px-4 py-2 text-xs font-semibold text-white rounded-lg ${
              isPlus ? 'bg-[#10B981] hover:bg-emerald-600' : 'bg-[#EF4444] hover:bg-red-600'
            }`}
          >
            Save {isPlus ? '(+)' : '(-)'} Entry
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

// ============================================================================
export default KhataEntryModal;
