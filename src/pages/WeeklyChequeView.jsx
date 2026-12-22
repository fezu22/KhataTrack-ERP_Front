import React, { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Edit2, Plus, Trash2 } from 'lucide-react';
import { formatPKR } from '../utils/index.js';
import { confirmDelete } from '../utils/alerts.js';
import ModalShell from '../components/ModalShell.jsx';

const toDateKey = (date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
const formatDate = (dateKey) => !dateKey || dateKey === 'No date' ? 'Date not set' : new Date(`${dateKey}T12:00:00`).toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

// Falls back to the series name's trailing number when no first cheque number
// is given, so "1124" in either field yields 1124, 1125, 1126...
const getChequeNumber = (startNumber, seriesName, index) => {
  const source = String(startNumber || '').trim() || String(seriesName || '').trim();
  const match = source.match(/^(.*?)(\d+)$/);
  if (!match) return `${source} ${index + 1}`;
  return `${match[1]}${String(Number(match[2]) + index).padStart(match[2].length, '0')}`;
};

function WeeklyChequeView({ cheques, suppliers, customers, onAddCheques, onDeleteCheque, onUpdateChequeStatus, onUpdateCheque }) {
  const [section, setSection] = useState('overview');
  const [formOpen, setFormOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [editingChequeId, setEditingChequeId] = useState(null);
  const [partyType, setPartyType] = useState('supplier');
  const [partyId, setPartyId] = useState('');
  const [seriesName, setSeriesName] = useState('');
  const [chequeCount, setChequeCount] = useState('1');
  const [amount, setAmount] = useState('');
  const [startingChequeNo, setStartingChequeNo] = useState('');
  const [bank, setBank] = useState('');
  const [status, setStatus] = useState('Issued');
  const [selectedDates, setSelectedDates] = useState([]);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const availableParties = partyType === 'supplier' ? suppliers : customers;
  const visibleCheques = cheques
    .filter((cheque) => section === 'overview' || cheque.partyType === (section === 'suppliers' ? 'supplier' : 'customer'))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const dateGroups = visibleCheques.reduce((groups, cheque) => {
    const key = cheque.date || 'No date';
    groups[key] = [...(groups[key] || []), cheque];
    return groups;
  }, {});
  const totalAmount = visibleCheques.reduce((sum, cheque) => sum + (Number(cheque.amount) || 0), 0);
  const givenCount = visibleCheques.filter((cheque) => cheque.partyType === 'supplier').length;
  const receivedCount = visibleCheques.filter((cheque) => cheque.partyType === 'customer').length;

  const submitChequeSeries = (event) => {
    event.preventDefault();
    const count = Number(chequeCount);
    const chequeAmount = Number(amount);
    if (!seriesName.trim() || !count || count > 200 || !chequeAmount || chequeAmount <= 0 || !selectedDates.length) return;
    const party = availableParties.find((item) => item.id === partyId);
    const dates = [...selectedDates].sort();
    const partyName = party?.name || (partyType === 'supplier' ? 'Supplier' : 'Customer');
    const entries = Array.from({ length: count }, (_, index) => ({
      partyType,
      partyId: party?.id || '',
      partyName,
      seriesName: seriesName.trim(),
      amount: chequeAmount,
      chequeNo: editingChequeId ? startingChequeNo.trim() : getChequeNumber(startingChequeNo, seriesName, index),
      bank: bank.trim(),
      date: dates[Math.floor((index * dates.length) / count)],
      status
    }));
    if (editingChequeId) onUpdateCheque(editingChequeId, entries[0]);
    else onAddCheques(entries);
    setEditingChequeId(null);
    setSeriesName('');
    setChequeCount('1');
    setAmount('');
    setStartingChequeNo('');
    setBank('');
    setStatus('Issued');
    setSelectedDates([]);
    setPartyId('');
    setCalendarOpen(false);
    setFormOpen(false);
  };

  const toggleDate = (dateKey) => {
    setSelectedDates((current) => current.includes(dateKey)
      ? current.filter((item) => item !== dateKey)
      : [...current, dateKey].sort());
  };

  const openForm = () => {
    setEditingChequeId(null);
    setPartyType('supplier');
    setPartyId('');
    setSeriesName('');
    setChequeCount('1');
    setAmount('');
    setStartingChequeNo('');
    setBank('');
    setStatus('Issued');
    setSelectedDates([]);
    setFormOpen(true);
    setCalendarOpen(false);
  };
  const openEditForm = (cheque) => {
    setEditingChequeId(cheque.id);
    setPartyType(cheque.partyType || 'supplier');
    setPartyId(cheque.partyId || '');
    setSeriesName(cheque.seriesName || '');
    setChequeCount('1');
    setAmount(String(cheque.amount || ''));
    setStartingChequeNo(cheque.chequeNo || '');
    setBank(cheque.bank || '');
    setStatus(cheque.status || 'Issued');
    setSelectedDates(cheque.date ? [cheque.date] : []);
    setCalendarOpen(false);
    setFormOpen(true);
  };
  const closeForm = () => {
    setFormOpen(false);
    setCalendarOpen(false);
    setEditingChequeId(null);
  };
  const tabClass = (id) => `rounded-lg px-3 py-2 text-xs font-semibold ${section === id ? 'bg-teal-50 text-[#0F766E]' : 'text-slate-500 hover:bg-slate-50'}`;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]"><CalendarDays className="h-5 w-5" /></span>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Cheque Khata</h2>
            <p className="mt-0.5 text-xs text-slate-500">Saare cheques tareekh ke hisaab se.</p>
          </div>
        </div>
        <button type="button" onClick={openForm} className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800">
          <Plus className="h-4 w-4" /> Add cheques
        </button>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-medium text-slate-500">Total cheques</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{visibleCheques.length}</p>
          <p className="mt-1 text-[11px] text-slate-400">{formatPKR(totalAmount)} overall</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500"><ArrowUpRight className="h-4 w-4 text-amber-600" /> Given to suppliers</div>
          <p className="mt-1 text-xl font-bold text-slate-900">{givenCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500"><ArrowDownRight className="h-4 w-4 text-emerald-600" /> Received from customers</div>
          <p className="mt-1 text-xl font-bold text-slate-900">{receivedCount}</p>
        </div>
      </div>

      <div className="flex w-fit gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        <button type="button" className={tabClass('overview')} onClick={() => setSection('overview')}>All <span className="ml-1 text-[10px] opacity-70">{cheques.length}</span></button>
        <button type="button" className={tabClass('suppliers')} onClick={() => setSection('suppliers')}>Suppliers <span className="ml-1 text-[10px] opacity-70">{cheques.filter((item) => item.partyType === 'supplier').length}</span></button>
        <button type="button" className={tabClass('customers')} onClick={() => setSection('customers')}>Customers <span className="ml-1 text-[10px] opacity-70">{cheques.filter((item) => item.partyType === 'customer').length}</span></button>
      </div>

      <section className="space-y-3">
        {visibleCheques.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">No cheques yet</p>
            <p className="mt-1 text-xs text-slate-400">Add a cheque series to start your khata.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {Object.entries(dateGroups).map(([dateKey, dateCheques]) => (
              <div key={dateKey} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-[#0F766E]" />
                    <span className="text-xs font-bold text-slate-800">{formatDate(dateKey)}</span>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-500">{dateCheques.length} {dateCheques.length === 1 ? 'cheque' : 'cheques'}</span>
                </div>
                {dateCheques.map((cheque) => (
                  <div key={cheque.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 last:border-b-0 hover:bg-slate-50/60">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${cheque.partyType === 'supplier' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{(cheque.partyName || '?').slice(0, 1).toUpperCase()}</span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800">{cheque.partyName}</p>
                        <p className="mt-0.5 truncate text-[10px] text-slate-500">{cheque.seriesName || 'Cheque'}{cheque.chequeNo ? ` · #${cheque.chequeNo}` : ''}{cheque.bank ? ` · ${cheque.bank}` : ''}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="min-w-24 text-right text-xs font-bold text-slate-900">{formatPKR(cheque.amount)}</span>
                      <select value={cheque.status || 'Issued'} onChange={(event) => onUpdateChequeStatus(cheque.id, event.target.value)} aria-label={`Status for ${cheque.partyName}`} className={`rounded-full border-0 px-2.5 py-1.5 text-[10px] font-semibold ${cheque.status === 'Cleared' || cheque.status === 'Received' ? 'bg-emerald-50 text-emerald-700' : cheque.status === 'Bounced' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                        <option>Issued</option><option>Received</option><option>Cleared</option><option>Bounced</option>
                      </select>
                      <button type="button" onClick={() => openEditForm(cheque)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-[10px] font-semibold text-slate-600 hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800"><Edit2 className="h-3 w-3" /> Edit</button>
                      <button type="button" onClick={async () => { if (await confirmDelete(`Cheque ${cheque.chequeNo || ''} (${cheque.partyName})`)) onDeleteCheque(cheque.id); }} aria-label={`Delete cheque for ${cheque.partyName}`} className="inline-flex items-center gap-1 rounded-lg border border-red-100 px-2 py-1.5 text-[10px] font-semibold text-red-600 hover:bg-red-50"><Trash2 className="h-3 w-3" /> Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      {formOpen && (
        <ModalShell title={editingChequeId ? 'Edit cheque' : 'Add cheque series'} subtitle={editingChequeId ? 'Cheque ki details update karein.' : 'Basic details fill karein; optional cheezen neeche hain.'} maxWidth="max-w-2xl" onClose={closeForm}>
          <form onSubmit={submitChequeSeries} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-[11px] font-medium text-slate-600">For
                <select value={partyType} onChange={(event) => { setPartyType(event.target.value); setPartyId(''); }} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs">
                  <option value="supplier">Supplier (given)</option><option value="customer">Customer (received)</option>
                </select>
              </label>
              <label className="text-[11px] font-medium text-slate-600">Supplier / customer
                <select required value={partyId} onChange={(event) => setPartyId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs">
                  <option value="" disabled>Select party</option>{availableParties.map((party) => <option key={party.id} value={party.id}>{party.name}</option>)}
                </select>
              </label>
              <label className="text-[11px] font-medium text-slate-600">Series name *
                <input required value={seriesName} onChange={(event) => setSeriesName(event.target.value)} placeholder="e.g. Series 10" className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
              </label>
              <label className="text-[11px] font-medium text-slate-600">Number of cheques *
                <input required min="1" max="200" type="number" value={chequeCount} disabled={Boolean(editingChequeId)} onChange={(event) => setChequeCount(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs disabled:bg-slate-50" />
              </label>
              <label className="text-[11px] font-medium text-slate-600">First cheque number
                <input value={startingChequeNo} onChange={(event) => setStartingChequeNo(event.target.value)} placeholder="e.g. 1124" className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
              </label>
              <label className="text-[11px] font-medium text-slate-600">Amount per cheque (PKR) *
                <input required min="1" type="number" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="e.g. 25000" className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
              </label>
            </div>

            <div className="rounded-lg border border-slate-200 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-700">Cheque dates: {selectedDates.length} selected</p>
                  <p className="mt-0.5 text-[10px] text-slate-500">Cheques selected dates par barabar taqseem honge.</p>
                </div>
                <button type="button" onClick={() => setCalendarOpen((open) => !open)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                  {calendarOpen ? 'Hide calendar' : 'Choose dates'}
                </button>
              </div>
              {selectedDates.length > 0 && <p className="mt-2 text-[10px] text-slate-600">{selectedDates.slice(0, 4).map(formatDate).join(', ')}{selectedDates.length > 4 ? ` +${selectedDates.length - 4} more` : ''}</p>}
              {calendarOpen && (
                <div className="mx-auto mt-3 max-w-sm border-t border-slate-100 pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <button type="button" onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Previous month"><ChevronLeft className="h-4 w-4" /></button>
                    <p className="text-xs font-semibold text-slate-800">{calendarMonth.toLocaleDateString('en-PK', { month: 'long', year: 'numeric' })}</p>
                    <button type="button" onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Next month"><ChevronRight className="h-4 w-4" /></button>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => <span key={day} className="py-1 text-[10px] font-semibold text-slate-400">{day}</span>)}
                    {Array.from({ length: calendarMonth.getDay() }, (_, index) => <span key={`blank-${index}`} />)}
                    {Array.from({ length: new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate() }, (_, index) => {
                      const day = index + 1;
                      const dayKey = toDateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day));
                      const selected = selectedDates.includes(dayKey);
                      return <button key={dayKey} type="button" onClick={() => toggleDate(dayKey)} aria-pressed={selected} className={`h-8 rounded-md text-xs ${selected ? 'bg-[#0F766E] font-bold text-white' : 'text-slate-700 hover:bg-teal-50'}`}>{day}</button>;
                    })}
                  </div>
                </div>
              )}
            </div>

            <details className="rounded-lg border border-slate-200 px-3 py-2">
              <summary className="cursor-pointer text-[11px] font-semibold text-slate-600">Optional details</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-[11px] font-medium text-slate-600">Bank
                  <input value={bank} onChange={(event) => setBank(event.target.value)} placeholder="Bank name" className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
                </label>
                <label className="text-[11px] font-medium text-slate-600">Status
                  <select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs">
                    <option>Issued</option><option>Received</option><option>Cleared</option><option>Bounced</option>
                  </select>
                </label>
              </div>
            </details>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={closeForm} className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200">Cancel</button>
              <button type="submit" disabled={!selectedDates.length || !partyId || !seriesName.trim() || !Number(amount)} className="rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">{editingChequeId ? 'Save changes' : 'Save cheques'}</button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
}

export default WeeklyChequeView;
