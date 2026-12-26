// CONSTANTS & SUGGESTIONS (PAKISTANI TEXTILE BUSINESS)
// ============================================================================
export const STORAGE_KEY = 'khatatrack_textile_erp_v3';

export const PAKISTAN_CITIES = [
  'Faisalabad',
  'Lahore',
  'Karachi',
  'Peshawar',
  'Mingora',
  'Multan',
  'Gujranwala',
  'Rawalpindi',
  'Sialkot',
  'Quetta',
  'Hyderabad',
  'Sargodha'
];

export const TEXTILE_CATEGORIES = [
  'Lawn 90/70',
  'Cotton',
  'Wash & Wear',
  'Karandi',
  'Linen',
  'Boski',
  'Khaddar',
  'Yarn / Dhaga',
  'Unstitched Suits',
  'Chiffon / Organza'
];

export const TEXTILE_UNITS = ['Thaan', 'Gaz', 'Meters', 'Rolls', 'Suits', 'Bags', 'Cones', 'Kg'];

export const ORDER_STATUSES = [
  'Ordered',
  'In Processing / Dyeing',
  'Dispatched (Bilty)',
  'Partially Received',
  'Completed'
];

export const RETURN_REASONS = [
  'Shade Mismatch',
  'Damage / Defective',
  'Short Measurement (Kam Gaz)',
  'Wrong Design / Article',
  'Extra / Unordered Stock'
];

// ============================================================================
// HELPER UTILITIES
// ============================================================================
export const formatPKR = (amount) => {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  return `${sign}Rs. ${Math.abs(num).toLocaleString('en-PK')}`;
};

// Local YYYY-MM-DD (not UTC). toISOString() returns UTC, so in timezones
// behind/ahead of UTC the date could roll over and an entry made in the
// evening would land on the wrong day and disappear from Today/recent views.
const toLocalKey = (d) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

export const getTodayDate = () => toLocalKey(new Date());

export const getOffsetDate = (daysOffset) => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return toLocalKey(d);
};

export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export const normalizePhone = (phone = '') => String(phone).replace(/[^\d]/g, '');

export const formatPartyLocation = (party) => {
  const parts = [party?.address, party?.city].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Address not added';
};

export const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const escapePdfText = (str = '') =>
  String(str)
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

// ============================================================================
// DEFAULT PAKISTANI TEXTILE DEMO DATA
// ============================================================================
