import React, { useState, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { ORDER_STATUSES } from '../utils/index.js';
// ============================================================================
function OrdersView({ orders, suppliers, globalSearch, onOpenCreate, onOpenReceive, onOpenDetail }) {
  const [statusFilter, setStatusFilter] = useState('All');

  const filteredOrders = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (!q) return true;
      const supplier = suppliers.find((s) => s.id === o.supplierId);
      const itemsText = (o.items || []).map((it) => `${it.productName} ${it.articleNo || ''}`).join(' ').toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        (o.biltyNo || '').toLowerCase().includes(q) ||
        (supplier?.name || '').toLowerCase().includes(q) ||
        itemsText.includes(q)
      );
    });
  }, [orders, suppliers, statusFilter, globalSearch]);

  const statusBadgeClass = (status) => {
    if (status === 'Completed') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Partially Received') return 'bg-amber-50 text-amber-800 border-amber-200';
    if (status === 'Dispatched (Bilty)') return 'bg-sky-50 text-sky-700 border-sky-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Stock Receive</h2>
          <p className="text-[11px] text-slate-500">
            Supplier orders aur received stock yahan manage karein.
          </p>
        </div>
        <button
          onClick={onOpenCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] text-white hover:bg-[#0D635C]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Supplier Order</span>
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {['All', ...ORDER_STATUSES].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
              statusFilter === st
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Order Cards Grid */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-10 text-center text-xs text-slate-400">
          No stock orders found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredOrders.map((ord) => {
            const supplier = suppliers.find((s) => s.id === ord.supplierId);
            const items    = ord.items || [];
            const item     = items[0];
            // Aggregate progress across EVERY line so the card mirrors the real PO.
            const ordered   = items.reduce((s, it) => s + (Number(it.orderedQty)  || 0), 0);
            const received  = items.reduce((s, it) => s + (Number(it.receivedQty) || 0), 0);
            const damaged   = items.reduce((s, it) => s + (Number(it.damagedQty)  || 0), 0);
            const remaining = Math.max(0, ordered - received - damaged);
            const pct       = ordered > 0 ? Math.min(100, Math.round((received / ordered) * 100)) : 0;
            const title     = items.length === 1
              ? item?.productName
              : `${items.length} items (${items[0]?.productName}…)`;
            const grandValue = items.reduce((s, it) => s + (Number(it.orderedQty) || 0) * (Number(it.unitPrice) || 0), 0);

            return (
              <div key={ord.id}
                   onClick={() => onOpenDetail && onOpenDetail(ord.id)}
                   className="bg-white rounded-xl border border-[#E2E8F0] p-3.5 space-y-2.5 cursor-pointer hover:border-[#0F766E] hover:shadow-md transition">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-[#0F766E]">{ord.orderNumber}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadgeClass(ord.status)}`}>
                        {ord.status}
                      </span>
                      <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                        {items.length} item{items.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-1 truncate" title={title}>
                      {title}
                    </h3>
                    <p className="text-[11px] text-slate-500 truncate">
                      {supplier?.name || 'Supplier'} • {ord.biltyNo}
                    </p>
                  </div>

                  <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                    Click to open &rsaquo;
                  </span>
                </div>

                {/* Items preview (multi-item cards) */}
                {items.length > 1 && (
                  <div className="rounded-lg border border-[#E2E8F0] bg-white">
                    <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Items ({items.length})
                      </span>
                      <span className="text-[10px] font-bold text-[#0F766E]">
                        Total: Rs. {grandValue.toLocaleString()}
                      </span>
                    </div>
                    <div className="max-h-[132px] overflow-y-auto divide-y divide-[#F1F5F9]">
                      {items.map((it, i) => {
                        const got  = (Number(it.receivedQty) || 0) + (Number(it.damagedQty) || 0);
                        const full = got >= (Number(it.orderedQty) || 0) && Number(it.orderedQty) > 0;
                        return (
                          <div key={it.id || i} className="flex items-center gap-2 px-2.5 py-1.5 text-[11px]">
                            <span className={`shrink-0 inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${full ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-600'}`}>
                              {full ? '✓' : i + 1}
                            </span>
                            <span className="flex-1 min-w-0 truncate text-slate-800 font-medium">
                              {it.productName}{it.articleNo ? <span className="text-slate-400"> · {it.articleNo}</span> : null}
                            </span>
                            <span className="shrink-0 text-slate-500 tabular-nums">
                              {got}/{it.orderedQty} {it.unit}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Progress Bar & Counts */}
                <div className="bg-[#F8FAFC] p-2.5 rounded-lg border border-[#E2E8F0]">
                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-[#10B981] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-[10.5px] font-semibold mt-2 text-center">
                    <div className="text-slate-700">
                      <span className="block text-[9.5px] text-slate-400">ORDERED</span>
                      {ordered}{items.length === 1 ? ` ${item?.unit}` : ''}
                    </div>
                    <div className="text-emerald-700">
                      <span className="block text-[9.5px] text-slate-400">RECEIVED</span>
                      {received}
                    </div>
                    <div className="text-amber-700">
                      <span className="block text-[9.5px] text-slate-400">REMAINING</span>
                      {remaining}
                    </div>
                    <div className="text-red-600">
                      <span className="block text-[9.5px] text-slate-400">DAMAGED</span>
                      {damaged}
                    </div>
                  </div>
                </div>

                {/* Receiving Logs Preview */}
                {ord.receivingLogs && ord.receivingLogs.length > 0 && (
                  <div className="text-[10.5px] text-slate-500 space-y-1">
                    {ord.receivingLogs.slice(0, 2).map((log) => (
                      <div key={log.id} className="flex justify-between gap-2">
                        <span className="truncate">
                          • {log.date}: +{log.qty} {item?.unit} ({log.note})
                        </span>
                        <span className="shrink-0 font-mono text-slate-400">{log.biltyNo}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
export default OrdersView;
