import React, { useMemo, useState } from 'react';
import { formatPKR } from '../../utils/index.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
// Receive stock against a purchase order. Multi-item aware: if the order has
// more than one line, the user picks which line is coming in. The supplier
// khata isn't touched here — the ledger entry already exists from order
// creation; qty/price edits happen in the "View Order" modal instead.
// ============================================================================
function ReceiveOrderModal({ order, supplier, onSubmit, onClose }) {
  const items = order?.items || [];
  const [itemId, setItemId]       = useState(() => {
    // First item with any remaining qty, else first.
    const pending = items.find((it) =>
      (Number(it.orderedQty) || 0) - (Number(it.receivedQty) || 0) - (Number(it.damagedQty) || 0) > 0);
    return (pending || items[0])?.id || '';
  });
  const item = useMemo(() => items.find((it) => it.id === itemId) || items[0], [items, itemId]);
  const remaining = Math.max(
    0,
    (Number(item?.orderedQty) || 0) - (Number(item?.receivedQty) || 0) - (Number(item?.damagedQty) || 0)
  );
  const [receivingQty, setReceivingQty] = useState(String(remaining));
  const [damagedQty,   setDamagedQty]   = useState('0');
  const [biltyNo, setBiltyNo] = useState(order?.biltyNo || '');
  const [note,    setNote]    = useState('');

  const estimatedBill = (Number(receivingQty) || 0) * (Number(item?.unitPrice) || 0);

  // Keep qty default in sync when switching items.
  const pickItem = (id) => {
    const next = items.find((it) => it.id === id);
    const rem  = next ? Math.max(0, (Number(next.orderedQty) || 0) - (Number(next.receivedQty) || 0) - (Number(next.damagedQty) || 0)) : 0;
    setItemId(id);
    setReceivingQty(String(rem));
    setDamagedQty('0');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      orderId: order.id,
      itemId: item?.id,
      receivingQty: Number(receivingQty) || 0,
      damagedQty:   Number(damagedQty)   || 0,
      biltyNo,
      note
    });
  };

  if (!item) return null;

  return (
    <ModalShell
      title={`Receive Stock — ${order.orderNumber}`}
      subtitle={`${items.length} item${items.length > 1 ? 's' : ''} in this order · Supplier: ${supplier?.name || 'Supplier'}`}
      onClose={onClose}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Item picker (hidden if single item) */}
        {items.length > 1 && (
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Which item is coming in? *
            </label>
            <select value={itemId} onChange={(e) => pickItem(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg bg-white">
              {items.map((it) => {
                const rem = (Number(it.orderedQty) || 0) - (Number(it.receivedQty) || 0) - (Number(it.damagedQty) || 0);
                return (
                  <option key={it.id} value={it.id}>
                    {it.productName}{it.articleNo ? ` (${it.articleNo})` : ''} — {rem}/{it.orderedQty} {it.unit} remaining
                  </option>
                );
              })}
            </select>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 text-center bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E2E8F0] text-xs">
          <div>
            <p className="text-[10px] text-slate-400">ORDERED</p>
            <p className="font-bold text-slate-800">{item.orderedQty} {item.unit}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400">ALREADY REC</p>
            <p className="font-bold text-emerald-700">{item.receivedQty || 0}</p>
          </div>
          <div>
            <p className="text-[10px] text-slate-400">REMAINING</p>
            <p className="font-bold text-amber-700">{remaining}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Receiving Now ({item.unit}) *
            </label>
            <input type="number" min="0" value={receivingQty}
                   onChange={(e) => setReceivingQty(e.target.value)}
                   className="w-full px-3 py-2 text-xs font-bold border border-[#E2E8F0] rounded-lg" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Damaged / Rejected
            </label>
            <input type="number" min="0" value={damagedQty}
                   onChange={(e) => setDamagedQty(e.target.value)}
                   className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bilty / Transport No.</label>
            <input type="text" value={biltyNo} onChange={(e) => setBiltyNo(e.target.value)}
                   className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Note</label>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)}
                   placeholder="e.g., Checked & stored in godown"
                   className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg" />
          </div>
        </div>

        <div className="rounded-lg bg-teal-50/70 border border-teal-200 p-2.5 text-xs text-slate-700">
          Estimated line value: <strong>{formatPKR(estimatedBill)}</strong>.
          Supplier khata ka ledger order placement par already add ho chuka — receive se double charge nahi hoga.
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg">
            Cancel
          </button>
          <button type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] rounded-lg">
            Confirm & Update Inventory
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export default ReceiveOrderModal;
