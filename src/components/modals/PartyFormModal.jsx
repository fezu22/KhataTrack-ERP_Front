import React, { useState, useRef, useEffect } from 'react';
import { Phone } from 'lucide-react';
import ModalShell from '../ModalShell.jsx';

// ============================================================================
function PartyFormModal({ type, editingParty, onSubmit, onClose }) {
  const isCustomer = type === 'customer';
  const [name, setName] = useState(editingParty?.name || '');
  const [phone, setPhone] = useState(editingParty?.phone || '');
  const [city, setCity] = useState(editingParty?.city || '');
  const [address, setAddress] = useState(editingParty?.address || '');
  const [openingBalance, setOpeningBalance] = useState('');
  const nameRef = useRef(null);

  // Put the cursor in the Party / Shop Name field as soon as the modal opens.
  useEffect(() => {
    const id = setTimeout(() => nameRef.current?.focus(), 50);
    return () => clearTimeout(id);
  }, []);

  const titleCase = (s = '') =>
    s.replace(/(^|[\s\-/_.,;:'"(\[])([a-z])/g, (_, pre, ch) => pre + ch.toUpperCase());

  // Browser extensions (password managers, autofill) can dispatch a synthetic
  // change event with an empty value to "prepare" the field before fill,
  // which wipes what the user is editing. Ignore any synthetic event that
  // would clear a field that currently has content.
  const safeChange = (current, setter) => (e) => {
    const next = e.target.value;
    if (e.nativeEvent && e.nativeEvent.isTrusted === false && next === '' && current !== '') return;
    setter(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({
      id: editingParty?.id,
      type,
      name: titleCase(name.trim()),
      phone: phone.trim(),
      city: titleCase(city.trim()),
      address: titleCase(address.trim()),
      openingBalance
    });
  };

  return (
    <ModalShell
      title={
        editingParty
          ? `Edit ${isCustomer ? 'Customer' : 'Supplier'}`
          : `Add New ${isCustomer ? 'Customer' : 'Supplier'}`
      }
      subtitle="City and market address are used for city-wise filtering and printing"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3" autoComplete="off">
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Party / Shop Name *
          </label>
          <input
            ref={nameRef}
            required
            type="text"
            autoComplete="off"
            name="party-name-nofill"
            value={name}
            onChange={safeChange(name, setName)}
            placeholder={isCustomer ? 'e.g., Al-Rehman Cloth House' : 'e.g., Sitara Textile Mills'}
            className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Phone / WhatsApp Number
            </label>
            <input
              type="text"
              autoComplete="off"
              name="party-phone-nofill"
              value={phone}
              onChange={safeChange(phone, setPhone)}
              placeholder="0300-1234567"
              className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">City *</label>
            <input
              required
              list="pk-cities-list"
              type="text"
              autoComplete="off"
              name="party-city-nofill"
              value={city}
              onChange={safeChange(city, setCity)}
              placeholder="e.g., Lahore, Faisalabad, Mingora"
              className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
            Market / Street Address
          </label>
          <input
            type="text"
            autoComplete="off"
            name="party-address-nofill"
            value={address}
            onChange={safeChange(address, setAddress)}
            placeholder="e.g., Shop #14, Azam Cloth Market"
            className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
          />
        </div>

        {!editingParty && (
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Opening Balance (PKR — Optional)
            </label>
            <input
              type="number"
              value={openingBalance}
              onChange={(e) => setOpeningBalance(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 text-xs border border-[#E2E8F0] rounded-lg"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] rounded-lg"
          >
            {editingParty ? 'Save Changes' : 'Save Party'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

// ============================================================================
export default PartyFormModal;
