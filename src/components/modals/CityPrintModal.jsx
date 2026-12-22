import React, { useState, useMemo } from 'react';
import { Printer } from 'lucide-react';
import { formatPKR, printCityDirectoryHtml } from '../../utils/index.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
function CityPrintModal({
  partyType,
  parties,
  ledgerEntries,
  initialCity,
  whatsappSettings,
  onShowToast,
  onClose
}) {
  const isCustomer = partyType === 'customer';
  // Empty set means "All Cities". Otherwise it holds the chosen city names.
  const [selectedCities, setSelectedCities] = useState(() =>
    initialCity && initialCity !== 'All Cities' ? new Set([initialCity]) : new Set()
  );
  const [onlyWithBalance, setOnlyWithBalance] = useState(false);
  const [includeStatements, setIncludeStatements] = useState(false);

  const availableCities = useMemo(() => {
    return Array.from(new Set(parties.map((p) => (p.city || 'Unspecified').trim()))).sort();
  }, [parties]);

  const allSelected = selectedCities.size === 0;

  const toggleCity = (city) => {
    setSelectedCities((prev) => {
      const next = new Set(prev);
      if (next.has(city)) next.delete(city);
      else next.add(city);
      return next;
    });
  };

  const selectAll = () => setSelectedCities(new Set());

  // Label used in the printed header and the button.
  const cityLabel = allSelected
    ? 'All Cities'
    : selectedCities.size === 1
    ? Array.from(selectedCities)[0]
    : `${selectedCities.size} Cities`;

  const groupedByCity = useMemo(() => {
    const map = new Map();
    parties.forEach((p) => {
      const c = (p.city || 'Unspecified').trim();
      if (selectedCities.size > 0 && !selectedCities.has(c)) return;
      if (onlyWithBalance && (Number(p.balance) || 0) === 0) return;
      if (!map.has(c)) map.set(c, []);
      map.get(c).push(p);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([city, items]) => ({
        city,
        items,
        subtotal: items.reduce((s, p) => s + (Number(p.balance) || 0), 0)
      }));
  }, [parties, selectedCities, onlyWithBalance]);

  const totalParties = groupedByCity.reduce((s, g) => s + g.items.length, 0);
  const grandTotal = groupedByCity.reduce((s, g) => s + g.subtotal, 0);

  const handlePrintNow = () => {
    if (totalParties === 0) {
      onShowToast('No parties to print for the selected city', 'error');
      return;
    }
    printCityDirectoryHtml({
      shopName: whatsappSettings.shopName,
      shopWhatsapp: whatsappSettings.shopContactWhatsapp,
      partyType,
      selectedCity: cityLabel,
      groupedByCity,
      includeStatements,
      ledgerEntries
    });
    onShowToast(
      `Opening ${includeStatements ? 'full statements' : 'directory'} print for ${cityLabel}`
    );
  };

  return (
    <ModalShell
      title={`Print ${isCustomer ? 'Customers' : 'Suppliers'} by City`}
      subtitle="Print city-wise summary list or include complete Khata statements"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        <div className="bg-[#F8FAFC] p-3 rounded-xl border border-[#E2E8F0] space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="block text-[11px] font-semibold text-slate-700">
              Select Cities to Print (ek ya multiple)
            </label>
            <span className="text-[10px] text-slate-500">
              {allSelected ? 'All cities selected' : `${selectedCities.size} selected`}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
            <button
              type="button"
              onClick={selectAll}
              className={`px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors ${
                allSelected
                  ? 'bg-[#0F766E] text-white border-[#0F766E]'
                  : 'bg-white text-slate-600 border-[#E2E8F0] hover:border-teal-300'
              }`}
            >
              All Cities
            </button>
            {availableCities.map((c) => {
              const active = selectedCities.has(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggleCity(c)}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-colors ${
                    active
                      ? 'bg-[#0F766E] text-white border-[#0F766E]'
                      : 'bg-white text-slate-600 border-[#E2E8F0] hover:border-teal-300'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1 border-t border-[#E2E8F0]">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyWithBalance}
                onChange={(e) => setOnlyWithBalance(e.target.checked)}
                className="rounded text-[#0F766E]"
              />
              <span>Hide zero balance</span>
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] cursor-pointer">
              <input
                type="checkbox"
                checked={includeStatements}
                onChange={(e) => setIncludeStatements(e.target.checked)}
                className="rounded text-[#0F766E]"
              />
              <span>Include Full Khata Statements</span>
            </label>
          </div>
        </div>

        {/* Preview List */}
        <div className="border border-[#E2E8F0] rounded-xl overflow-hidden max-h-72 overflow-y-auto">
          {groupedByCity.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">No matching parties.</p>
          ) : (
            groupedByCity.map((group) => (
              <div key={group.city} className="border-b border-[#E2E8F0] last:border-b-0">
                <div className="px-3.5 py-2 bg-slate-50 flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>
                    {group.city} ({group.items.length})
                  </span>
                  <span className="tabular-nums">{formatPKR(group.subtotal)}</span>
                </div>
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-slate-100">
                    {group.items.map((p) => {
                      const entryCount = ledgerEntries.filter((e) => e.partyId === p.id).length;
                      return (
                        <tr key={p.id}>
                          <td className="px-3.5 py-2 font-semibold text-slate-900">
                            {p.name}
                            {includeStatements && (
                              <span className="ml-1.5 text-[10px] font-normal px-1.5 py-0.5 rounded bg-teal-50 text-[#0F766E]">
                                {entryCount} entries
                              </span>
                            )}
                          </td>
                          <td className="px-3.5 py-2 text-slate-600 whitespace-nowrap">
                            {p.phone || '—'}
                          </td>
                          <td className="px-3.5 py-2 text-slate-500">{p.address || '—'}</td>
                          <td
                            className={`px-3.5 py-2 text-right font-bold tabular-nums whitespace-nowrap ${
                              Number(p.balance) > 0
                                ? isCustomer
                                  ? 'text-[#10B981]'
                                  : 'text-[#EF4444]'
                                : 'text-slate-600'
                            }`}
                          >
                            {formatPKR(p.balance)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <p className="text-xs font-bold text-slate-700">
            Total ({totalParties}): <span className="text-[#0F766E]">{formatPKR(grandTotal)}</span>
          </p>
          <button
            type="button"
            onClick={handlePrintNow}
            disabled={totalParties === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] rounded-lg disabled:opacity-50"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>
              Print {cityLabel} {includeStatements ? 'Full Statements' : 'List'}
            </span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

// ============================================================================
export default CityPrintModal;
