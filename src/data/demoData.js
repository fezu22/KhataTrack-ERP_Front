// Demo data for presentation. Rich, realistic-looking rows across every
// section (customers, suppliers, products, orders, stock movements,
// weekly cheques, ledger entries, activities). When the cloud workspace
// is empty (fresh login, no saved rows), App.jsx overlays these so the
// app feels alive on first open.

const today = () => {
  const d = new Date();
  return d.toISOString().slice(0, 10);
};
const dayOffset = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const stamp = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
};

// ---------------------------------------------------------------------------
// Parties — customers & suppliers across Pakistani cities.
// ---------------------------------------------------------------------------
const parties = [
  // Customers
  { id: 'cust-01', type: 'customer', name: 'Ahmed Fabrics',       phone: '0300-1234567', city: 'Lahore',     address: 'Shop 14, Azam Cloth Market',      balance:  185000, reminderEnabled: true,  reminderConsent: true },
  { id: 'cust-02', type: 'customer', name: 'Ali Garments',        phone: '0321-2345678', city: 'Lahore',     address: 'Anarkali Bazaar',                 balance:   62500, reminderEnabled: false, reminderConsent: false },
  { id: 'cust-03', type: 'customer', name: 'Noor Textiles',       phone: '0333-3456789', city: 'Karachi',    address: 'Bolton Market, Saddar',           balance:  412000, reminderEnabled: true,  reminderConsent: true },
  { id: 'cust-04', type: 'customer', name: 'Zubair Cloth House',  phone: '0345-4567890', city: 'Karachi',    address: 'Light House Market',              balance:  127300, reminderEnabled: true,  reminderConsent: true },
  { id: 'cust-05', type: 'customer', name: 'Khan Brothers',       phone: '0301-5678901', city: 'Faisalabad', address: 'Rail Bazaar',                     balance:  298000, reminderEnabled: false, reminderConsent: false },
  { id: 'cust-06', type: 'customer', name: 'Malik Cloth Centre',  phone: '0302-6789012', city: 'Faisalabad', address: 'Katchery Bazaar',                 balance:    8500, reminderEnabled: true,  reminderConsent: true },
  { id: 'cust-07', type: 'customer', name: 'Shahzad Fabrics',     phone: '0313-7890123', city: 'Multan',     address: 'Hussain Agahi',                   balance:  154200, reminderEnabled: true,  reminderConsent: false },
  { id: 'cust-08', type: 'customer', name: 'Iftikhar Textile Co.',phone: '0322-8901234', city: 'Multan',     address: 'Chowk Bazaar',                    balance:   74000, reminderEnabled: false, reminderConsent: false },
  { id: 'cust-09', type: 'customer', name: 'Gujranwala Cloth',    phone: '0346-9012345', city: 'Gujranwala', address: 'Trust Plaza',                     balance:  205500, reminderEnabled: true,  reminderConsent: true },
  { id: 'cust-10', type: 'customer', name: 'Bilal Fabrics',       phone: '0317-0123456', city: 'Sialkot',    address: 'Allama Iqbal Road',               balance:   36800, reminderEnabled: false, reminderConsent: false },
  { id: 'cust-11', type: 'customer', name: 'Hashmi Cloth Store',  phone: '0309-1122334', city: 'Rawalpindi', address: 'Raja Bazaar',                     balance:   91200, reminderEnabled: true,  reminderConsent: true },
  { id: 'cust-12', type: 'customer', name: 'Peshawar Textiles',   phone: '0344-2233445', city: 'Peshawar',   address: 'Qissa Khwani',                    balance:  168400, reminderEnabled: true,  reminderConsent: false },

  // Suppliers
  { id: 'supp-01', type: 'supplier', name: 'Crescent Mills',      phone: '042-37654321', city: 'Lahore',     address: 'Industrial Estate Kot Lakhpat',    balance: -520000, reminderEnabled: false, reminderConsent: false },
  { id: 'supp-02', type: 'supplier', name: 'Gul Ahmed Supply',    phone: '021-34567890', city: 'Karachi',    address: 'SITE Area',                       balance: -312000, reminderEnabled: false, reminderConsent: false },
  { id: 'supp-03', type: 'supplier', name: 'Nishat Textile Mills',phone: '041-87654321', city: 'Faisalabad', address: 'Jaranwala Road',                  balance: -850000, reminderEnabled: false, reminderConsent: false },
  { id: 'supp-04', type: 'supplier', name: 'Sapphire Fabrics',    phone: '042-11223344', city: 'Lahore',     address: 'Raiwind Road',                    balance: -145000, reminderEnabled: false, reminderConsent: false },
  { id: 'supp-05', type: 'supplier', name: 'Kohinoor Mills',      phone: '041-55667788', city: 'Faisalabad', address: 'Sheikhupura Road',                balance:  -72000, reminderEnabled: false, reminderConsent: false }
];

