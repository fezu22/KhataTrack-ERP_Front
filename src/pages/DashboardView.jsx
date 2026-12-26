import React, { useState, useMemo, useEffect } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { formatPKR } from '../utils/index.js';

import { activityTimestamp, activityDay, pakistanDateKey, formatActivityTime } from '../utils/activityTime.js';

function DashboardView({
  totalReceivable,
  totalPayable,
  pendingOrders,
  suppliers,
  activities = [],
  ledgerEntries = [],
  parties = [],
  onNavigate,
  onOpenReceive,
  onOpenOrderDetail
}) {
  const [showReceivable, setShowReceivable] = useState(false);
  const [showPayable, setShowPayable] = useState(false);
  const stopAnd = (fn) => (e) => { e.stopPropagation(); e.preventDefault(); fn(); };

  // Activity log filter: 'all' | 'today' | 'week' | 'date' (specific day).
  const [activityFilter, setActivityFilter] = useState('all');
  const [activityDate, setActivityDate] = useState('');
  const [historyView, setHistoryView] = useState('ledger');
  const [visibleCount, setVisibleCount] = useState(50);
  const [todayKey, setTodayKey] = useState(() => pakistanDateKey());

  useEffect(() => {
    const timer = setInterval(() => setTodayKey(pakistanDateKey()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => setVisibleCount(50), [activityFilter, activityDate, historyView]);

  const history = useMemo(() => {
    if (historyView === 'activity') return activities;
    const names = new Map(parties.map(p => [p.id, p]));
    return ledgerEntries.map(entry => {
      const party = names.get(entry.partyId);
      return { ...entry, amount: (entry.type === 'plus' ? 1 : -1) * Number(entry.amount || 0), title: [party?.name || 'Unknown party', party?.city, entry.category, entry.parchiNo && ('Bill / Parchi: ' + entry.parchiNo)].filter(Boolean).join(' • ') };
    });
  }, [historyView, activities, ledgerEntries, parties]);

  const filteredActivities = useMemo(() => {
    const weekAgo = new Date(todayKey + 'T12:00:00+05:00');
    weekAgo.setUTCDate(weekAgo.getUTCDate() - 6);
    const weekAgoKey = pakistanDateKey(weekAgo);

    return history.filter((act) => {
      const d = activityDay(act);
      if (!d) return activityFilter === 'all';
      if (activityFilter === 'today') return d === todayKey;
      if (activityFilter === 'week') return d >= weekAgoKey && d <= todayKey;
      if (activityFilter === 'date') return activityDate ? d === activityDate : true;
      return true;
    }).slice().sort((a, b) => (Date.parse(activityTimestamp(b)) || 0) - (Date.parse(activityTimestamp(a)) || 0));
  }, [history, activityFilter, activityDate, todayKey]);

  const filterBtn = (key, label) => (
    <button
      type="button"
      onClick={() => { setActivityFilter(key); if (key !== 'date') setActivityDate(''); }}
      className={`px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors ${
        activityFilter === key
          ? 'bg-[#0F766E] text-white border-[#0F766E]'
          : 'bg-white text-slate-600 border-[#E2E8F0] hover:border-teal-300'
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="space-y-4">
      {/* Business summary */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <button
          onClick={() => onNavigate('customers')}
          className="text-left bg-white p-3.5 rounded-xl border border-[#E2E8F0] hover:border-emerald-300 transition-colors"
        >
          <div className="flex items-center gap-1.5">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              Total Receivable
            </p>
            <span
              role="button"
              tabIndex={0}
              onClick={stopAnd(() => setShowReceivable((v) => !v))}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') stopAnd(() => setShowReceivable((v) => !v))(e); }}
              className="p-0.5 text-slate-400 hover:text-emerald-600 cursor-pointer"
              title={showReceivable ? 'Hide amount' : 'Show amount'}
              aria-label={showReceivable ? 'Hide amount' : 'Show amount'}
            >
              {showReceivable ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-[#10B981] tabular-nums mt-1">
            {showReceivable ? formatPKR(totalReceivable) : '••••••••'}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Customers se lena hai</p>
        </button>

        <button
          onClick={() => onNavigate('suppliers')}
          className="text-left bg-white p-3.5 rounded-xl border border-[#E2E8F0] hover:border-red-300 transition-colors"
        >
          <div className="flex items-center gap-1.5">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
              Total Payable
            </p>
            <span
              role="button"
              tabIndex={0}
              onClick={stopAnd(() => setShowPayable((v) => !v))}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') stopAnd(() => setShowPayable((v) => !v))(e); }}
              className="p-0.5 text-slate-400 hover:text-red-600 cursor-pointer"
              title={showPayable ? 'Hide amount' : 'Show amount'}
              aria-label={showPayable ? 'Hide amount' : 'Show amount'}
            >
              {showPayable ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </span>
          </div>
          <p className="text-lg sm:text-xl font-extrabold text-[#EF4444] tabular-nums mt-1">
            {showPayable ? formatPKR(totalPayable) : '••••••••'}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Suppliers ko dena hai</p>
        </button>

        <button
          onClick={() => onNavigate('orders')}
          className="text-left bg-white p-3.5 rounded-xl border border-[#E2E8F0] hover:border-teal-300 transition-colors"
        >
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
            Pending Orders
          </p>
          <p className="text-lg sm:text-xl font-extrabold text-[#0F766E] tabular-nums mt-1">
            {pendingOrders.length}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Active mill / stock orders</p>
        </button>

      </div>

      {/* Stock receiving queue */}
      <div className="grid grid-cols-1 gap-4">
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Active Stock Orders
            </h2>
            <button
              onClick={() => onNavigate('orders')}
              className="text-[11px] font-semibold text-[#0F766E] hover:underline"
            >
              View All
            </button>
          </div>
          {pendingOrders.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No pending stock orders.</p>
          ) : (
            <div className="space-y-2.5">
              {pendingOrders.slice(0, 4).map((ord) => {
                const item = ord.items[0];
                const supplier = suppliers.find((s) => s.id === ord.supplierId);
                const ordered = Number(item?.orderedQty) || 0;
                const received = Number(item?.receivedQty) || 0;
                const remaining = Math.max(0, ordered - received - (Number(item?.damagedQty) || 0));
                const pct = ordered > 0 ? Math.min(100, Math.round((received / ordered) * 100)) : 0;
                return (
                  <div key={ord.id} className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {ord.orderNumber} • {item?.productName}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {supplier?.name || 'Supplier'} • {ord.biltyNo}
                        </p>
                      </div>
                      <button
                        onClick={() => (onOpenOrderDetail ? onOpenOrderDetail(ord.id) : onOpenReceive(ord))}
                        className="shrink-0 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#0F766E] text-white hover:bg-[#0D635C]"
                      >
                        Open
                      </button>
                    </div>
                    <div className="mt-2">
                      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-[#10B981] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-600 mt-1 font-medium">
                        <span>Ordered: {ordered} {item?.unit}</span>
                        <span className="text-emerald-700">Received: {received}</span>
                        <span className="text-amber-700">Remaining: {remaining}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* Recent Activity Log */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Activity History
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setHistoryView('ledger')} className={historyView === 'ledger' ? 'text-xs font-bold text-teal-700 underline' : 'text-xs text-slate-500'}>All Khata Entries</button>
            <button type="button" onClick={() => setHistoryView('activity')} className={historyView === 'activity' ? 'text-xs font-bold text-teal-700 underline' : 'text-xs text-slate-500'}>Activity Log</button>
            {filterBtn('all', 'All')}
            {filterBtn('today', 'Today')}
            {filterBtn('week', 'Last 7 Days')}
            <input
              type="date"
              value={activityDate}
              onChange={(e) => { setActivityDate(e.target.value); setActivityFilter('date'); }}
              className={`px-2 py-1 text-[11px] font-semibold rounded-full border bg-white outline-none ${
                activityFilter === 'date'
                  ? 'border-[#0F766E] text-[#0F766E]'
                  : 'border-[#E2E8F0] text-slate-600'
              }`}
            />
          </div>
        </div>
        <p className="text-[10px] text-slate-500 mb-2">{filteredActivities.length} records • Pakistan time (PKT) • Filters use recorded time. Transaction date is shown separately. Older removed activity logs are unavailable.</p>
        {filteredActivities.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            {history.length === 0 ? 'No recent activity yet.' : 'Is filter ke liye koi activity nahi.'}
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {filteredActivities.slice(0, visibleCount).map((act) => (
              <div key={act.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 break-words">{act.title}</p>
                  <p className="text-[11px] font-semibold text-slate-600">{formatActivityTime(act)}</p>
                  <p className="text-[10px] text-slate-400">Transaction date: {act.date || 'Not recorded'}</p>
                  {historyView === 'ledger' && act.note && <p className="text-[10px] text-slate-500 break-words">{act.note}</p>}
                </div>
                {act.amount !== 0 && (
                  <span
                    className={`font-bold tabular-nums whitespace-nowrap ${
                      act.amount > 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
                    }`}
                  >
                    {act.amount > 0 ? '+' : ''}
                    {formatPKR(act.amount)}
                  </span>
                )}
              </div>
            ))}
            {filteredActivities.length > visibleCount && <button type="button" className="mt-3 px-3 py-2 rounded bg-teal-50 text-teal-700 text-xs font-semibold" onClick={() => setVisibleCount(count => count + 50)}>Show more ({filteredActivities.length - visibleCount} remaining)</button>}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
export default DashboardView;
