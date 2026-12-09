import React, { useState } from 'react';
import { Plus, Trash2, Package, ShoppingCart, Check } from 'lucide-react';
import { ORDER_STATUSES, getOffsetDate, formatPKR } from '../../utils/index.js';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
// Create a PO one item at a time. The main area is a single "add item" form;
// as each item is added it appears on the right as a running cart. When the
// owner is happy, "Create Order" saves them all under one PO.
// ============================================================================
const makeDraft = (products, presetProductId) => {
  const first = products.find((p) => p.id === presetProductId) || products[0] || null;
  return {
    mode: products.length > 0 ? 'existing' : 'new',
    productId: first?.id || '',
    newProduct: { name: '', category: 'Lawn 90/70', unit: 'Thaan', articleNo: '', shade: '', lotNo: '' },
    orderedQty: '',
    unitPrice: first ? String(first.purchasePrice || '') : ''
  };
};

function CreateOrderModal({ suppliers, products, presetProductId, onSubmit, onClose }) {
  const [supplierId,   setSupplierId]   = useState(suppliers[0]?.id || '');
  const [expectedDate, setExpectedDate] = useState(getOffsetDate(5));
  const [biltyNo,      setBiltyNo]      = useState('');
  const [status,       setStatus]       = useState('Ordered');

  const [draft, setDraft]   = useState(() => makeDraft(products, presetProductId));
  const [cart,  setCart]    = useState([]);

  const changeProduct = (id) => {
    const p = products.find((x) => x.id === id);
    setDraft((d) => ({ ...d, productId: id, unitPrice: p ? String(p.purchasePrice || '') : '' }));
  };

  const draftLineTotal = (Number(draft.orderedQty) || 0) * (Number(draft.unitPrice) || 0);
  const grandTotal     = cart.reduce((s, r) => s + (Number(r.orderedQty) || 0) * (Number(r.unitPrice) || 0), 0);

  const draftLabel = () => {
    if (draft.mode === 'existing') {
      const p = products.find((x) => x.id === draft.productId);
      return p ? `${p.name}${p.articleNo ? ` (${p.articleNo})` : ''}` : '';
    }
    return draft.newProduct.name.trim();
  };

  const canAdd = () => {
    if (!Number(draft.orderedQty)) return false;
    return draft.mode === 'existing' ? !!draft.productId : !!draft.newProduct.name.trim();
  };

  const addToCart = () => {
    if (!canAdd()) return;
    setCart((rs) => [...rs, {
      key: Math.random().toString(36).slice(2),
      mode: draft.mode,
      productId: draft.mode === 'existing' ? draft.productId : null,
      newProduct: { ...draft.newProduct },
      orderedQty: Number(draft.orderedQty) || 0,
      unitPrice:  Number(draft.unitPrice)  || 0,
      label: draftLabel()
    }]);
    setDraft(makeDraft(products, null));
  };

  const removeFromCart = (key) => setCart((rs) => rs.filter((r) => r.key !== key));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!supplierId || cart.length === 0) return;
    onSubmit({
      supplierId,
      items: cart.map((r) => ({
        mode: r.mode,
        productId: r.productId,
        newProduct: r.newProduct,
        orderedQty: r.orderedQty,
        unitPrice:  r.unitPrice
      })),
      expectedDate, biltyNo, status
    });
  };

  return (
    <ModalShell
      title="Create New Stock Order"
      subtitle="Ek-ek item add karein — side mein cart banta jayega"
      onClose={onClose}
      maxWidth="max-w-5xl"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Order meta */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Supplier / Mill *</label>
            <select required value={supplierId} onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg bg-white">
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.city})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg bg-white">
              {ORDER_STATUSES.filter((s) => s !== 'Completed').map((st) => <option key={st}>{st}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Expected Date</label>
            <input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)}
                   className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg" />
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">Bilty / Transport (Optional)</label>
          <input type="text" value={biltyNo} onChange={(e) => setBiltyNo(e.target.value)}
                 placeholder="e.g., BLT-4420 (Faisal Movers)"
                 className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
          {/* LEFT: Add-one-item form */}
          <div className="lg:col-span-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-700">
              <Package className="h-3.5 w-3.5 text-[#0F766E]" /> Add Item
            </div>

            {/* Existing vs New toggle */}
            <div className="inline-flex bg-white p-0.5 rounded-md border border-[#E2E8F0]">
              <button type="button" onClick={() => setDraft({ ...draft, mode: 'existing' })}
                      className={`px-3 py-1 rounded text-[11px] font-semibold ${draft.mode === 'existing' ? 'bg-[#0F766E] text-white' : 'text-slate-500'}`}>
                Existing Product
              </button>
              <button type="button" onClick={() => setDraft({ ...draft, mode: 'new' })}
                      className={`px-3 py-1 rounded text-[11px] font-semibold ${draft.mode === 'new' ? 'bg-[#0F766E] text-white' : 'text-slate-500'}`}>
                + New Product
              </button>
            </div>

            {draft.mode === 'existing' ? (
              <select value={draft.productId} onChange={(e) => changeProduct(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-[#E2E8F0] rounded-md bg-white">
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.articleNo || p.category} — {p.unit})</option>
                ))}
              </select>
            ) : (
              <div className="space-y-2">
                <input type="text" value={draft.newProduct.name}
                       onChange={(e) => setDraft({ ...draft, newProduct: { ...draft.newProduct, name: e.target.value } })}
                       placeholder="Fabric / Product Name"
                       className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2E8F0] rounded-md" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="text" value={draft.newProduct.category}
                         onChange={(e) => setDraft({ ...draft, newProduct: { ...draft.newProduct, category: e.target.value } })}
                         placeholder="Category"
                         className="px-2.5 py-1.5 text-xs bg-white border border-[#E2E8F0] rounded-md" />
                  <input type="text" value={draft.newProduct.unit}
                         onChange={(e) => setDraft({ ...draft, newProduct: { ...draft.newProduct, unit: e.target.value } })}
                         placeholder="Unit"
                         className="px-2.5 py-1.5 text-xs bg-white border border-[#E2E8F0] rounded-md" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input type="text" value={draft.newProduct.articleNo}
                         onChange={(e) => setDraft({ ...draft, newProduct: { ...draft.newProduct, articleNo: e.target.value } })}
                         placeholder="Article No."
                         className="px-2.5 py-1.5 text-xs bg-white border border-[#E2E8F0] rounded-md" />
                  <input type="text" value={draft.newProduct.shade}
                         onChange={(e) => setDraft({ ...draft, newProduct: { ...draft.newProduct, shade: e.target.value } })}
                         placeholder="Shade"
                         className="px-2.5 py-1.5 text-xs bg-white border border-[#E2E8F0] rounded-md" />
                  <input type="text" value={draft.newProduct.lotNo}
                         onChange={(e) => setDraft({ ...draft, newProduct: { ...draft.newProduct, lotNo: e.target.value } })}
                         placeholder="Lot No."
                         className="px-2.5 py-1.5 text-xs bg-white border border-[#E2E8F0] rounded-md" />
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Qty *</label>
                <input type="number" min="1" value={draft.orderedQty}
                       onChange={(e) => setDraft({ ...draft, orderedQty: e.target.value })}
                       placeholder="e.g., 50"
                       className="w-full px-2.5 py-1.5 text-xs border border-[#E2E8F0] rounded-md bg-white" />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Unit Rate</label>
                <input type="number" min="0" value={draft.unitPrice}
                       onChange={(e) => setDraft({ ...draft, unitPrice: e.target.value })}
                       placeholder="e.g., 6500"
                       className="w-full px-2.5 py-1.5 text-xs border border-[#E2E8F0] rounded-md bg-white" />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Line Total</label>
                <div className="rounded-md border border-dashed border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F766E]">
                  {formatPKR(draftLineTotal)}
                </div>
              </div>
            </div>

            <button type="button" onClick={addToCart} disabled={!canAdd()}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-2 text-xs font-bold text-white hover:bg-[#0D635C] disabled:bg-slate-300 disabled:cursor-not-allowed">
              <Plus className="h-3.5 w-3.5" /> Add to Order
            </button>
          </div>

          {/* RIGHT: Cart */}
          <div className="lg:col-span-2 rounded-xl border border-[#E2E8F0] bg-white p-3 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-700">
                <ShoppingCart className="h-3.5 w-3.5 text-[#0F766E]" /> Your Order
              </div>
              <span className="inline-flex items-center rounded-full bg-[#0F766E] px-2 py-0.5 text-[10px] font-bold text-white">
                {cart.length} item{cart.length === 1 ? '' : 's'}
              </span>
            </div>

            {cart.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-center text-[11px] text-slate-400 border border-dashed border-slate-200 rounded-lg p-4 min-h-[180px]">
                Abhi tak koi item nahi.<br/>Left side se add karte jayein —<br/>yahan live dikhega.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[280px] overflow-y-auto pr-1">
                {cart.map((r, i) => (
                  <div key={r.key} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2 flex items-start gap-2">
                    <span className="shrink-0 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0F766E] text-[9px] font-bold text-white">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-slate-800 truncate">{r.label}</p>
                      <p className="text-[10px] text-slate-500">
                        {r.orderedQty} × {formatPKR(r.unitPrice)} = <span className="font-bold text-[#0F766E]">{formatPKR(r.orderedQty * r.unitPrice)}</span>
                      </p>
                    </div>
                    <button type="button" onClick={() => removeFromCart(r.key)}
                            className="shrink-0 rounded-md p-1 text-red-500 hover:bg-red-50" aria-label="Remove">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-2 border-t border-[#E2E8F0] pt-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-500 uppercase">Grand Total</span>
              <span className="text-sm font-extrabold text-[#0F766E]">{formatPKR(grandTotal)}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1 border-t border-[#E2E8F0]">
          <button type="button" onClick={onClose}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg">
            Cancel
          </button>
          <button type="submit" disabled={cart.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] rounded-lg disabled:bg-slate-300 disabled:cursor-not-allowed">
            <Check className="h-3.5 w-3.5" />
            Create Order ({cart.length})
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export default CreateOrderModal;
