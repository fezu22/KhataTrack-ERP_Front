import React, { useMemo, useState, useEffect } from 'react';
import { Package, Truck, Calendar, Hash, FileText, Trash2, Plus, ChevronLeft, ChevronRight, PackageCheck } from 'lucide-react';
import { formatPKR, getTodayDate } from '../../utils/index.js';
import { confirmDelete, confirmAction, toast } from '../../utils/alerts.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
// Opened from the supplier khata "View Order" link or the Orders card click.
// Item-by-item navigation: tabs on top, one item's full form below. Each
// item is updated individually; order-level fields (bilty, expected date,
// status) stay at the top. On save the linked ledger entry + supplier
// balance recompute from all items' totals.
// ============================================================================
const STATUSES = ['Ordered', 'Partially Received', 'Received', 'Completed', 'Cancelled'];

function OrderReviewModal({ order, supplier, onUpdateOrder, onDeleteOrder, onReceive, onClose }) {
  const [meta, setMeta] = useState(() => ({
    biltyNo:      order?.biltyNo       || '',
    expectedDate: order?.expectedDate  || '',
    status:       order?.status        || 'Ordered'
  }));
  const [rows, setRows] = useState(() =>
    (order?.items || []).map((it) => ({
      ...it,
      _orderedQty: String(it.orderedQty || ''),
      _unitPrice:  String(it.unitPrice  || ''),
      _note:       it.note || ''
    }))
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [receive, setReceive]     = useState({ qty: '', receiveDate: getTodayDate(), bilty: '', note: '' });

  // When the live order updates (e.g. after inline "Record Receiving" fires),
  // refresh received/damaged on each row so the counters below match reality.
  // We keep the user's in-progress edits to qty / price / note intact.
  useEffect(() => {
    setRows((prev) => prev.map((r) => {
      const live = (order?.items || []).find((it) => it.id === r.id);
      if (!live) return r;
      return {
        ...r,
        productId:   live.productId   ?? r.productId,
        receivedQty: live.receivedQty ?? r.receivedQty,
        damagedQty:  live.damagedQty  ?? r.damagedQty
      };
    }));
  }, [order]);

  const currentTotal = useMemo(
    () => (order?.items || []).reduce((s, it) => s + (Number(it.orderedQty) || 0) * (Number(it.unitPrice) || 0), 0),
    [order]
  );
  const draftTotal = useMemo(
    () => rows.reduce((s, r) => s + (Number(r._orderedQty) || 0) * (Number(r._unitPrice) || 0), 0),
    [rows]
  );

  if (!order || !order.items?.length) return null;

  const active = rows[activeIdx] || rows[0];
  const updateActive = (patch) =>
    setRows((rs) => rs.map((r, i) => i === activeIdx ? { ...r, ...patch } : r));

  const removeActive = async () => {
    if (rows.length <= 1) return;
    if ((Number(active?.receivedQty) || 0) + (Number(active?.damagedQty) || 0) > 0) {
      const ok = await confirmAction('Remove received line?', 'Is item ka stock pehle receive ho chuka hai. Line hatane se ledger adjust ho jayega.');
      if (!ok) return;
    }
    const nextRows = rows.filter((_, i) => i !== activeIdx);
    setRows(nextRows);
    setActiveIdx(Math.max(0, activeIdx - (activeIdx >= nextRows.length ? 1 : 0)));
  };

  const addItem = () => {
    const base = rows[0] || {};
    setRows((rs) => [...rs, {
      id: `oi-${Date.now()}`,
      productId: null,
      productName: '',
      articleNo: '', shade: '', lotNo: '',
      category: base.category || 'Textile',
      unit: base.unit || 'Thaan',
      unitPrice: 0, orderedQty: 0, receivedQty: 0, damagedQty: 0,
      _orderedQty: '', _unitPrice: '', _note: ''
    }]);
    setActiveIdx(rows.length);
  };

  const save = async () => {
    // Incomplete lines are left out below; never drop one that was already saved.
    const broken = rows.findIndex((r) => (order.items || []).some((it) => it.id === r.id)
      && (!(r.productName || '').trim() || !(Number(r._orderedQty) > 0)));
    if (broken !== -1) {
      setActiveIdx(broken);
      toast.error('Is item ka naam aur quantity likhein');
      return;
    }
    const items = rows
      .filter((r) => (r.productName || '').trim() && Number(r._orderedQty) > 0)
      .map((r) => {
        // receivedQty / damagedQty / productId can have changed via the
        // inline "Record Receiving" AFTER this modal opened. The modal's
        // local `rows` snapshot is stale for those fields — read them from
        // the live order so Save doesn't silently zero out received stock.
        const live = (order.items || []).find((it) => it.id === r.id);
        return {
          id: r.id,
          productId: live?.productId ?? r.productId,
          productName: r.productName.trim(),
          articleNo: r.articleNo || '',
          shade: r.shade || '',
          lotNo: r.lotNo || '',
          category: r.category || 'Textile',
          unit: r.unit || 'Thaan',
          unitPrice: Number(r._unitPrice) || 0,
          orderedQty: Number(r._orderedQty) || 0,
          receivedQty: Number(live?.receivedQty ?? r.receivedQty) || 0,
          damagedQty:  Number(live?.damagedQty  ?? r.damagedQty)  || 0,
          note: (r._note || '').trim()
        };
      });
    if (items.length === 0) return;
    if (draftTotal !== currentTotal) {
      const ok = await confirmAction(
        'Update order?',
        `Order total ${formatPKR(currentTotal)} se ${formatPKR(draftTotal)} ho jayega. Supplier khata bhi sync hoga.`
      );
      if (!ok) return;
    }
    onUpdateOrder(order.id, {
      biltyNo: meta.biltyNo.trim() || 'Pending Dispatch',
      expectedDate: meta.expectedDate,
      status: meta.status,
      items
    });
    onClose();
  };

  const remove = async () => {
    const ok = await confirmDelete(`${order.orderNumber} — ledger se bhi reverse hoga.`);
    if (!ok) return;
    onDeleteOrder(order.id);
    onClose();
  };

  const activeLineTotal = (Number(active?._orderedQty) || 0) * (Number(active?._unitPrice) || 0);
  const activeReceived  = (Number(active?.receivedQty)  || 0) + (Number(active?.damagedQty) || 0);
  const activeRemaining = Math.max(0, (Number(active?._orderedQty) || 0) - activeReceived);

  const recordReceiving = () => {
    const qty = Number(receive.qty) || 0;
    if (qty <= 0) return;
    if (!onReceive || !active) return;
    onReceive({
      orderId: order.id,
      itemId: active.id,
      receivingQty: qty,
      damagedQty:   0,
      receiveDate:  receive.receiveDate || getTodayDate(),
      biltyNo: receive.bilty.trim() || meta.biltyNo,
      note:    receive.note.trim()  || 'Stock received'
    });
    setReceive({ qty: '', receiveDate: getTodayDate(), bilty: '', note: '' });
  };

  return (
    <ModalShell
      title={`Order ${order.orderNumber}`}
      subtitle={supplier ? `${supplier.name} · ${supplier.city || ''} · ${rows.length} item${rows.length > 1 ? 's' : ''}` : ''}
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-3">
        {/* Order meta summary strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <Stat icon={<Calendar className="h-3.5 w-3.5" />} label="Ordered" value={order.orderDate} />
          <Stat icon={<Truck    className="h-3.5 w-3.5" />} label="Bilty"   value={order.biltyNo || '—'} />
          <Stat icon={<Hash     className="h-3.5 w-3.5" />} label="Items"   value={String(rows.length)} />
          <Stat icon={<Package  className="h-3.5 w-3.5" />} label="Total"   value={formatPKR(draftTotal)} />
        </div>

        {/* Order-level editable */}
        <div className="rounded-xl border border-[#E2E8F0] p-3 space-y-2 bg-[#F8FAFC]">
          <h4 className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Order Details</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <Field label="Status">
              <select value={meta.status} onChange={(e) => setMeta({ ...meta, status: e.target.value })}
                      className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Bilty No">
              <input type="text" value={meta.biltyNo}
                     onChange={(e) => setMeta({ ...meta, biltyNo: e.target.value })}
                     className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs" />
            </Field>
            <Field label="Expected Date">
              <input type="date" value={meta.expectedDate}
                     onChange={(e) => setMeta({ ...meta, expectedDate: e.target.value })}
                     className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs" />
            </Field>
          </div>
        </div>

        {/* Item tabs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-700">Items</h4>
            <button type="button" onClick={addItem}
                    className="inline-flex items-center gap-1 rounded-md bg-[#0F766E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0D635C]">
              <Plus className="h-3 w-3" /> Add Item
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E2E8F0] -mb-px">
            {rows.map((r, i) => {
              const done = (Number(r.receivedQty) || 0) + (Number(r.damagedQty) || 0) >= (Number(r.orderedQty) || 0) && Number(r.orderedQty) > 0;
              return (
                <button key={r.id || i} type="button" onClick={() => setActiveIdx(i)}
                        className={`shrink-0 px-3 py-2 text-[11px] font-semibold border-b-2 flex items-center gap-1.5 ${
                          i === activeIdx
                            ? 'border-[#0F766E] text-[#0F766E] bg-teal-50/40'
                            : 'border-transparent text-slate-500 hover:text-slate-700'
                        }`}>
                  <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${i === activeIdx ? 'bg-[#0F766E] text-white' : 'bg-slate-200 text-slate-600'}`}>{i + 1}</span>
                  <span className="truncate max-w-[120px]">{r.productName || 'New item'}</span>
                  {done && <span className="rounded-full bg-emerald-100 px-1 text-[8px] font-bold text-emerald-700">✓</span>}
                </button>
              );
            })}
          </div>

          {/* Active item form */}
          {active && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button type="button" disabled={activeIdx === 0}
                          onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                          className="inline-flex items-center gap-0.5 rounded-md border border-[#E2E8F0] px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">
                    <ChevronLeft className="h-3 w-3" /> Prev
                  </button>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    Item {activeIdx + 1} of {rows.length}
                    {activeReceived > 0 && (
                      <span className="ml-2 inline-flex rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] text-emerald-700">
                        {activeReceived}/{active._orderedQty} {active.unit} received
                      </span>
                    )}
                  </span>
                  <button type="button" disabled={activeIdx === rows.length - 1}
                          onClick={() => setActiveIdx((i) => Math.min(rows.length - 1, i + 1))}
                          className="inline-flex items-center gap-0.5 rounded-md border border-[#E2E8F0] px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">
                    Next <ChevronRight className="h-3 w-3" />
                  </button>
                </div>
                {rows.length > 1 && (
                  <button type="button" onClick={removeActive}
                          className="rounded-md p-1 text-red-500 hover:bg-red-50" aria-label="Remove this item">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Field label="Product Name">
                  <input type="text" value={active.productName}
                         onChange={(e) => updateActive({ productName: e.target.value })}
                         className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs" />
                </Field>
                <Field label="Article / Shade / Lot">
                  <div className="flex gap-1">
                    <input type="text" value={active.articleNo} placeholder="Article"
                           onChange={(e) => updateActive({ articleNo: e.target.value })}
                           className="w-1/3 rounded-md border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs" />
                    <input type="text" value={active.shade} placeholder="Shade"
                           onChange={(e) => updateActive({ shade: e.target.value })}
                           className="w-1/3 rounded-md border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs" />
                    <input type="text" value={active.lotNo} placeholder="Lot"
                           onChange={(e) => updateActive({ lotNo: e.target.value })}
                           className="w-1/3 rounded-md border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs" />
                  </div>
                </Field>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Field label={`Qty (${active.unit})`}>
                  <input type="number" min="0" value={active._orderedQty}
                         onChange={(e) => updateActive({ _orderedQty: e.target.value })}
                         className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs" />
                </Field>
                <Field label="Unit (name)">
                  <input type="text" value={active.unit}
                         onChange={(e) => updateActive({ unit: e.target.value })}
                         className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs" />
                </Field>
                <Field label="Unit Price">
                  <input type="number" min="0" value={active._unitPrice}
                         onChange={(e) => updateActive({ _unitPrice: e.target.value })}
                         className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs" />
                </Field>
                <Field label="Line Total">
                  <div className="rounded-md border border-dashed border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F766E]">
                    {formatPKR(activeLineTotal)}
                  </div>
                </Field>
              </div>

              <Field label="Note / Remarks">
                <input type="text" value={active._note}
                       onChange={(e) => updateActive({ _note: e.target.value })}
                       placeholder="e.g., priority, special shade mix…"
                       className="w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs" />
              </Field>

              {/* Receive stock (inline) */}
              {onReceive && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5 space-y-2 mt-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                      <PackageCheck className="h-3.5 w-3.5" /> Record Stock Receiving
                    </div>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      Remaining: {activeRemaining} {active.unit}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <Field label={`Receive Now (${active.unit})`}>
                      <input type="number" min="0" max={activeRemaining} value={receive.qty}
                             onChange={(e) => {
                               const v = Math.min(Number(e.target.value), activeRemaining);
                               setReceive({ ...receive, qty: String(v < 0 ? 0 : v) });
                             }}
                             placeholder={String(activeRemaining)}
                             className="w-full rounded-md border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold" />
                    </Field>
                    <Field label="Receive Date">
                      <input type="date" value={receive.receiveDate}
                             onChange={(e) => setReceive({ ...receive, receiveDate: e.target.value })}
                             className="w-full rounded-md border border-emerald-200 bg-white px-2.5 py-1.5 text-xs" />
                    </Field>
                    <Field label="Bilty (Optional)">
                      <input type="text" value={receive.bilty}
                             onChange={(e) => setReceive({ ...receive, bilty: e.target.value })}
                             placeholder={meta.biltyNo || 'BLT-####'}
                             className="w-full rounded-md border border-emerald-200 bg-white px-2.5 py-1.5 text-xs" />
                    </Field>
                    <Field label="Note">
                      <input type="text" value={receive.note}
                             onChange={(e) => setReceive({ ...receive, note: e.target.value })}
                             placeholder="e.g., godown mein rakh diya"
                             className="w-full rounded-md border border-emerald-200 bg-white px-2.5 py-1.5 text-xs" />
                    </Field>
                  </div>
                  <button type="button" onClick={recordReceiving}
                          disabled={!(Number(receive.qty) > 0)}
                          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed">
                    <PackageCheck className="h-3.5 w-3.5" />
                    Confirm Receiving (inventory mein add ho jayega)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Receiving history */}
        {order.receivingLogs?.length > 0 && (
          <div className="rounded-xl border border-[#E2E8F0] p-3 space-y-2">
            <h4 className="text-[10px] font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1">
              <FileText className="h-3 w-3" /> Receiving History
            </h4>
            <div className="divide-y divide-[#E2E8F0]">
              {order.receivingLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between py-1.5 text-[11px]">
                  <span className="text-slate-700">
                    {log.date} · <span className="font-semibold">{log.qty}</span>
                    {log.damaged ? ` · ${log.damaged} damaged` : ''}
                  </span>
                  <span className="text-slate-500 truncate max-w-[60%] text-right">{log.note || '—'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
          <button onClick={remove}
                  className="px-3 py-2 rounded-lg text-xs font-semibold text-red-600 border border-red-100 hover:bg-red-50">
            Delete Order
          </button>
          <div className="flex gap-2">
            <button onClick={onClose}
                    className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200">
              Cancel
            </button>
            <button onClick={save}
                    className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] text-white hover:bg-[#0D635C]">
              Save All Changes
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white p-2">
      <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">
        {icon}<span>{label}</span>
      </div>
      <div className="mt-0.5 text-xs font-semibold text-slate-800 truncate">{value}</div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block text-[10px] font-semibold text-slate-600">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

export default OrderReviewModal;
