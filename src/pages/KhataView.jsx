import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Minus, RotateCcw, FileText, Printer, MapPin, Phone, Edit2, Bell, History, Eye, HandCoins, Search, X, Trash2 } from 'lucide-react';
import { formatPKR, formatPartyLocation } from '../utils/index.js';
import { confirmDelete } from '../utils/alerts.js';
// ============================================================================
function KhataView({
  partyType,
  onSwitchTab,
  parties,
  ledgerEntries,
  orders = [],
  selectedPartyId,
  onSelectParty,
  globalSearch,
  whatsappSettings,
  onOpenAddParty,
  onEditParty,
  onOpenCityPrint,
  onOpenEntry,
  onOpenFullStatement,
  onOpenPdfPreview,
  onTogglePlanReminder,
  onOpenReturnStock,
  onOpenChequeSeries,
  onOpenReceiveAll,
  onOpenOrder,
  onEditEntry,
  onDeleteEntry
}) {
  const isCustomer = partyType === 'customer';
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [localSearch, setLocalSearch] = useState('');

  const cities = useMemo(() => {
    const unique = Array.from(new Set(parties.map((p) => (p.city || 'Unspecified').trim()))).sort();
    return ['All Cities', ...unique];
  }, [parties]);

  useEffect(() => {
    if (cityFilter !== 'All Cities' && !cities.includes(cityFilter)) {
      setCityFilter('All Cities');
    }
  }, [cities, cityFilter]);

  const filteredParties = useMemo(() => {
    const qGlobal = globalSearch.trim().toLowerCase();
    const qLocal  = localSearch.trim().toLowerCase();
    const matches = (p, q) => (
      p.name.toLowerCase().includes(q) ||
      (p.phone || '').toLowerCase().includes(q) ||
      (p.city || 'Unspecified').toLowerCase().includes(q) ||
      (p.address || '').toLowerCase().includes(q)
    );
    return parties.filter((p) => {
      const pCity = (p.city || 'Unspecified').trim();
      if (cityFilter !== 'All Cities' && pCity !== cityFilter) return false;
      if (qGlobal && !matches(p, qGlobal)) return false;
      if (qLocal  && !matches(p, qLocal))  return false;
      return true;
    });
  }, [parties, cityFilter, globalSearch, localSearch]);

  const groupedParties = useMemo(() => {
    const map = new Map();
    filteredParties.forEach((p) => {
      const city = (p.city || 'Unspecified').trim();
      if (!map.has(city)) map.set(city, []);
      map.get(city).push(p);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([city, items]) => ({
        city,
        items,
        subtotal: items.reduce((s, item) => s + (Number(item.balance) || 0), 0)
      }));
  }, [filteredParties]);

  const selectedParty =
    filteredParties.find((p) => p.id === selectedPartyId) ||
    parties.find((p) => p.id === selectedPartyId) ||
    filteredParties[0] ||
    null;

  const selectedLedger = useMemo(() => {
    if (!selectedParty) return [];
    const sorted = ledgerEntries
      .filter((e) => e.partyId === selectedParty.id)
      .sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date));
    let running = 0;
    return sorted
      .map((e) => {
        running = e.type === 'plus' ? running + Number(e.amount) : running - Number(e.amount);
        return { ...e, runningBalance: running };
      })
      .reverse();
  }, [ledgerEntries, selectedParty]);

  return (
    <div className="space-y-3">
      {/* Top Bar: Switch Tabs + Print by City + Add New */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex bg-white p-1 rounded-xl border border-[#E2E8F0]">
          <button
            onClick={() => onSwitchTab('customer')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              isCustomer ? 'bg-[#0F766E] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Customers (Receivable)
          </button>
          <button
            onClick={() => onSwitchTab('supplier')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              !isCustomer ? 'bg-[#0F766E] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Suppliers (Payable)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isCustomer && onOpenReceiveAll && (
            <button
              onClick={onOpenReceiveAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <HandCoins className="w-3.5 h-3.5" />
              <span>Receive All (City)</span>
            </button>
          )}
          <button
            onClick={() => onOpenCityPrint(partyType, cityFilter)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#E2E8F0] text-slate-700 hover:bg-slate-50"
          >
            <Printer className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>Print {isCustomer ? 'Customers' : 'Suppliers'} by City</span>
          </button>

          <button
            onClick={() => onOpenAddParty(partyType)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0F766E] text-white hover:bg-[#0D635C]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add {isCustomer ? 'Customer' : 'Supplier'}</span>
          </button>
        </div>
      </div>

      {/* Local search for this page */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder={`Search ${isCustomer ? 'customer' : 'supplier'} by name, phone, city, address…`}
          className="w-full rounded-xl border border-[#E2E8F0] bg-white px-9 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
        />
        {localSearch && (
          <button
            type="button"
            onClick={() => setLocalSearch('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* City Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {cities.map((c) => (
          <button
            key={c}
            onClick={() => setCityFilter(c)}
            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
              cityFilter === c
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
            }`}
          >
            <MapPin className="w-3 h-3" />
            <span>{c}</span>
          </button>
        ))}
      </div>

      {/* Split View: Party List (Grouped by City) + Selected Party Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Left Panel: Grouped Party List */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#E2E8F0] overflow-hidden flex flex-col max-h-[72vh]">
          <div className="px-3 py-2 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>
              {filteredParties.length} {isCustomer ? 'Customers' : 'Suppliers'}
            </span>
            <span>{groupedParties.length} Cities</span>
          </div>

          <div className="overflow-y-auto divide-y divide-[#E2E8F0]">
            {groupedParties.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No matching parties found.</p>
            ) : (
              groupedParties.map((group) => (
                <div key={group.city}>
                  {/* City Group Header */}
                  <div className="px-3 py-1.5 bg-slate-50 border-b border-[#E2E8F0] flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                      <MapPin className="w-3 h-3 text-[#0F766E]" />
                      <span>{group.city}</span>
                      <span className="text-[10px] font-normal text-slate-500">
                        ({group.items.length})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-600 tabular-nums">
                        {formatPKR(group.subtotal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenCityPrint(partyType, group.city)}
                        title={`Print ${group.city} list`}
                        className="p-1 rounded hover:bg-slate-200 text-slate-500 hover:text-[#0F766E]"
                      >
                        <Printer className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Parties in City */}
                  <div className="divide-y divide-slate-100">
                    {group.items.map((p) => {
                      const active = selectedParty?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => onSelectParty(p.id)}
                          className={`w-full text-left px-3 py-2.5 flex items-start justify-between gap-2 transition-colors ${
                            active ? 'bg-teal-50/70 border-l-2 border-l-[#0F766E]' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                              {p.address || p.city}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{p.phone || 'No phone'}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p
                              className={`text-xs font-extrabold tabular-nums ${
                                Number(p.balance) > 0
                                  ? isCustomer
                                    ? 'text-[#10B981]'
                                    : 'text-[#EF4444]'
                                  : 'text-slate-500'
                              }`}
                            >
                              {formatPKR(p.balance)}
                            </p>
                            <p className="text-[9.5px] text-slate-400">
                              {Number(p.balance) > 0
                                ? isCustomer
                                  ? 'Lena hai'
                                  : 'Dena hai'
                                : Number(p.balance) < 0
                                ? 'Advance'
                                : 'Clear'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Panel: Selected Party Detail & Transactions */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#E2E8F0] flex flex-col overflow-hidden">
          {!selectedParty ? (
            <div className="p-10 text-center text-xs text-slate-400">
              Select a {isCustomer ? 'Customer' : 'Supplier'} to view their Khata statement.
            </div>
          ) : (
            <>
              {/* Selected Party Header */}
              <div className="p-3.5 border-b border-[#E2E8F0] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-extrabold text-slate-900 truncate">
                        {selectedParty.name}
                      </h2>
                      <button
                        onClick={() => onEditParty(selectedParty)}
                        className="p-1 rounded-md text-slate-400 hover:text-[#0F766E] hover:bg-slate-100"
                        title="Edit City / Address / Phone"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {selectedParty.phone || 'No Phone'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#0F766E]" />
                        {formatPartyLocation(selectedParty)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-[10px] font-semibold uppercase text-slate-400">
                      {isCustomer ? 'Net Receivable (Lena)' : 'Net Payable (Dena)'}
                    </p>
                    <p
                      className={`text-xl font-extrabold tabular-nums ${
                        Number(selectedParty.balance) > 0
                          ? isCustomer
                            ? 'text-[#10B981]'
                            : 'text-[#EF4444]'
                          : 'text-slate-800'
                      }`}
                    >
                      {formatPKR(selectedParty.balance)}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onOpenEntry(selectedParty, 'plus')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#10B981] text-white hover:bg-emerald-600"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isCustomer ? 'Add Bill / Udhar (+)' : 'Add Purchase Bill (+)'}</span>
                  </button>

                  <button
                    onClick={() => onOpenEntry(selectedParty, 'minus')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#EF4444] text-white hover:bg-red-600"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>{isCustomer ? 'Payment Received (-)' : 'Payment Paid (-)'}</span>
                  </button>

                  {!isCustomer && (
                    <button
                      onClick={() => onOpenReturnStock(selectedParty)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Return Stock</span>
                    </button>
                  )}

                  <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                    <button
                      onClick={() => onOpenFullStatement(selectedParty)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#0F766E] bg-teal-50 border border-teal-200 hover:bg-teal-100"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Full Statement</span>
                    </button>

                    <button
                      onClick={() => onOpenPdfPreview(selectedParty)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>WhatsApp PDF</span>
                    </button>
                  </div>
                </div>

                {/* Flow 2: Per-Customer Automated Installment Reminder Consent (Cloud API) */}
                {isCustomer && (
                  <div className="px-3 py-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Bell className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                      <span>
                        <strong>Auto Cloud Reminder (8 AM PKT):</strong>{' '}
                        {whatsappSettings.dailyRemindersEnabled ? 'Shop Enabled' : 'Shop Paused'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedParty.reminderConsent)}
                          onChange={(e) =>
                            onTogglePlanReminder(
                              selectedParty,
                              e.target.checked,
                              e.target.checked ? Boolean(selectedParty.reminderEnabled) : false
                            )
                          }
                          className="rounded text-[#0F766E]"
                        />
                        <span>Customer Consent</span>
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[#0F766E]">
                        <input
                          type="checkbox"
                          disabled={!selectedParty.reminderConsent}
                          checked={Boolean(selectedParty.reminderEnabled)}
                          onChange={(e) =>
                            onTogglePlanReminder(selectedParty, true, e.target.checked)
                          }
                          className="rounded text-[#0F766E] disabled:opacity-40"
                        />
                        <span>Reminder ON</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Ledger History Table */}
              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Parchi / Vaada</th>
                      <th className="px-3 py-2">Note / Category</th>
                      <th className="px-3 py-2 text-right">Amount (+/-)</th>
                      <th className="px-3 py-2 text-right">Running Balance</th>
                      <th className="px-2 py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {selectedLedger.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          No Khata entries recorded yet.
                        </td>
                      </tr>
                    ) : (
                      selectedLedger.map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2 text-[11px] text-slate-500 whitespace-nowrap">
                            {entry.date}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <div className="text-[11px] font-mono font-semibold text-slate-700">
                              {entry.parchiNo || '—'}
                            </div>
                            {entry.dueDate && (
                              <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9.5px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                Vaada: {entry.dueDate}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-slate-800 font-medium">{(entry.note || '').split('\n')[0]}</p>
                                <span className="text-[10px] text-slate-400">{entry.category}</span>
                              </div>
                              {entry.sourceChequeSeriesId && onOpenChequeSeries && (
                                <button
                                  type="button"
                                  onClick={() => onOpenChequeSeries(entry.sourceChequeSeriesId)}
                                  className="shrink-0 inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-1 text-[10px] font-semibold text-[#0F766E] hover:bg-teal-100"
                                  title="Review cheques in this series"
                                >
                                  <Eye className="h-3 w-3" />
                                  Review
                                </button>
                              )}
                              {(() => {
                                if (!onOpenOrder) return null;
                                // Direct link via sourceOrderId; fallback: match by parchi == orderNumber.
                                let orderId = entry.sourceOrderId;
                                if (!orderId && entry.parchiNo && /^PO-/i.test(entry.parchiNo)) {
                                  const ord = orders.find((o) => o.orderNumber === entry.parchiNo);
                                  if (ord) orderId = ord.id;
                                }
                                if (!orderId) return null;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => onOpenOrder(orderId)}
                                    className="shrink-0 inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100"
                                    title="View / edit this purchase order"
                                  >
                                    <Eye className="h-3 w-3" />
                                    View Order
                                  </button>
                                );
                              })()}
                            </div>
                          </td>
                          <td
                            className={`px-3 py-2 text-right font-bold tabular-nums whitespace-nowrap ${
                              entry.type === 'plus' ? 'text-[#10B981]' : 'text-[#EF4444]'
                            }`}
                          >
                            {entry.type === 'plus' ? '+' : '-'} {formatPKR(entry.amount)}
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatPKR(entry.runningBalance)}
                          </td>
                          <td className="px-2 py-2 text-right whitespace-nowrap">
                            {!(entry.sourceOrderId || entry.sourceChequeSeriesId) && (
                              <div className="inline-flex gap-1">
                                {onEditEntry && (
                                  <button
                                    type="button"
                                    onClick={() => onEditEntry(selectedParty, entry)}
                                    title="Edit entry"
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                                  >
                                    <Edit2 className="h-3 w-3" /> Edit
                                  </button>
                                )}
                                {onDeleteEntry && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (await confirmDelete(`${entry.parchiNo || entry.note || 'Entry'} (${formatPKR(entry.amount)})`)) {
                                        onDeleteEntry(entry.id);
                                      }
                                    }}
                                    title="Delete entry"
                                    className="inline-flex items-center gap-1 rounded-md border border-red-100 bg-white px-2 py-1 text-[10px] font-semibold text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3 w-3" /> Delete
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
export default KhataView;
