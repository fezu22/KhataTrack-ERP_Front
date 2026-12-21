import React, { useState, useEffect, useMemo } from 'react';
import { LayoutDashboard, Users, Truck, ClipboardList, Settings, Search, CheckCircle2, Wifi, CalendarDays, LogOut, HandCoins } from 'lucide-react';
import { useAuth } from './auth/AuthContext.jsx';
import { useCloudSync, pullCloudWorkspace } from './hooks/useCloudSync.js';
import { toast as alertToast, confirmLogout } from './utils/alerts.js';
import { STORAGE_KEY, PAKISTAN_CITIES, TEXTILE_CATEGORIES, TEXTILE_UNITS, RETURN_REASONS, formatPKR, getTodayDate, getOffsetDate, uid, createDefaultData } from './utils/index.js';
import WeeklyChequeView from './pages/WeeklyChequeView.jsx';
import DashboardView from './pages/DashboardView.jsx';
import KhataView from './pages/KhataView.jsx';
import OrdersView from './pages/OrdersView.jsx';
import SettingsView from './pages/SettingsView.jsx';
import ModalShell from './components/ModalShell.jsx';
import PartyFormModal from './components/modals/PartyFormModal.jsx';
import KhataEntryModal from './components/modals/KhataEntryModal.jsx';
import CityPrintModal from './components/modals/CityPrintModal.jsx';
import FullStatementModal from './components/modals/FullStatementModal.jsx';
import StatementPdfModal from './components/modals/StatementPdfModal.jsx';
import CreateOrderModal from './components/modals/CreateOrderModal.jsx';
import ReceiveOrderModal from './components/modals/ReceiveOrderModal.jsx';
import ReturnStockModal from './components/modals/ReturnStockModal.jsx';
import ChequeSeriesReviewModal from './components/modals/ChequeSeriesReviewModal.jsx';
import OrderReviewModal from './components/modals/OrderReviewModal.jsx';
import ReceiveAllCityModal from './components/modals/ReceiveAllCityModal.jsx';