// ---------------------------------------------------------------------------
// Products (textile stock).
// ---------------------------------------------------------------------------
const products = [
  { id: 'prod-01', name: 'Lawn Suit 3PC Printed',  articleNo: 'LW-301', shade: 'Sky Blue',  lotNo: 'L-1024', category: 'Lawn',    unit: 'Thaan', stock: 140, minStock: 20, purchasePrice: 2800 },
  { id: 'prod-02', name: 'Lawn Suit 3PC Printed',  articleNo: 'LW-302', shade: 'Peach',     lotNo: 'L-1024', category: 'Lawn',    unit: 'Thaan', stock:  85, minStock: 20, purchasePrice: 2800 },
  { id: 'prod-03', name: 'Cotton Shirting',        articleNo: 'CT-110', shade: 'White',     lotNo: 'L-1101', category: 'Cotton',  unit: 'Meter', stock: 620, minStock: 50, purchasePrice:  450 },
  { id: 'prod-04', name: 'Cotton Shirting',        articleNo: 'CT-111', shade: 'Off-White', lotNo: 'L-1101', category: 'Cotton',  unit: 'Meter', stock:  18, minStock: 50, purchasePrice:  450 },
  { id: 'prod-05', name: 'Chiffon Dupatta',        articleNo: 'CH-55',  shade: 'Maroon',    lotNo: 'L-908',  category: 'Chiffon', unit: 'Piece', stock: 230, minStock: 40, purchasePrice:  380 },
  { id: 'prod-06', name: 'Chiffon Dupatta',        articleNo: 'CH-56',  shade: 'Teal',      lotNo: 'L-908',  category: 'Chiffon', unit: 'Piece', stock:  12, minStock: 40, purchasePrice:  380 },
  { id: 'prod-07', name: 'Silk Fabric Premium',    articleNo: 'SK-20',  shade: 'Gold',      lotNo: 'L-440',  category: 'Silk',    unit: 'Meter', stock:  95, minStock: 15, purchasePrice: 1500 },
  { id: 'prod-08', name: 'Linen Wash & Wear',      articleNo: 'LN-70',  shade: 'Grey',      lotNo: 'L-220',  category: 'Linen',   unit: 'Thaan', stock:  40, minStock: 10, purchasePrice: 3200 },
  { id: 'prod-09', name: 'Khaddar Winter',         articleNo: 'KH-15',  shade: 'Brown',     lotNo: 'L-770',  category: 'Khaddar', unit: 'Thaan', stock:  58, minStock: 15, purchasePrice: 2100 },
  { id: 'prod-10', name: 'Velvet Bridal',          articleNo: 'VL-05',  shade: 'Red',       lotNo: 'L-050',  category: 'Velvet',  unit: 'Meter', stock:  22, minStock:  8, purchasePrice: 2500 }
];

