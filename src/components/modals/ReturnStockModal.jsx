import React, { useState } from 'react';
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
  const [productId, setProductId] = useState(presetProductId || products[0]?.id || '');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('Shade Mismatch');

  const selectedProduct = products.find((p) => p.id === productId);
  const autoDeduction = (Number(qty) || 0) * (Number(selectedProduct?.purchasePrice) || 0);
  const [customDeduction, setCustomDeduction] = useState('');
  const finalDeduction = customDeduction !== '' ? Number(customDeduction) : autoDeduction;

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

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Textile Product *
          </label>
          <select
            required
            value={productId}
            onChange={(e) => {
              setProductId(e.target.value);
              setCustomDeduction('');
            }}
            className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg bg-white"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Stock: {p.stock} {p.unit})
              </option>
            ))}
          </select>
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
                setCustomDeduction('');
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
              value={customDeduction !== '' ? customDeduction : autoDeduction}
              onChange={(e) => setCustomDeduction(e.target.value)}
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
