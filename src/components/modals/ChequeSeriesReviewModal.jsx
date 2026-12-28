import React, { useMemo, useState } from 'react';
import { Edit2, Trash2, X, Check } from 'lucide-react';
import { formatPKR } from '../../utils/index.js';
import { confirmDelete, confirmAction, toast } from '../../utils/alerts.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
// Shows every cheque that belongs to one series (opened from the "Review"
// button on a series row in the party ledger). Each cheque can be edited,
// have its status changed (useful when the cheque is cashed/bounced), or
// deleted. All changes flow through the same handlers used by Weekly Cheques,
// which recompute the consolidated series ledger entry automatically.
// ============================================================================
const STATUSES = ['Issued', 'Received', 'Cleared', 'Bounced'];

const statusPillClass = (status) =>
  status === 'Cleared' || status === 'Received'
    ? 'bg-emerald-50 text-emerald-700'
    : status === 'Bounced'
    ? 'bg-red-50 text-red-700'
    : 'bg-amber-50 text-amber-700';

function ChequeSeriesReviewModal({
  seriesId,
  cheques,
  onUpdateCheque,
  onUpdateChequeStatus,
  onDeleteCheque,
  onDeleteSeries,
  onClose
}) {
  const seriesCheques = useMemo(
    () =>
      cheques
        .filter((c) => c.seriesId === seriesId)
        .sort((a, b) => (a.date || '').localeCompare(b.date || '') ||
          String(a.chequeNo || '').localeCompare(String(b.chequeNo || ''))),
    [cheques, seriesId]
  );

  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState({});

  if (seriesCheques.length === 0) {
    return (
      <ModalShell title="Cheque Series" onClose={onClose} maxWidth="max-w-md">
        <p className="text-xs text-slate-500">Is series ke cheques nahi mile. Shayad delete ho chuke hain.</p>
      </ModalShell>
    );
  }

  const first = seriesCheques[0];
  const activeTotal = seriesCheques
    .filter((c) => c.status !== 'Bounced')
    .reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const bouncedCount = seriesCheques.filter((c) => c.status === 'Bounced').length;
  const clearedCount = seriesCheques.filter((c) => c.status === 'Cleared' || c.status === 'Received').length;

  const startEdit = (cheque) => {
    setEditingId(cheque.id);
    setDraft({
      chequeNo: cheque.chequeNo || '',
      amount: String(cheque.amount || ''),
      date: cheque.date || '',
      bank: cheque.bank || '',
      status: cheque.status || 'Issued'
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft({});
  };

  const saveEdit = (chequeId) => {
    if (!(Number(draft.amount) > 0) || !draft.date) {
      toast.error('Cheque ki amount aur date zaroori hain');
      return;
    }
    const changes = {
      chequeNo: draft.chequeNo.trim(),
      amount: Number(draft.amount) || 0,
      date: draft.date,
      bank: draft.bank.trim(),
      status: draft.status
    };
    onUpdateCheque(chequeId, changes, 'Cheque updated');
    cancelEdit();
  };

  const handleDelete = async (chequeId) => {
    if (await confirmDelete('Yeh cheque')) onDeleteCheque(chequeId);
  };

  const handleDeleteAll = async () => {
    const ok = await confirmAction({
      title: 'Poori series delete?',
      text: `${seriesCheques.length} cheques hat jayenge aur party balance adjust ho jayega.`,
      confirmText: 'Haan, delete',
      icon: 'warning',
      danger: true
    });
    if (ok) {
      onDeleteSeries(seriesId);
      onClose();
    }
  };

  return (
    <ModalShell
      title={`Cheque Series: ${first.seriesName || 'Series'}`}
      subtitle={`${first.partyName} · ${seriesCheques.length} cheques · Active total ${formatPKR(activeTotal)}`}
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="space-y-3">
        {/* Summary strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-lg border border-slate-200 bg-white p-2.5">
            <p className="text-[10px] font-semibold uppercase text-slate-500">Total Cheques</p>
            <p className="text-sm font-bold text-slate-900">{seriesCheques.length}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-2.5">
            <p className="text-[10px] font-semibold uppercase text-slate-500">Cleared / Received</p>
            <p className="text-sm font-bold text-emerald-700">{clearedCount}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-2.5">
            <p className="text-[10px] font-semibold uppercase text-slate-500">Bounced</p>
            <p className="text-sm font-bold text-red-600">{bouncedCount}</p>
          </div>
          <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-2.5">
            <p className="text-[10px] font-semibold uppercase text-[#0F766E]">Active Total</p>
            <p className="text-sm font-extrabold text-[#0F766E] tabular-nums">{formatPKR(activeTotal)}</p>
          </div>
        </div>

        {/* Cheque list */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-2.5 py-2">Cheque #</th>
                <th className="px-2.5 py-2">Date</th>
                <th className="px-2.5 py-2">Bank</th>
                <th className="px-2.5 py-2 text-right">Amount</th>
                <th className="px-2.5 py-2">Status</th>
                <th className="px-2.5 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {seriesCheques.map((cheque) => {
                const isEditing = editingId === cheque.id;
                return (
                  <tr key={cheque.id} className={isEditing ? 'bg-amber-50/40' : 'hover:bg-slate-50/60'}>
                    <td className="px-2.5 py-2 font-mono text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          value={draft.chequeNo}
                          onChange={(e) => setDraft((d) => ({ ...d, chequeNo: e.target.value }))}
                          className="w-28 rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                        />
                      ) : (
                        cheque.chequeNo || '—'
                      )}
                    </td>
                    <td className="px-2.5 py-2 text-[11px] text-slate-600 whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="date"
                          value={draft.date}
                          onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
                          className="rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                        />
                      ) : (
                        cheque.date || '—'
                      )}
                    </td>
                    <td className="px-2.5 py-2 text-[11px] text-slate-600">
                      {isEditing ? (
                        <input
                          value={draft.bank}
                          onChange={(e) => setDraft((d) => ({ ...d, bank: e.target.value }))}
                          className="w-24 rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                        />
                      ) : (
                        cheque.bank || '—'
                      )}
                    </td>
                    <td className="px-2.5 py-2 text-right font-bold tabular-nums whitespace-nowrap">
                      {isEditing ? (
                        <input
                          type="number"
                          value={draft.amount}
                          onChange={(e) => setDraft((d) => ({ ...d, amount: e.target.value }))}
                          className="w-24 rounded border border-slate-200 px-1.5 py-1 text-right text-[11px]"
                        />
                      ) : (
                        formatPKR(cheque.amount)
                      )}
                    </td>
                    <td className="px-2.5 py-2">
                      {isEditing ? (
                        <select
                          value={draft.status}
                          onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value }))}
                          className="rounded border border-slate-200 px-1.5 py-1 text-[11px]"
                        >
                          {STATUSES.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      ) : (
                        <select
                          value={cheque.status || 'Issued'}
                          onChange={(e) => onUpdateChequeStatus(cheque.id, e.target.value)}
                          className={`rounded-full border-0 px-2 py-1 text-[10px] font-semibold ${statusPillClass(cheque.status)}`}
                        >
                          {STATUSES.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td className="px-2.5 py-2 text-right whitespace-nowrap">
                      {isEditing ? (
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => saveEdit(cheque.id)}
                            className="inline-flex items-center gap-1 rounded-md bg-[#0F766E] px-2 py-1 text-[10px] font-semibold text-white hover:bg-teal-800"
                          >
                            <Check className="h-3 w-3" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(cheque)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800"
                          >
                            <Edit2 className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(cheque.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-100 px-2 py-1 text-[10px] font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between items-center pt-1">
          <button
            type="button"
            onClick={handleDeleteAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete whole series
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
          >
            Close
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

export default ChequeSeriesReviewModal;