// ---------------------------------------------------------------------------
// Orders (purchase orders from suppliers).
// ---------------------------------------------------------------------------
const orders = [
  {
    id: 'ord-01', orderNumber: 'PO-101', supplierId: 'supp-01',
    orderDate: dayOffset(-12), expectedDate: dayOffset(-5),
    biltyNo: 'BLT-55210', status: 'Received',
    items: [{ id: 'oi-01', productId: 'prod-01', productName: 'Lawn Suit 3PC Printed', articleNo: 'LW-301', shade: 'Sky Blue', lotNo: 'L-1024', category: 'Lawn', unit: 'Thaan', unitPrice: 2800, orderedQty: 80, receivedQty: 80, damagedQty: 0 }],
    receivingLogs: [{ id: 'rl-01', date: dayOffset(-5), qty: 80, note: 'Full shipment received' }]
  },
  {
    id: 'ord-02', orderNumber: 'PO-102', supplierId: 'supp-02',
    orderDate: dayOffset(-9),  expectedDate: dayOffset(-2),
    biltyNo: 'BLT-55318', status: 'Partially Received',
    items: [{ id: 'oi-02', productId: 'prod-03', productName: 'Cotton Shirting', articleNo: 'CT-110', shade: 'White', lotNo: 'L-1101', category: 'Cotton', unit: 'Meter', unitPrice: 450, orderedQty: 500, receivedQty: 300, damagedQty: 10 }],
    receivingLogs: [{ id: 'rl-02', date: dayOffset(-2), qty: 300, note: 'First lot; remaining pending' }]
  },
  {
    id: 'ord-03', orderNumber: 'PO-103', supplierId: 'supp-03',
    orderDate: dayOffset(-6),  expectedDate: dayOffset(3),
    biltyNo: 'Pending Dispatch', status: 'Ordered',
    items: [{ id: 'oi-03', productId: 'prod-07', productName: 'Silk Fabric Premium', articleNo: 'SK-20', shade: 'Gold', lotNo: 'L-440', category: 'Silk', unit: 'Meter', unitPrice: 1500, orderedQty: 200, receivedQty: 0, damagedQty: 0 }],
    receivingLogs: []
  },
  {
    id: 'ord-04', orderNumber: 'PO-104', supplierId: 'supp-04',
    orderDate: dayOffset(-3),  expectedDate: dayOffset(4),
    biltyNo: 'BLT-55402', status: 'Ordered',
    items: [
      { id: 'oi-04a', productId: 'prod-05', productName: 'Chiffon Dupatta', articleNo: 'CH-55', shade: 'Maroon', lotNo: 'L-908', category: 'Chiffon', unit: 'Piece', unitPrice: 380,  orderedQty: 300, receivedQty: 0, damagedQty: 0 },
      { id: 'oi-04b', productId: 'prod-06', productName: 'Chiffon Dupatta', articleNo: 'CH-56', shade: 'Teal',   lotNo: 'L-908', category: 'Chiffon', unit: 'Piece', unitPrice: 380,  orderedQty: 150, receivedQty: 0, damagedQty: 0 },
      { id: 'oi-04c', productId: 'prod-08', productName: 'Linen Wash & Wear', articleNo: 'LN-70', shade: 'Grey',  lotNo: 'L-220', category: 'Linen',   unit: 'Thaan', unitPrice: 3200, orderedQty: 20,  receivedQty: 0, damagedQty: 0 }
    ],
    receivingLogs: []
  },
  {
    id: 'ord-05', orderNumber: 'PO-105', supplierId: 'supp-05',
    orderDate: dayOffset(-15), expectedDate: dayOffset(-8),
    biltyNo: 'BLT-55102', status: 'Received',
    items: [{ id: 'oi-05', productId: 'prod-09', productName: 'Khaddar Winter', articleNo: 'KH-15', shade: 'Brown', lotNo: 'L-770', category: 'Khaddar', unit: 'Thaan', unitPrice: 2100, orderedQty: 50, receivedQty: 50, damagedQty: 2 }],
    receivingLogs: [{ id: 'rl-03', date: dayOffset(-8), qty: 50, note: 'Received; 2 thaan damaged in transit' }]
  }
];

// ---------------------------------------------------------------------------
// Stock movements.
// ---------------------------------------------------------------------------
const stockMovements = [
  { id: 'sm-01', productId: 'prod-01', productName: 'Lawn Suit 3PC Printed', type: 'in',               qty: 80,  unit: 'Thaan', reason: 'PO-101 received from Crescent Mills',              date: dayOffset(-5) },
  { id: 'sm-02', productId: 'prod-03', productName: 'Cotton Shirting',        type: 'in',               qty: 300, unit: 'Meter', reason: 'PO-102 partial from Gul Ahmed Supply',             date: dayOffset(-2) },
  { id: 'sm-03', productId: 'prod-09', productName: 'Khaddar Winter',         type: 'in',               qty: 50,  unit: 'Thaan', reason: 'PO-105 received from Kohinoor Mills',              date: dayOffset(-8) },
  { id: 'sm-04', productId: 'prod-04', productName: 'Cotton Shirting',        type: 'out',              qty: 32,  unit: 'Meter', reason: 'Sold to Ahmed Fabrics',                            date: dayOffset(-4) },
  { id: 'sm-05', productId: 'prod-06', productName: 'Chiffon Dupatta',        type: 'out',              qty: 18,  unit: 'Piece', reason: 'Sold to Noor Textiles',                            date: dayOffset(-3) },
  { id: 'sm-06', productId: 'prod-09', productName: 'Khaddar Winter',         type: 'supplier_return',  qty:  2,  unit: 'Thaan', reason: 'Returned to Kohinoor Mills — Damaged in transit',  date: dayOffset(-7) }
];

