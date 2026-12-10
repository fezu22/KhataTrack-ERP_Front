import React, { useState, useRef, useEffect } from 'react';
import { formatPKR } from '../../utils/index.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
function ReturnStockModal({
  suppliers,
  products,
  presetSupplierId,
  presetProductId,
  onSubmit,
  onClose
}) {
  const [supplierId, setSupplierId] = useState(presetSupplierId || suppliers[0]?.id || '');
  const [productId, setProductId] = useState(presetProductId || '');
  const [productSearch, setProductSearch] = useState(() => {
    if (presetProductId) {
      const p = products.find((x) => x.id === presetProductId);
      return p ? p.name : '';
    }
    return '';
  });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('Shade Mismatch');
  const [deductionRaw, setDeductionRaw] = useState('');   // string, controlled
  const searchRef = useRef(null);

  const selectedProduct = products.find((p) => p.id === productId);

  // Auto-compute deduction when qty or product changes — but only if user hasn't typed a custom value
  const autoDeduction = (Number(qty) || 0) * (Number(selectedProduct?.purchasePrice) || 0);
  const [userEditedDeduction, setUserEditedDeduction] = useState(false);

  useEffect(() => {
    if (!userEditedDeduction) {
      setDeductionRaw(String(autoDeduction));
    }
  }, [autoDeduction, userEditedDeduction]);

  // Product suggestions filtered by search text
  const suggestions = productSearch.trim()
    ? products.filter((p) =>
        p.name.toLowerCase().includes(productSearch.toLowerCase())
      )
    : products;

  const selectProduct = (p) => {
    setProductId(p.id);
    setProductSearch(p.name);
    setShowSuggestions(false);
    setUserEditedDeduction(false); // recalculate
    setDeductionRaw('');
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const finalDeduction = Number(deductionRaw) || 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!supplierId || !productId || !Number(qty)) return;
    onSubmit({
      supplierId,
      productId,
      qty: Number(qty),
      reason,
      deductionAmount: finalDeduction
    });
  };

  return (
    <ModalShell
      title="Return Stock to Supplier"
      subtitle="Automatically subtracts Inventory (-) and deducts from Supplier Khata (-)"
      maxWidth="max-w-md"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Supplier *</label>
          <select
            required
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg bg-white"
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.city})
              </option>
            ))}
          </select>
        </div>

        {/* Product search with autocomplete */}
        <div ref={searchRef} className="relative">
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Textile Product *
          </label>
          <input
            type="text"
            required
            value={productSearch}
            onChange={(e) => {
              setProductSearch(e.target.value);
              setProductId('');
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Type to search product..."
            className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg bg-white"
          />
          {showSuggestions && suggestions.length > 0 && (
            <ul className="absolute z-50 w-full mt-1 max-h-48 overflow-y-auto bg-white border border-[#E2E8F0] rounded-lg shadow-lg text-xs">
              {suggestions.map((p) => (
                <li
                  key={p.id}
                  onMouseDown={() => selectProduct(p)}
                  className="px-3 py-2 cursor-pointer hover:bg-teal-50 flex justify-between items-center"
                >
                  <span className="font-semibold text-slate-800">{p.name}</span>
                  <span className="text-slate-400 ml-2">Stock: {p.stock} {p.unit}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Return Qty ({selectedProduct?.unit || 'Units'}) *
            </label>
            <input
              required
              type="number"
              min="1"
              max={selectedProduct?.stock || undefined}
              value={qty}
              onChange={(e) => {
                setQty(e.target.value);
                setUserEditedDeduction(false); // recalculate
              }}
              className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Khata Deduction (PKR)
            </label>
            <input
              type="number"
              min="0"
              value={deductionRaw}
              onChange={(e) => {
                setDeductionRaw(e.target.value);
                setUserEditedDeduction(true);
              }}
              onFocus={(e) => e.target.select()}
              className="w-full px-3 py-2 text-xs font-bold border border-[#E2E8F0] rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Return Reason
          </label>
          <input
            list="return-reasons-list"
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Shade Mismatch, Damage, Short Measurement..."
            className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
          />
        </div>

        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
          This will subtract <strong>{qty || 0} {selectedProduct?.unit}</strong> from Inventory and
          minus <strong>{formatPKR(finalDeduction)}</strong> from Supplier Khata.
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg"
          >
            Confirm Return
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

// ============================================================================
export default ReturnStockModal;