export default function App() {
  // Initial state from localStorage cache only — server is the real source
  // of truth and will overwrite this once /api/sync returns. Demo seeding was
  // removed: production clients start with an empty workspace, always.
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const def = createDefaultData();
        return {
          ...def,
          ...parsed,
          whatsappSettings: { ...def.whatsappSettings, ...(parsed.whatsappSettings || {}) }
        };
      }
    } catch (e) {
      console.error('Failed to load local state:', e);
    }
    return createDefaultData();
  });

  const { user, logout } = useAuth();
  const [cloudStatus, setCloudStatus] = useState('syncing');

  // Auto-capitalize the first letter of every word in text inputs / textareas
  // app-wide, so party names, cities, addresses, notes, etc. are stored in
  // Title Case regardless of how the user types them. Email, password, number,
  // tel, date and search fields are left alone; opt out on any field with
  // data-no-capitalize="true".
  useEffect(() => {
    const titleCase = (s) =>
      s.replace(/(^|[\s\-/_.,;:'"(\[])([a-z])/g, (_, pre, ch) => pre + ch.toUpperCase());
    const handler = (e) => {
      const el = e.target;
      if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;
      if (el.tagName === 'INPUT') {
        const t = (el.type || 'text').toLowerCase();
        if (!['text', ''].includes(t)) return;
      }
      if (el.dataset && el.dataset.noCapitalize === 'true') return;
      const { value, selectionStart, selectionEnd } = el;
      if (!value) return;
      const next = titleCase(value);
      if (next === value) return;
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, next);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      try { el.setSelectionRange(selectionStart, selectionEnd); } catch { /* ignore */ }
    };
    document.addEventListener('input', handler, true);
    return () => document.removeEventListener('input', handler, true);
  }, []);

  // On mount (after login), the server is the single source of truth.
  // If the server has data, replace local state with it. If it has nothing
  // (fresh account), start from an empty workspace — never show stale
  // localStorage demo data from an earlier build.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const remote = await pullCloudWorkspace();
      if (cancelled) return;
      const def = createDefaultData();
      if (remote && typeof remote === 'object') {
        // Overlay demo data when remote arrays are empty (fresh workspace).
        const pick = (k) => (Array.isArray(remote[k]) && remote[k].length > 0) ? remote[k] : def[k];
        setData({
          ...def,
          ...remote,
          parties:        pick('parties'),
          ledgerEntries:  pick('ledgerEntries'),
          products:       pick('products'),
          orders:         pick('orders'),
          stockMovements: pick('stockMovements'),
          activities:     pick('activities'),
          weeklyCheques:  pick('weeklyCheques'),
          whatsappSettings: { ...def.whatsappSettings, ...(remote.whatsappSettings || {}) }
        });
      } else {
        setData(def);
      }
      setCloudStatus('synced');

      // One-time migration: refresh series-ledger notes so old entries pick
      // up the new per-cheque breakdown that prints into the statement.
      setData((prev) => {
        const seriesIds = Array.from(new Set((prev.weeklyCheques || []).map((c) => c.seriesId).filter(Boolean)));
        if (seriesIds.length === 0) return prev;
        const nextLedger = prev.ledgerEntries.map((e) => {
          if (!e.sourceChequeSeriesId) return e;
          const cheques = prev.weeklyCheques.filter((c) => c.seriesId === e.sourceChequeSeriesId && c.status !== 'Bounced');
          if (cheques.length === 0) return e;
          const sorted = [...cheques].sort((a, b) => String(a.chequeNo || '').localeCompare(String(b.chequeNo || '')));
          const breakdown = sorted.map((c) => {
            const bank = c.bank ? ` ${c.bank}` : '';
            const amt  = `Rs. ${Number(c.amount || 0).toLocaleString()}`;
            const due  = c.dueDate ? ` · Due ${c.dueDate}` : '';
            const st   = c.status && c.status !== 'Issued' ? ` · ${c.status}` : '';
            return `• ${c.chequeNo || '—'}${bank} — ${amt}${due}${st}`;
          }).join('\n');
          const header = (e.note || '').split('\n')[0] || e.note || '';
          return { ...e, note: `${header}\n${breakdown}` };
        });
        return { ...prev, ledgerEntries: nextLedger };
      });

      // Data repair: earlier OrderReviewModal "Save" was zeroing items[0]
      // receivedQty/damagedQty while receivingLogs kept growing. Rebuild
      // received/damaged for SINGLE-item orders from their receivingLogs so
      // the dashboard counters catch up to reality.
      setData((prev) => {
        const nextOrders = (prev.orders || []).map((o) => {
          const logs = o.receivingLogs || [];
          if (!logs.length || !o.items || o.items.length !== 1) return o;
          const sumQty = logs.reduce((s, l) => s + (Number(l.qty)     || 0), 0);
          const sumDmg = logs.reduce((s, l) => s + (Number(l.damaged) || 0), 0);
          const curQty = Number(o.items[0].receivedQty) || 0;
          const curDmg = Number(o.items[0].damagedQty)  || 0;
          if (sumQty === curQty && sumDmg === curDmg) return o;
          const fixedItem = { ...o.items[0], receivedQty: sumQty, damagedQty: sumDmg };
          const allDone   = sumQty + sumDmg >= (Number(fixedItem.orderedQty) || 0);
          const anyDone   = sumQty + sumDmg > 0;
          const nextStatus = allDone ? 'Completed' : (anyDone ? 'Partially Received' : o.status);
          return { ...o, items: [fixedItem], status: nextStatus };
        });
        return { ...prev, orders: nextOrders };
      });
    })();
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useCloudSync(data, {
    enabled: true,
    onError: () => setCloudStatus('offline')
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save local state:', e);
    }
  }, [data]);

  // Convenience: clicking into any text / number / textarea input CLEARS its
  // existing value automatically — owner doesn't have to delete the default
  // or old value by hand. Uses the native React setter + input event so
  // controlled components actually update state. Dates / checkboxes /
  // selects are left alone.
  useEffect(() => {
    const clearableTypes = ['text', 'number', 'email', 'tel', 'search', 'url', 'password'];
    const inputProto    = window.HTMLInputElement?.prototype;
    const textareaProto = window.HTMLTextAreaElement?.prototype;
    const inputSetter    = inputProto    && Object.getOwnPropertyDescriptor(inputProto, 'value')?.set;
    const textareaSetter = textareaProto && Object.getOwnPropertyDescriptor(textareaProto, 'value')?.set;

    const handler = (e) => {
      const el = e.target;
      if (!el || el.readOnly || el.disabled) return;
      if (el.dataset?.keep === '1') return; // escape hatch: data-keep="1" to opt out
      if (el.tagName === 'INPUT' && clearableTypes.includes(el.type) && inputSetter) {
        if (el.value === '') return;
        inputSetter.call(el, '');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (el.tagName === 'TEXTAREA' && textareaSetter) {
        if (el.value === '') return;
        textareaSetter.call(el, '');
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };
    document.addEventListener('focusin', handler);
    return () => document.removeEventListener('focusin', handler);
  }, []);

  const {
    parties,
    ledgerEntries,
    products,
    orders,
    stockMovements,
    activities,
    whatsappSettings
  } = data;

  // Navigation & Global Search
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Auto-collapse sidebar when leaving Dashboard (more room on data-heavy pages);
  // expand again on Dashboard. User can still toggle manually anytime.
  useEffect(() => {
    setSidebarCollapsed(activeTab !== 'dashboard');
  }, [activeTab]);
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(() => data.parties.find((p) => p.type === 'customer')?.id || null);
  const [selectedSupplierId, setSelectedSupplierId] = useState(() => data.parties.find((p) => p.type === 'supplier')?.id || null);

  // Toast & Modals
  const [toast, setToast] = useState(null);
  const [partyFormModal, setPartyFormModal] = useState({ open: false, type: 'customer', editingParty: null });
  const [cityPrintModal, setCityPrintModal] = useState({ open: false, type: 'customer', initialCity: 'All Cities' });
  const [khataEntryModal, setKhataEntryModal] = useState({ open: false, party: null, type: 'plus', entry: null });
  const [fullStatementModal, setFullStatementModal] = useState({ open: false, party: null });
  const [statementPdfModal, setStatementPdfModal] = useState({ open: false, party: null });
  const [createOrderModal, setCreateOrderModal] = useState({ open: false, presetProductId: null });
  const [receiveOrderModal, setReceiveOrderModal] = useState({ open: false, order: null });
  const [returnStockModal, setReturnStockModal] = useState({ open: false, presetSupplierId: null, presetProductId: null });
  const [chequeSeriesModal, setChequeSeriesModal] = useState({ open: false, seriesId: null });
  const [orderReviewModal, setOrderReviewModal]   = useState({ open: false, orderId: null });
  const [receiveAllModal, setReceiveAllModal] = useState({ open: false });
  const [confirmDialog, setConfirmDialog] = useState({ open: false, title: '', message: '', onConfirm: null });

  // Keep the old setToast for back-compat; everything new goes through SweetAlert.
  const showToast = (message, tone = 'success') => {
    if (tone === 'error')      alertToast.error(message);
    else if (tone === 'warn')  alertToast.warn(message);
    else                       alertToast.success(message);
  };

  const handleLogout = async () => {
    if (await confirmLogout()) {
      logout();
      alertToast.info('Logged out');
    }
  };

  // Derived Slices
  const customers = useMemo(() => parties.filter((p) => p.type === 'customer'), [parties]);
  const suppliers = useMemo(() => parties.filter((p) => p.type === 'supplier'), [parties]);
  const totalReceivable = useMemo(
    () => customers.reduce((sum, c) => sum + Math.max(0, Number(c.balance) || 0), 0),
    [customers]
  );
  const totalPayable = useMemo(
    () => suppliers.reduce((sum, s) => sum + Math.max(0, Number(s.balance) || 0), 0),
    [suppliers]
  );
  const pendingOrders = useMemo(() => orders.filter((o) => o.status !== 'Completed'), [orders]);
  const lowStockProducts = useMemo(
    () => products.filter((p) => Number(p.stock) <= Number(p.minStock || 0)),
    [products]
  );

  // ============================================================================
  // BUSINESS LOGIC HANDLERS
  // ============================================================================
  const handleSaveParty = (form) => {
    if (form.id) {
      setData((prev) => ({
        ...prev,
        parties: prev.parties.map((p) =>
          p.id === form.id
            ? {
                ...p,
                name: form.name.trim(),
                phone: form.phone.trim(),
                city: form.city.trim() || 'Unspecified',
                address: form.address.trim()
              }
            : p
        )
      }));
      showToast(`${form.name} updated`);
    } else {
      const opening = Number(form.openingBalance) || 0;
      const newParty = {
        id: uid(form.type === 'customer' ? 'cust' : 'supp'),
        type: form.type,
        name: form.name.trim(),
        phone: form.phone.trim(),
        city: form.city.trim() || 'Unspecified',
        address: form.address.trim(),
        balance: opening,
        reminderEnabled: false,
        reminderConsent: false
      };

      const newEntries = [];
      if (opening !== 0) {
        newEntries.push({
          id: uid('le'),
          partyId: newParty.id,
          type: opening > 0 ? 'plus' : 'minus',
          amount: Math.abs(opening),
          category: 'Opening Balance',
          parchiNo: 'OPEN',
          dueDate: '',
          note: 'Initial opening balance',
          date: getTodayDate(),
          createdAt: new Date().toISOString()
        });
      }

      setData((prev) => ({
        ...prev,
        parties: [newParty, ...prev.parties],
        ledgerEntries: [...newEntries, ...prev.ledgerEntries],
        activities: [
          {
            id: uid('act'),
            type: 'khata',
            title: `Added ${form.type === 'customer' ? 'Customer' : 'Supplier'}: ${newParty.name} (${newParty.city})`,
            amount: opening,
            date: getTodayDate()
          },
          ...prev.activities
        ].slice(0, 40)
      }));
      if (form.type === 'customer') setSelectedCustomerId(newParty.id);
      else setSelectedSupplierId(newParty.id);
      showToast(`${newParty.name} added to ${newParty.city}`);
    }
    setPartyFormModal({ open: false, type: 'customer', editingParty: null });
  };

  const handleAddKhataEntry = ({ entryId, partyId, type, amount, date, parchiNo, dueDate, note, category }) => {
    const numAmount = Number(amount) || 0;
    if (numAmount <= 0) return;
    const party = parties.find((p) => p.id === partyId);
    if (!party) return;

    const isEdit = !!entryId;
    const newDelta = type === 'plus' ? numAmount : -numAmount;

    if (isEdit) {
      // Reverse old delta, apply new delta, then patch the entry in place.
      setData((prev) => {
        const old = prev.ledgerEntries.find((e) => e.id === entryId);
        if (!old) return prev;
        const oldDelta = (old.type === 'plus' ? 1 : -1) * (Number(old.amount) || 0);
        const balanceShift = newDelta - oldDelta;
        return {
          ...prev,
          parties: balanceShift !== 0
            ? prev.parties.map((p) => p.id === partyId
                ? { ...p, balance: (Number(p.balance) || 0) + balanceShift }
                : p)
            : prev.parties,
          ledgerEntries: prev.ledgerEntries.map((e) => e.id === entryId
            ? { ...e,
                type,
                amount: numAmount,
                parchiNo: (parchiNo || '').trim(),
                dueDate: dueDate || '',
                note: (note || '').trim() || e.note,
                date: date || e.date }
            : e)
        };
      });
      setKhataEntryModal({ open: false, party: null, type: 'plus', entry: null });
      showToast(`Entry updated for ${party.name}`);
      return;
    }

    const entry = {
      id: uid('le'),
      partyId,
      type,
      amount: numAmount,
      category:
        category ||
        (party.type === 'customer'
          ? type === 'plus'
            ? 'Udhar / Bill'
            : 'Payment Received'
          : type === 'plus'
          ? 'Purchase Bill'
          : 'Payment Paid'),
      parchiNo: (parchiNo || '').trim(),
      dueDate: dueDate || '',
      note: (note || '').trim() || (type === 'plus' ? 'Bill added' : 'Payment recorded'),
      date: date || getTodayDate(),
      createdAt: new Date().toISOString()
    };

    setData((prev) => ({
      ...prev,
      parties: prev.parties.map((p) =>
        p.id === partyId ? { ...p, balance: (Number(p.balance) || 0) + newDelta } : p
      ),
      ledgerEntries: [...prev.ledgerEntries, entry],
      activities: [
        {
          id: uid('act'),
          type: 'khata',
          title: `${type === 'plus' ? '+' : '-'} ${formatPKR(numAmount)} (${party.name})`,
          amount: newDelta,
          date: entry.date
        },
        ...prev.activities
      ].slice(0, 40)
    }));

    setKhataEntryModal({ open: false, party: null, type: 'plus', entry: null });
    showToast(`Khata updated for ${party.name}`);
  };

  const handleDeleteLedgerEntry = (entryId) => {
    setData((prev) => {
      const old = prev.ledgerEntries.find((e) => e.id === entryId);
      if (!old) return prev;
      // Block deletion of system-linked ledger rows — their source (order or
      // cheque series) owns the balance. The user should remove the order /
      // series itself to reverse these.
      if (old.sourceOrderId || old.sourceChequeSeriesId) {
        showToast('Yeh entry Order ya Cheque Series se linked hai — wahan se delete karein', 'error');
        return prev;
      }
      const delta = -((old.type === 'plus' ? 1 : -1) * (Number(old.amount) || 0));
      return {
        ...prev,
        ledgerEntries: prev.ledgerEntries.filter((e) => e.id !== entryId),
        parties: prev.parties.map((p) => p.id === old.partyId
          ? { ...p, balance: (Number(p.balance) || 0) + delta }
          : p)
      };
    });
    showToast('Entry deleted — balance updated');
  };

  const handleTogglePlanReminder = async (party, nextConsent, nextEnabled) => {
    setData((prev) => ({
      ...prev,
      parties: prev.parties.map((p) =>
        p.id === party.id
          ? { ...p, reminderConsent: nextConsent, reminderEnabled: nextConsent ? nextEnabled : false }
          : p
      )
    }));
    if (whatsappSettings.apiBaseUrl) {
      try {
        await fetch(`${whatsappSettings.apiBaseUrl.replace(/\/$/, '')}/api/installments/${party.id}/reminders`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ consent: nextConsent, enabled: nextConsent ? nextEnabled : false })
        });
      } catch (err) {
        console.error('Reminder PATCH sync warning:', err);
      }
    }
    showToast(
      nextConsent && nextEnabled
        ? `Daily 8 AM PKT Cloud reminder enabled for ${party.name}`
        : `Reminder paused for ${party.name}`
    );
  };

  // Multi-item order: `items` is an array; each entry carries mode +
  // productId or a free-typed newProduct. One PO, one ledger entry totaling
  // every line, one activity row.
  const handleCreateOrder = ({ supplierId, items: rawItems, expectedDate, biltyNo, status }) => {
    if (!supplierId || !Array.isArray(rawItems) || rawItems.length === 0) return;

    const orderNum = `PO-${101 + orders.length}`;
    const items = rawItems
      .map((r) => {
        const qty   = Number(r.orderedQty) || 0;
        const price = Number(r.unitPrice)  || 0;
        if (qty <= 0) return null;
        const existingProd = r.mode === 'existing' ? products.find((p) => p.id === r.productId) : null;
        return existingProd ? {
          id: uid('oi'),
          productId: existingProd.id,
          productName: existingProd.name,
          articleNo: existingProd.articleNo || '',
          shade: existingProd.shade || '',
          lotNo: existingProd.lotNo || '',
          category: existingProd.category || 'Textile',
          unit: existingProd.unit || 'Thaan',
          unitPrice: price || existingProd.purchasePrice || 0,
          orderedQty: qty,
          receivedQty: 0,
          damagedQty: 0
        } : {
          id: uid('oi'),
          productId: null,
          productName: (r.newProduct.name || '').trim(),
          articleNo:   (r.newProduct.articleNo || '').trim(),
          shade:       (r.newProduct.shade || '').trim(),
          lotNo:       (r.newProduct.lotNo || '').trim(),
          category:    (r.newProduct.category || '').trim() || 'Textile',
          unit:        (r.newProduct.unit || '').trim() || 'Thaan',
          unitPrice:   price,
          orderedQty:  qty,
          receivedQty: 0,
          damagedQty:  0
        };
      })
      .filter(Boolean);
    if (items.length === 0) return;

    const newOrder = {
      id: uid('ord'),
      orderNumber: orderNum,
      supplierId,
      orderDate: getTodayDate(),
      expectedDate: expectedDate || getOffsetDate(5),
      biltyNo: (biltyNo || '').trim() || 'Pending Dispatch',
      status: status || 'Ordered',
      items,
      receivingLogs: []
    };

    const supplier   = suppliers.find((s) => s.id === supplierId);
    const orderValue = items.reduce((s, it) => s + it.orderedQty * it.unitPrice, 0);
    const summary    = items.length === 1
      ? `${items[0].orderedQty} ${items[0].unit} ${items[0].productName}${items[0].articleNo ? ` (${items[0].articleNo})` : ''}`
      : `${items.length} items — ` + items.slice(0, 3).map((it) => `${it.orderedQty} ${it.unit} ${it.productName}`).join(', ') + (items.length > 3 ? `, +${items.length - 3} more` : '');

    const orderLedger = supplier && orderValue > 0 ? {
      id: uid('le'),
      partyId: supplier.id,
      type: 'plus',
      amount: orderValue,
      category: 'Purchase Order',
      parchiNo: orderNum,
      dueDate: expectedDate || getOffsetDate(5),
      note: summary,
      date: getTodayDate(),
      createdAt: new Date().toISOString(),
      sourceOrderId: newOrder.id
    } : null;

    setData((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
      parties: orderLedger
        ? prev.parties.map((p) => p.id === supplier.id ? { ...p, balance: (Number(p.balance) || 0) + orderValue } : p)
        : prev.parties,
      ledgerEntries: orderLedger ? [...prev.ledgerEntries, orderLedger] : prev.ledgerEntries,
      activities: [
        {
          id: uid('act'),
          type: 'order',
          title: `Created ${orderNum}: ${summary} (${supplier?.name || 'Supplier'})`,
          amount: orderValue,
          date: getTodayDate()
        },
        ...prev.activities
      ].slice(0, 40)
    }));

    setCreateOrderModal({ open: false, presetProductId: null });
    showToast(`Order ${orderNum} created — ${items.length} item${items.length > 1 ? 's' : ''}`);
  };

  const handleReceiveOrder = ({ orderId, itemId, receivingQty, damagedQty, receiveDate, biltyNo, note }) => {
    const rec = Number(receivingQty) || 0;
    const dmg = Number(damagedQty) || 0;
    if (rec <= 0 && dmg <= 0) return;

    const order = orders.find((o) => o.id === orderId);
    if (!order || !order.items?.length) return;

    // Pick the line being received: explicit itemId, else first.
    const item = (itemId && order.items.find((it) => it.id === itemId)) || order.items[0];
    if (!item) return;
    const supplier = suppliers.find((s) => s.id === order.supplierId);
    const updatedReceived = (Number(item.receivedQty) || 0) + rec;
    const updatedDamaged  = (Number(item.damagedQty)  || 0) + dmg;
    // Multi-item status: Completed only when EVERY line is fully handled.
    const simulatedItems  = order.items.map((it) => it.id === item.id
      ? { ...it, receivedQty: updatedReceived, damagedQty: updatedDamaged }
      : it);
    const allDone = simulatedItems.every((it) =>
      (Number(it.receivedQty) || 0) + (Number(it.damagedQty) || 0) >= (Number(it.orderedQty) || 0));
    const anyDone = simulatedItems.some((it) =>
      (Number(it.receivedQty) || 0) + (Number(it.damagedQty) || 0) > 0);
    const nextStatus = allDone ? 'Completed' : (anyDone ? 'Partially Received' : (order.status || 'Ordered'));
    const receivedValue = rec * (Number(item.unitPrice) || 0);

    setData((prev) => {
      let targetProductId = item.productId;
      let nextProducts = [...prev.products];

      // Auto-create typed product in Inventory if it didn't exist yet
      if (rec > 0) {
        if (targetProductId && nextProducts.some((p) => p.id === targetProductId)) {
          nextProducts = nextProducts.map((p) =>
            p.id === targetProductId ? { ...p, stock: (Number(p.stock) || 0) + rec } : p
          );
        } else {
          targetProductId = uid('prod');
          nextProducts = [
            {
              id: targetProductId,
              name: item.productName,
              articleNo: item.articleNo || '',
              shade: item.shade || '',
              lotNo: item.lotNo || '',
              category: item.category || 'Textile',
              unit: item.unit || 'Thaan',
              stock: rec,
              minStock: 10,
              purchasePrice: Number(item.unitPrice) || 0
            },
            ...nextProducts
          ];
        }
      }

      const nextOrders = prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        return {
          ...o,
          status: nextStatus,
          biltyNo: (biltyNo || '').trim() || o.biltyNo,
          items: o.items.map((it) =>
            it.id === item.id
              ? {
                  ...it,
                  productId: targetProductId,
                  receivedQty: updatedReceived,
                  damagedQty: updatedDamaged
                }
              : it
          ),
          receivingLogs: [
            {
              id: uid('rl'),
              date: receiveDate || getTodayDate(),
              qty: rec,
              damaged: dmg,
              biltyNo: (biltyNo || '').trim() || o.biltyNo,
              note: (note || '').trim() || 'Stock received'
            },
            ...(o.receivingLogs || [])
          ]
        };
      });

      const nextMovements =
        rec > 0
          ? [
              {
                id: uid('sm'),
                productId: targetProductId,
                productName: item.productName,
                type: 'in',
                qty: rec,
                unit: item.unit,
                reason: `${order.orderNumber} Received${biltyNo ? ` (${biltyNo})` : ''}`,
                date: getTodayDate()
              },
              ...prev.stockMovements
            ]
          : prev.stockMovements;

      // Ledger entry is already created at order placement (sourceOrderId).
      // Receiving stock does NOT touch supplier balance again — avoids double
      // counting. Use the "View Order" modal to adjust ordered qty/price if
      // the final invoice differs.
      const nextParties = prev.parties;
      const nextLedger  = prev.ledgerEntries;

      return {
        ...prev,
        products: nextProducts,
        orders: nextOrders,
        stockMovements: nextMovements,
        parties: nextParties,
        ledgerEntries: nextLedger,
        activities: [
          {
            id: uid('act'),
            type: 'order',
            title: `Received ${rec} ${item.unit} on ${order.orderNumber}${dmg > 0 ? ` (${dmg} damaged)` : ''}`,
            amount: receivedValue,
            date: getTodayDate()
          },
          ...prev.activities
        ].slice(0, 40)
      };
    });

    setReceiveOrderModal({ open: false, order: null });
    showToast(`Stock received for ${order.orderNumber}`);
  };

  const handleReturnToSupplier = ({ supplierId, productId, qty, reason, deductionAmount }) => {
    const numQty = Number(qty) || 0;
    const numDeduction = Number(deductionAmount) || 0;
    const supplier = suppliers.find((s) => s.id === supplierId);
    const prod = products.find((p) => p.id === productId);
    if (!supplier || !prod || numQty <= 0) return;

    const cleanReason = (reason || '').trim() || 'Damaged / Defective';

    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === productId ? { ...p, stock: Math.max(0, (Number(p.stock) || 0) - numQty) } : p
      ),
      parties: prev.parties.map((s) =>
        s.id === supplierId ? { ...s, balance: (Number(s.balance) || 0) - numDeduction } : s
      ),
      ledgerEntries: [
        ...prev.ledgerEntries,
        {
          id: uid('le'),
          partyId: supplierId,
          type: 'minus',
          amount: numDeduction,
          category: 'Purchase Return',
          parchiNo: `RET-${String(prev.ledgerEntries.length + 1).padStart(3, '0')}`,
          dueDate: '',
          note: `Maal Wapis: ${numQty} ${prod.unit} ${prod.name} (${cleanReason})`,
          date: getTodayDate(),
          createdAt: new Date().toISOString()
        }
      ],
      stockMovements: [
        {
          id: uid('sm'),
          productId,
          productName: prod.name,
          type: 'supplier_return',
          qty: numQty,
          unit: prod.unit,
          reason: `Returned to ${supplier.name} — ${cleanReason}`,
          date: getTodayDate()
        },
        ...prev.stockMovements
      ],
      activities: [
        {
          id: uid('act'),
          type: 'return',
          title: `Returned ${numQty} ${prod.unit} ${prod.name} to ${supplier.name}`,
          amount: -numDeduction,
          date: getTodayDate()
        },
        ...prev.activities
      ].slice(0, 40)
    }));

    setReturnStockModal({ open: false, presetSupplierId: null, presetProductId: null });
    showToast(`Stock returned & ${formatPKR(numDeduction)} deducted from ${supplier.name}`);
  };

  // ============================================================================
  // Update / delete an order. The linked ledger entry (sourceOrderId) and the
  // supplier balance stay in sync on every edit — no drift between order and
  // khata statement.
  // ============================================================================
  const handleUpdateOrder = (orderId, { biltyNo, expectedDate, status, items: nextItems }) => {
    setData((prev) => {
      const order = prev.orders.find((o) => o.id === orderId);
      if (!order || !Array.isArray(nextItems) || nextItems.length === 0) return prev;

      const oldValue = order.items.reduce((s, it) => s + (Number(it.orderedQty) || 0) * (Number(it.unitPrice) || 0), 0);
      const newValue = nextItems.reduce((s, it) => s + (Number(it.orderedQty) || 0) * (Number(it.unitPrice) || 0), 0);
      const delta    = newValue - oldValue;

      const summary = nextItems.length === 1
        ? `${nextItems[0].orderedQty} ${nextItems[0].unit} ${nextItems[0].productName}${nextItems[0].articleNo ? ` (${nextItems[0].articleNo})` : ''}`
        : `${nextItems.length} items — ` + nextItems.slice(0, 3).map((it) => `${it.orderedQty} ${it.unit} ${it.productName}`).join(', ') + (nextItems.length > 3 ? `, +${nextItems.length - 3} more` : '');

      const nextOrders = prev.orders.map((o) => o.id === orderId
        ? { ...o, biltyNo: biltyNo || o.biltyNo, expectedDate: expectedDate || o.expectedDate, status: status || o.status, items: nextItems }
        : o);

      const nextLedger = prev.ledgerEntries.map((e) => e.sourceOrderId === orderId
        ? { ...e, amount: newValue, dueDate: expectedDate || e.dueDate, note: summary }
        : e);

      const nextParties = delta !== 0
        ? prev.parties.map((p) => p.id === order.supplierId ? { ...p, balance: (Number(p.balance) || 0) + delta } : p)
        : prev.parties;

      return { ...prev, orders: nextOrders, ledgerEntries: nextLedger, parties: nextParties };
    });
    showToast('Order updated — khata synced');
  };

  const handleDeleteOrder = (orderId) => {
    setData((prev) => {
      const order = prev.orders.find((o) => o.id === orderId);
      if (!order) return prev;
      const oldValue = (order.items || []).reduce((s, it) => s + (Number(it.orderedQty) || 0) * (Number(it.unitPrice) || 0), 0);
      return {
        ...prev,
        orders:        prev.orders.filter((o) => o.id !== orderId),
        ledgerEntries: prev.ledgerEntries.filter((e) => e.sourceOrderId !== orderId),
        parties:       prev.parties.map((p) => p.id === order.supplierId
          ? { ...p, balance: (Number(p.balance) || 0) - oldValue }
          : p)
      };
    });
    showToast('Order deleted — khata entry reversed');
  };

  const handleUpdateWhatsappSettings = (patch) => {
    setData((prev) => ({
      ...prev,
      whatsappSettings: { ...prev.whatsappSettings, ...patch }
    }));
  };

  // ============================================================================
  // RECEIVE-ALL (per city) — adds one minus ledger entry per included customer.
  // ============================================================================
  const handleReceiveAllCity = ({ city, date, note, entries }) => {
    if (!entries || entries.length === 0) return;
    const stamp = new Date().toISOString();
    setData((prev) => {
      const byId = new Map(entries.map((e) => [e.partyId, e]));
      const newLedger = entries.map((e) => ({
        id: uid('le'),
        partyId: e.partyId,
        type: 'minus',
        amount: Number(e.amount) || 0,
        category: 'Payment Received',
        parchiNo: `BULK-${city.slice(0, 3).toUpperCase()}-${date.replace(/-/g, '').slice(2)}`,
        dueDate: '',
        note: note || `Bulk receive from ${city}`,
        date: date || getTodayDate(),
        createdAt: stamp,
        bulkCollectionCity: city
      }));
      const totalAmt = entries.reduce((s, e) => s + Number(e.amount || 0), 0);
      return {
        ...prev,
        parties: prev.parties.map((p) => byId.has(p.id)
          ? { ...p, balance: (Number(p.balance) || 0) - (Number(byId.get(p.id).amount) || 0) }
          : p),
        ledgerEntries: [...prev.ledgerEntries, ...newLedger],
        activities: [
          {
            id: uid('act'),
            type: 'khata',
            title: `Bulk receive from ${city} — ${entries.length} customers (${formatPKR(totalAmt)})`,
            amount: -totalAmt,
            date: date || getTodayDate()
          },
          ...prev.activities
        ].slice(0, 40)
      };
    });
    setReceiveAllModal({ open: false });
    const total = entries.reduce((s, e) => s + Number(e.amount || 0), 0);
    showToast(`Received ${formatPKR(total)} from ${entries.length} customers in ${city}`);
  };

  // ============================================================================
  // CHEQUE SERIES HELPERS
  // Bulk cheques get ONE consolidated series ledger entry (not one per cheque).
  // Each cheque carries `seriesId`; the ledger entry stores `sourceChequeSeriesId`.
  // Bounced cheques are excluded from the series total.
  // Legacy per-cheque entries (sourceChequeId on an old cheque) are still handled.
  // ============================================================================
  const buildSeriesLedgerEntry = (seriesCheques, seriesId, existingId) => {
    const active = seriesCheques.filter((c) => c.status !== 'Bounced');
    if (active.length === 0) return null;
    const total = active.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
    if (total <= 0) return null;
    const first = active[0];
    const sortedByNo = [...active].sort((a, b) => String(a.chequeNo || '').localeCompare(String(b.chequeNo || '')));
    const firstNo = sortedByNo[0]?.chequeNo || '';
    const lastNo = sortedByNo[sortedByNo.length - 1]?.chequeNo || '';
    const parchi = firstNo && lastNo && firstNo !== lastNo
      ? `${firstNo} -> ${lastNo}`
      : (firstNo || first.seriesName || 'Cheque Series');
    const earliestDate = active
      .map((c) => c.date)
      .filter(Boolean)
      .sort()[0] || getTodayDate();
    const isSupplier = first.partyType === 'supplier';
    const label = isSupplier ? 'Cheque paid to supplier' : 'Cheque received from customer';
    const bouncedCount = seriesCheques.length - active.length;
    const bouncedSuffix = bouncedCount > 0 ? ` (${bouncedCount} bounced excluded)` : '';
    // Breakdown \u2014 one line per cheque with its number, bank, amount and due date.
    // Prints into the statement so the owner can see WHICH cheques were given.
    const breakdown = sortedByNo.map((c) => {
      const no   = c.chequeNo || '\u2014';
      const bank = c.bank ? ` ${c.bank}` : '';
      const amt  = formatPKR(Number(c.amount) || 0);
      const due  = c.dueDate ? ` \u00b7 Due ${c.dueDate}` : '';
      const st   = c.status && c.status !== 'Issued' ? ` \u00b7 ${c.status}` : '';
      return `\u2022 ${no}${bank} \u2014 ${amt}${due}${st}`;
    }).join('\n');
    const header = `${label} - Series ${first.seriesName || ''} \u00b7 ${active.length} cheque${active.length > 1 ? 's' : ''}${bouncedSuffix}`;
    return {
      id: existingId || uid('le'),
      partyId: first.partyId,
      type: 'minus',
      amount: total,
      category: isSupplier ? 'Payment Paid' : 'Payment Received',
      parchiNo: parchi,
      dueDate: '',
      note: `${header}\n${breakdown}`,
      date: earliestDate,
      createdAt: new Date().toISOString(),
      sourceChequeSeriesId: seriesId
    };
  };

  const recomputeSeriesLedger = (prev, seriesId) => {
    const seriesCheques = (prev.weeklyCheques || []).filter((c) => c.seriesId === seriesId);
    const oldLedger = prev.ledgerEntries.find((e) => e.sourceChequeSeriesId === seriesId);
    const oldAmount = oldLedger ? Number(oldLedger.amount) || 0 : 0;
    const oldPartyId = oldLedger?.partyId;
    const newLedger = buildSeriesLedgerEntry(seriesCheques, seriesId, oldLedger?.id);
    const newAmount = newLedger ? Number(newLedger.amount) || 0 : 0;
    const newPartyId = newLedger?.partyId;
    // Apply balance deltas: add-back old (reverse), subtract new.
    const balanceChanges = {};
    if (oldPartyId && oldAmount) {
      balanceChanges[oldPartyId] = (balanceChanges[oldPartyId] || 0) + oldAmount;
    }
    if (newPartyId && newAmount) {
      balanceChanges[newPartyId] = (balanceChanges[newPartyId] || 0) - newAmount;
    }
    const nextLedger = [
      ...prev.ledgerEntries.filter((e) => e.sourceChequeSeriesId !== seriesId),
      ...(newLedger ? [newLedger] : [])
    ];
    const nextParties = prev.parties.map((p) => balanceChanges[p.id]
      ? { ...p, balance: (Number(p.balance) || 0) + balanceChanges[p.id] }
      : p);
    return { ...prev, ledgerEntries: nextLedger, parties: nextParties };
  };

  const handleAddWeeklyCheques = (entries) => {
    if (!entries || entries.length === 0) return;
    const createdAt = new Date().toISOString();
    const seriesId = uid('cser');
    const newCheques = entries.map((entry, index) => ({
      ...entry,
      id: `cheque-${Date.now()}-${index}`,
      seriesId,
      createdAt
    }));
    setData((prev) => {
      const withCheques = {
        ...prev,
        weeklyCheques: [...newCheques, ...(prev.weeklyCheques || [])],
        activities: [
          {
            id: uid('act'),
            type: 'khata',
            title: `Cheque series ${newCheques[0].seriesName || ''} (${newCheques.length} cheques) recorded for ${newCheques[0].partyName}`,
            amount: -newCheques
              .filter((c) => c.status !== 'Bounced')
              .reduce((s, c) => s + Number(c.amount || 0), 0),
            date: newCheques[0].date || getTodayDate()
          },
          ...prev.activities
        ].slice(0, 40)
      };
      return recomputeSeriesLedger(withCheques, seriesId);
    });
    showToast(`${newCheques.length} cheques added as 1 series entry`);
  };

  const handleDeleteWeeklyCheque = (chequeId) => {
    setData((prev) => {
      const cheque = (prev.weeklyCheques || []).find((c) => c.id === chequeId);
      if (!cheque) return prev;
      const base = { ...prev, weeklyCheques: prev.weeklyCheques.filter((c) => c.id !== chequeId) };
      // NEW path: series-based cheque
      if (cheque.seriesId) {
        return recomputeSeriesLedger(base, cheque.seriesId);
      }
      // LEGACY path: per-cheque ledger entry
      const linked = prev.ledgerEntries.filter((e) => e.sourceChequeId === chequeId);
      const reversed = linked.reduce((acc, e) => {
        acc[e.partyId] = (acc[e.partyId] || 0) + (e.type === 'minus' ? e.amount : -e.amount);
        return acc;
      }, {});
      return {
        ...base,
        parties: prev.parties.map((p) => reversed[p.id]
          ? { ...p, balance: (Number(p.balance) || 0) + reversed[p.id] } : p),
        ledgerEntries: prev.ledgerEntries.filter((e) => e.sourceChequeId !== chequeId)
      };
    });
    showToast('Cheque removed from weekly khata');
  };

  const handleDeleteChequeSeries = (seriesId) => {
    setData((prev) => {
      const seriesCheques = (prev.weeklyCheques || []).filter((c) => c.seriesId === seriesId);
      if (seriesCheques.length === 0) return prev;
      const base = { ...prev, weeklyCheques: prev.weeklyCheques.filter((c) => c.seriesId !== seriesId) };
      return recomputeSeriesLedger(base, seriesId);
    });
    showToast('Cheque series removed');
  };

  const handleUpdateWeeklyChequeStatus = (chequeId, status) => {
    handleEditWeeklyCheque(chequeId, { status }, 'Cheque status updated');
  };

  const handleEditWeeklyCheque = (chequeId, changes, toastMessage = 'Cheque updated') => {
    setData((prev) => {
      const oldCheque = (prev.weeklyCheques || []).find((c) => c.id === chequeId);
      if (!oldCheque) return prev;
      const updatedCheque = { ...oldCheque, ...changes };
      const base = {
        ...prev,
        weeklyCheques: prev.weeklyCheques.map((c) => c.id === chequeId ? updatedCheque : c)
      };
      // NEW path: series-based
      if (updatedCheque.seriesId) {
        let next = recomputeSeriesLedger(base, updatedCheque.seriesId);
        // if party was reassigned mid-series, recompute old series too
        if (oldCheque.seriesId && oldCheque.seriesId !== updatedCheque.seriesId) {
          next = recomputeSeriesLedger(next, oldCheque.seriesId);
        }
        return next;
      }
      // LEGACY path: per-cheque ledger
      const oldLedger = prev.ledgerEntries.find((e) => e.sourceChequeId === chequeId);
      const makeLegacy = (c, existingId) => c.status === 'Bounced' ? null : ({
        id: existingId || uid('le'),
        partyId: c.partyId,
        type: 'minus',
        amount: Number(c.amount) || 0,
        category: c.partyType === 'supplier' ? 'Payment Paid' : 'Payment Received',
        parchiNo: c.chequeNo || '',
        dueDate: '',
        note: c.partyType === 'supplier'
          ? `Cheque paid to supplier - ${c.seriesName || c.chequeNo || 'Cheque'}`
          : `Cheque received from customer - ${c.seriesName || c.chequeNo || 'Cheque'}`,
        date: c.date || getTodayDate(),
        createdAt: new Date().toISOString(),
        sourceChequeId: c.id
      });
      const newLedger = makeLegacy(updatedCheque, oldLedger?.id);
      const balChanges = {};
      if (oldLedger) {
        balChanges[oldLedger.partyId] = (balChanges[oldLedger.partyId] || 0)
          + (oldLedger.type === 'minus' ? oldLedger.amount : -oldLedger.amount);
      }
      if (newLedger) {
        balChanges[updatedCheque.partyId] = (balChanges[updatedCheque.partyId] || 0) - newLedger.amount;
      }
      return {
        ...base,
        parties: prev.parties.map((p) => balChanges[p.id]
          ? { ...p, balance: (Number(p.balance) || 0) + balChanges[p.id] } : p),
        ledgerEntries: [
          ...prev.ledgerEntries.filter((e) => e.sourceChequeId !== chequeId),
          ...(newLedger ? [newLedger] : [])
        ]
      };
    });
    showToast(toastMessage);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'weekly-cheques', label: 'Weekly Cheques', icon: CalendarDays },
    { id: 'customers', label: 'Customer Khata', icon: Users },
    { id: 'suppliers', label: 'Supplier Khata', icon: Truck },
    { id: 'orders', label: 'Stock Receive', icon: ClipboardList },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col md:flex-row font-sans">
      {/* Global Datalists for Free-Typed Textile & City Inputs */}
      <datalist id="pk-cities-list">
        {PAKISTAN_CITIES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="textile-categories-list">
        {TEXTILE_CATEGORIES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="textile-units-list">
        {TEXTILE_UNITS.map((u) => (
          <option key={u} value={u} />
        ))}
      </datalist>
      <datalist id="return-reasons-list">
        {RETURN_REASONS.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>

      {/* Desktop Sidebar — collapsible */}
      <aside className={`hidden md:flex ${sidebarCollapsed ? 'md:w-14' : 'md:w-56 lg:w-60'} bg-white border-r border-[#E2E8F0] flex-col shrink-0 sticky top-0 h-screen transition-[width] duration-200`}>
        <div className={`py-3.5 border-b border-[#E2E8F0] flex items-center gap-2.5 ${sidebarCollapsed ? 'justify-center px-2' : 'px-4'}`}>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((v) => !v)}
            title={sidebarCollapsed ? 'Open menu' : 'Collapse menu'}
            className="w-8 h-8 rounded-lg bg-[#0F766E] text-white flex items-center justify-center font-extrabold text-sm hover:bg-[#0D635C]"
          >
            KT
          </button>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <h1 className="text-sm font-extrabold text-[#0F172A] truncate">Iftikhar Textile</h1>
              <p className="text-[10px] font-semibold text-[#0F766E] uppercase tracking-wider">
                Textile CRP
              </p>
            </div>
          )}
        </div>

        <nav className={`flex-1 space-y-1 ${sidebarCollapsed ? 'p-1.5' : 'p-2.5'}`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2'} rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-teal-50 text-[#0F766E] border border-teal-200/70'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                {item.id === 'orders' && pendingOrders.length > 0 && (
                  sidebarCollapsed ? (
                    <span className="absolute translate-x-3 -translate-y-3 text-[9px] px-1 py-0 rounded-full bg-amber-500 text-white font-bold">
                      {pendingOrders.length}
                    </span>
                  ) : (
                    <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                      {pendingOrders.length}
                    </span>
                  )
                )}
              </button>
            );
          })}
        </nav>

        <div className={`border-t border-[#E2E8F0] space-y-2 ${sidebarCollapsed ? 'p-1.5' : 'p-3'}`}>
          {sidebarCollapsed ? (
            <>
              <div title={cloudStatus === 'offline' ? 'Offline • Local cache' : 'Cloud synced'}
                   className={`w-full flex items-center justify-center py-2 rounded-lg border ${cloudStatus === 'offline' ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200/70'}`}>
                <Wifi className={`w-3.5 h-3.5 ${cloudStatus === 'offline' ? 'text-amber-600' : 'text-[#10B981]'}`} />
              </div>
              <button
                onClick={handleLogout}
                title="Logout"
                className="w-full inline-flex items-center justify-center py-2 rounded-lg text-slate-600 bg-slate-50 hover:bg-slate-100"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <div className={`px-2.5 py-2 rounded-lg border flex items-center gap-2 ${cloudStatus === 'offline' ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200/70'}`}>
                <Wifi className={`w-3.5 h-3.5 shrink-0 ${cloudStatus === 'offline' ? 'text-amber-600' : 'text-[#10B981]'}`} />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 truncate">
                    {user?.shopName || whatsappSettings.shopName}
                  </p>
                  <p className={`text-[10px] ${cloudStatus === 'offline' ? 'text-amber-700' : 'text-emerald-600'}`}>
                    {cloudStatus === 'offline' ? 'Offline • Local cache' : 'Cloud synced'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 bg-slate-50 hover:bg-slate-100"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="truncate">{user?.email ? `Logout (${user.email})` : 'Logout'}</span>
              </button>
            </>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 md:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E2E8F0] px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 md:hidden">
            <div className="w-7 h-7 rounded-lg bg-[#0F766E] text-white flex items-center justify-center font-bold text-xs">
              KT
            </div>
            <span className="text-sm font-extrabold text-[#0F172A]">Iftikhar Textile</span>
          </div>

          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search party, city, article, order..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
              Online Synced
            </span>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-3 sm:p-4 lg:p-5 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              totalReceivable={totalReceivable}
              totalPayable={totalPayable}
              pendingOrders={pendingOrders}
              suppliers={suppliers}
              activities={activities}
              onNavigate={setActiveTab}
              onOpenReceive={(order) => setReceiveOrderModal({ open: true, order })}
              onOpenOrderDetail={(orderId) => setOrderReviewModal({ open: true, orderId })}
            />
          )}

          {activeTab === 'weekly-cheques' && (
            <WeeklyChequeView
              cheques={data.weeklyCheques || []}
              suppliers={suppliers}
              customers={customers}
              onAddCheques={handleAddWeeklyCheques}
              onDeleteCheque={handleDeleteWeeklyCheque}
              onUpdateChequeStatus={handleUpdateWeeklyChequeStatus}
              onUpdateCheque={handleEditWeeklyCheque}
              onShowToast={showToast}
            />
          )}

          {(activeTab === 'customers' || activeTab === 'suppliers') && (
            <KhataView
              partyType={activeTab === 'customers' ? 'customer' : 'supplier'}
              onSwitchTab={(t) => setActiveTab(t === 'customer' ? 'customers' : 'suppliers')}
              parties={activeTab === 'customers' ? customers : suppliers}
              ledgerEntries={ledgerEntries}
              orders={orders}
              selectedPartyId={activeTab === 'customers' ? selectedCustomerId : selectedSupplierId}
              onSelectParty={(id) =>
                activeTab === 'customers' ? setSelectedCustomerId(id) : setSelectedSupplierId(id)
              }
              globalSearch={globalSearch}
              whatsappSettings={whatsappSettings}
              onOpenAddParty={(type) => setPartyFormModal({ open: true, type, editingParty: null })}
              onEditParty={(party) => setPartyFormModal({ open: true, type: party.type, editingParty: party })}
              onOpenCityPrint={(type, initialCity = 'All Cities') =>
                setCityPrintModal({ open: true, type, initialCity })
              }
              onOpenEntry={(party, type) => setKhataEntryModal({ open: true, party, type, entry: null })}
              onEditEntry={(party, entry) => setKhataEntryModal({ open: true, party, type: entry.type, entry })}
              onDeleteEntry={handleDeleteLedgerEntry}
              onOpenFullStatement={(party) => setFullStatementModal({ open: true, party })}
              onOpenPdfPreview={(party) => setStatementPdfModal({ open: true, party })}
              onTogglePlanReminder={handleTogglePlanReminder}
              onOpenReturnStock={(supplier) =>
                setReturnStockModal({ open: true, presetSupplierId: supplier.id, presetProductId: null })
              }
              onOpenChequeSeries={(seriesId) => setChequeSeriesModal({ open: true, seriesId })}
              onOpenReceiveAll={() => setReceiveAllModal({ open: true })}
              onOpenOrder={(orderId) => setOrderReviewModal({ open: true, orderId })}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersView
              orders={orders}
              suppliers={suppliers}
              globalSearch={globalSearch}
              onOpenCreate={() => setCreateOrderModal({ open: true, presetProductId: null })}
              onOpenDetail={(orderId) => setOrderReviewModal({ open: true, orderId })}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              whatsappSettings={whatsappSettings}
              lowStockCount={lowStockProducts.length}
              onUpdateSettings={handleUpdateWhatsappSettings}
              onShowToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E2E8F0] grid grid-cols-6 px-1 py-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold ${
                active ? 'text-[#0F766E] bg-teal-50/70' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full px-0.5">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-16 md:bottom-5 right-4 z-50 px-3.5 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
            toast.tone === 'error'
              ? 'bg-red-600 text-white border-red-700'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODALS                                                               */}
      {/* ==================================================================== */}
      {partyFormModal.open && (
        <PartyFormModal
          type={partyFormModal.type}
          editingParty={partyFormModal.editingParty}
          onSubmit={handleSaveParty}
          onClose={() => setPartyFormModal({ open: false, type: 'customer', editingParty: null })}
        />
      )}

      {cityPrintModal.open && (
        <CityPrintModal
          partyType={cityPrintModal.type}
          parties={cityPrintModal.type === 'customer' ? customers : suppliers}
          ledgerEntries={ledgerEntries}
          initialCity={cityPrintModal.initialCity}
          whatsappSettings={whatsappSettings}
          onShowToast={showToast}
          onClose={() => setCityPrintModal({ open: false, type: 'customer', initialCity: 'All Cities' })}
        />
      )}

      {khataEntryModal.open && khataEntryModal.party && (
        <KhataEntryModal
          party={khataEntryModal.party}
          type={khataEntryModal.type}
          entry={khataEntryModal.entry}
          onSubmit={handleAddKhataEntry}
          onClose={() => setKhataEntryModal({ open: false, party: null, type: 'plus', entry: null })}
        />
      )}

      {fullStatementModal.open && fullStatementModal.party && (
        <FullStatementModal
          party={fullStatementModal.party}
          ledgerEntries={ledgerEntries}
          whatsappSettings={whatsappSettings}
          onShowToast={showToast}
          onOpenPdfPreview={(party) => {
            setFullStatementModal({ open: false, party: null });
            setStatementPdfModal({ open: true, party });
          }}
          onClose={() => setFullStatementModal({ open: false, party: null })}
        />
      )}

      {statementPdfModal.open && statementPdfModal.party && (
        <StatementPdfModal
          party={statementPdfModal.party}
          ledgerEntries={ledgerEntries}
          whatsappSettings={whatsappSettings}
          onShowToast={showToast}
          onClose={() => setStatementPdfModal({ open: false, party: null })}
        />
      )}

      {createOrderModal.open && (
        <CreateOrderModal
          suppliers={suppliers}
          products={products}
          presetProductId={createOrderModal.presetProductId}
          onSubmit={handleCreateOrder}
          onClose={() => setCreateOrderModal({ open: false, presetProductId: null })}
        />
      )}

      {receiveOrderModal.open && receiveOrderModal.order && (
        <ReceiveOrderModal
          order={receiveOrderModal.order}
          supplier={suppliers.find((s) => s.id === receiveOrderModal.order.supplierId)}
          onSubmit={handleReceiveOrder}
          onClose={() => setReceiveOrderModal({ open: false, order: null })}
        />
      )}

      {returnStockModal.open && (
        <ReturnStockModal
          suppliers={suppliers}
          products={products}
          presetSupplierId={returnStockModal.presetSupplierId}
          presetProductId={returnStockModal.presetProductId}
          onSubmit={handleReturnToSupplier}
          onClose={() =>
            setReturnStockModal({ open: false, presetSupplierId: null, presetProductId: null })
          }
        />
      )}

      {receiveAllModal.open && (
        <ReceiveAllCityModal
          customers={customers}
          shopName={whatsappSettings.shopName}
          onSubmit={handleReceiveAllCity}
          onShowToast={showToast}
          onClose={() => setReceiveAllModal({ open: false })}
        />
      )}

      {orderReviewModal.open && orderReviewModal.orderId && (() => {
        const ord = orders.find((o) => o.id === orderReviewModal.orderId);
        const sup = ord ? suppliers.find((s) => s.id === ord.supplierId) : null;
        return (
          <OrderReviewModal
            order={ord}
            supplier={sup}
            onUpdateOrder={handleUpdateOrder}
            onDeleteOrder={handleDeleteOrder}
            onReceive={handleReceiveOrder}
            onClose={() => setOrderReviewModal({ open: false, orderId: null })}
          />
        );
      })()}

      {chequeSeriesModal.open && chequeSeriesModal.seriesId && (
        <ChequeSeriesReviewModal
          seriesId={chequeSeriesModal.seriesId}
          cheques={data.weeklyCheques || []}
          onUpdateCheque={handleEditWeeklyCheque}
          onUpdateChequeStatus={handleUpdateWeeklyChequeStatus}
          onDeleteCheque={handleDeleteWeeklyCheque}
          onDeleteSeries={handleDeleteChequeSeries}
          onClose={() => setChequeSeriesModal({ open: false, seriesId: null })}
        />
      )}

      {confirmDialog.open && (
        <ModalShell
          title={confirmDialog.title}
          maxWidth="max-w-sm"
          onClose={() => setConfirmDialog({ open: false, title: '', message: '', onConfirm: null })}
        >
          <p className="text-xs text-slate-600 mb-4">{confirmDialog.message}</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDialog({ open: false, title: '', message: '', onConfirm: null })}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDialog.onConfirm}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
            >
              Confirm
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}

// ============================================================================