// ---------------------------------------------------------------------------
// Weekly cheques — 2 series; one from a customer, one to a supplier.
// ---------------------------------------------------------------------------
const chequesSeriesA = Array.from({ length: 4 }).map((_, i) => ({
  id: `cheque-demo-A-${i}`,
  seriesId: 'cser-demoA',
  seriesName: 'Series 10 (Noor Textiles)',
  partyId: 'cust-03',
  partyName: 'Noor Textiles',
  amount: 50000,
  chequeNo: `HBL-${1024 + i}`,
  bank: 'HBL',
  dueDate: dayOffset(7 * (i + 1)),
  status: i === 0 ? 'Cleared' : 'Issued',
  createdAt: stamp(-10)
}));

const chequesSeriesB = Array.from({ length: 3 }).map((_, i) => ({
  id: `cheque-demo-B-${i}`,
  seriesId: 'cser-demoB',
  seriesName: 'Series 11 (Crescent Mills)',
  partyId: 'supp-01',
  partyName: 'Crescent Mills',
  amount: 120000,
  chequeNo: `UBL-${2088 + i}`,
  bank: 'UBL',
  dueDate: dayOffset(14 * (i + 1)),
  status: 'Issued',
  createdAt: stamp(-6)
}));

const weeklyCheques = [...chequesSeriesA, ...chequesSeriesB];

// ---------------------------------------------------------------------------
// Ledger entries — mix of opening balances, sales, payments, series ledger.
// ---------------------------------------------------------------------------
const ledgerEntries = [
  { id: 'le-01', partyId: 'cust-01', type: 'plus',  amount: 125000, category: 'Sale',             parchiNo: 'INV-5012', dueDate: dayOffset(14),  note: '40 thaan Lawn delivered',             date: dayOffset(-10), createdAt: stamp(-10) },
  { id: 'le-02', partyId: 'cust-01', type: 'minus', amount:  40000, category: 'Payment Received', parchiNo: 'RCP-221',  dueDate: '',             note: 'Cash received',                        date: dayOffset(-6),  createdAt: stamp(-6) },
  { id: 'le-03', partyId: 'cust-01', type: 'plus',  amount: 100000, category: 'Sale',             parchiNo: 'INV-5021', dueDate: dayOffset(21),  note: 'Cotton shirting + chiffon',           date: dayOffset(-4),  createdAt: stamp(-4) },

  { id: 'le-04', partyId: 'cust-03', type: 'plus',  amount: 220000, category: 'Sale',             parchiNo: 'INV-5033', dueDate: dayOffset(30),  note: 'Bulk order chiffon maroon',           date: dayOffset(-12), createdAt: stamp(-12) },
  { id: 'le-05', partyId: 'cust-03', type: 'plus',  amount: 192000, category: 'Sale',             parchiNo: 'INV-5041', dueDate: dayOffset(30),  note: 'Silk gold 80m',                       date: dayOffset(-3),  createdAt: stamp(-3) },

  { id: 'le-06', partyId: 'cust-05', type: 'plus',  amount: 298000, category: 'Sale',             parchiNo: 'INV-5050', dueDate: dayOffset(20),  note: 'Winter khaddar stock',                date: dayOffset(-8),  createdAt: stamp(-8) },
  { id: 'le-07', partyId: 'cust-07', type: 'plus',  amount: 154200, category: 'Sale',             parchiNo: 'INV-5057', dueDate: dayOffset(18),  note: 'Mixed order',                         date: dayOffset(-5),  createdAt: stamp(-5) },
  { id: 'le-08', partyId: 'cust-09', type: 'plus',  amount: 205500, category: 'Sale',             parchiNo: 'INV-5063', dueDate: dayOffset(25),  note: 'Lawn + chiffon',                      date: dayOffset(-2),  createdAt: stamp(-2) },
  { id: 'le-09', partyId: 'cust-12', type: 'plus',  amount: 168400, category: 'Sale',             parchiNo: 'INV-5070', dueDate: dayOffset(22),  note: 'Silk + velvet',                       date: dayOffset(-1),  createdAt: stamp(-1) },

  { id: 'le-10', partyId: 'supp-01', type: 'minus', amount: 224000, category: 'Purchase Order',   parchiNo: 'PO-101',   dueDate: dayOffset(-5),  note: '80 Thaan Lawn Suit 3PC Printed (LW-301)', date: dayOffset(-12), createdAt: stamp(-12), sourceOrderId: 'ord-01' },
  { id: 'le-11', partyId: 'supp-02', type: 'minus', amount: 225000, category: 'Purchase Order',   parchiNo: 'PO-102',   dueDate: dayOffset(-2),  note: '500 Meter Cotton Shirting (CT-110)',      date: dayOffset(-9),  createdAt: stamp(-9),  sourceOrderId: 'ord-02' },
  { id: 'le-12', partyId: 'supp-03', type: 'minus', amount: 300000, category: 'Purchase Order',   parchiNo: 'PO-103',   dueDate: dayOffset(3),   note: '200 Meter Silk Fabric Premium (SK-20)',   date: dayOffset(-6),  createdAt: stamp(-6),  sourceOrderId: 'ord-03' },
  { id: 'le-15', partyId: 'supp-04', type: 'minus', amount: 235000, category: 'Purchase Order',   parchiNo: 'PO-104',   dueDate: dayOffset(4),   note: '3 items — 300 Piece Chiffon Dupatta, 150 Piece Chiffon Dupatta, 20 Thaan Linen Wash & Wear', date: dayOffset(-3),  createdAt: stamp(-3),  sourceOrderId: 'ord-04' },
  { id: 'le-16', partyId: 'supp-05', type: 'minus', amount: 105000, category: 'Purchase Order',   parchiNo: 'PO-105',   dueDate: dayOffset(-8),  note: '50 Thaan Khaddar Winter (KH-15)',         date: dayOffset(-15), createdAt: stamp(-15), sourceOrderId: 'ord-05' },

  // Series ledger entries (link to weekly cheques)
  { id: 'le-13', partyId: 'cust-03', type: 'minus', amount: 150000, category: 'Cheque Received',  parchiNo: 'CHQ-A',    dueDate: '',             note: 'Payment Received - Series 10 (Noor Textiles) · 3 cheques (1 cleared)', date: dayOffset(7), createdAt: stamp(-10), sourceChequeSeriesId: 'cser-demoA' },
  { id: 'le-14', partyId: 'supp-01', type: 'plus',  amount: 360000, category: 'Cheque Issued',    parchiNo: 'CHQ-B',    dueDate: '',             note: 'Payment Issued - Series 11 (Crescent Mills) · 3 cheques',              date: dayOffset(14), createdAt: stamp(-6),  sourceChequeSeriesId: 'cser-demoB' }
];

