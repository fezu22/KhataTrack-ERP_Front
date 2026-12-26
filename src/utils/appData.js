import { pakistanDateKey } from './activityTime.js';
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

// Business dates are always Pakistan dates, even when the device's timezone is
// set to another country.
export const getTodayDate = () => pakistanDateKey();

// Pakistan has no daylight saving, so a day is always 24 hours.
export const getOffsetDate = (daysOffset) => pakistanDateKey(Date.now() + daysOffset * 86400000);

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