// ---------------------------------------------------------------------------
// Activities feed.
// ---------------------------------------------------------------------------
const activities = [
  { id: 'act-01', type: 'khata',   title: 'Sale to Noor Textiles: Silk Gold 80m',                         amount: 192000, date: dayOffset(-3) },
  { id: 'act-02', type: 'order',   title: 'Created PO-104: 300 Piece Chiffon Dupatta (Sapphire Fabrics)', amount:      0, date: dayOffset(-3) },
  { id: 'act-03', type: 'cheque',  title: 'Series 10 Cheque #HBL-1024 Cleared — Noor Textiles',          amount:  50000, date: dayOffset(-1) },
  { id: 'act-04', type: 'khata',   title: 'Bulk Receive — Lahore: 2 customers',                          amount:  65000, date: dayOffset(-6) },
  { id: 'act-05', type: 'return',  title: 'Returned 2 Thaan Khaddar Winter to Kohinoor Mills',           amount:  -4200, date: dayOffset(-7) },
  { id: 'act-06', type: 'khata',   title: 'Added Customer: Peshawar Textiles (Peshawar)',                amount: 168400, date: dayOffset(-1) },
  { id: 'act-07', type: 'order',   title: 'PO-102 Partially Received (300 of 500 Meters)',               amount:      0, date: dayOffset(-2) },
  { id: 'act-08', type: 'cheque',  title: 'Issued 3-cheque Series 11 to Crescent Mills',                 amount: 360000, date: dayOffset(-6) }
];

const createDefaultData = () => ({
  demoVersion: 1,
  parties,
  ledgerEntries,
  products,
  orders,
  stockMovements,
  activities,
  weeklyCheques,
  whatsappSettings: {
    shopName: 'Iftikhar Textile',
    shopContactWhatsapp: '0300-1234567',
    apiBaseUrl: '',
    whatsappWebEnabled: false,
    qrConnected: false,
    qrAccountLabel: '',
    dailyRemindersEnabled: false,
    reminderTemplateName: 'khata_installment_reminder_ur',
    lowStockAlertsEnabled: false,
    lowStockTemplateName: 'inventory_low_stock_alert',
    lowStockRecipient1: '',
    lowStockRecipient2: '',
    cloudTemplateLanguage: 'en_US'
  }
});

export default createDefaultData;
export { createDefaultData };
