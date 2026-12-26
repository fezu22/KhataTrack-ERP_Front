// Small SweetAlert2 wrapper so the rest of the app can call `toast.success(...)`
// or `confirmDelete(...)` without repeating the full option bag every time.
// Themed to match the app's teal/slate palette.

import Swal from 'sweetalert2';
import { auth as authApi } from './api.js';

const BRAND = '#0F766E';
const DANGER = '#DC2626';
const SLATE = '#64748B';

const base = Swal.mixin({
  customClass: {
    popup: 'rounded-xl',
    confirmButton: 'swal-btn-confirm',
    cancelButton:  'swal-btn-cancel'
  },
  buttonsStyling: true,
  confirmButtonColor: BRAND,
  cancelButtonColor:  SLATE,
  reverseButtons: true
});

// Toast (bottom-right non-blocking).
const toastSwal = Swal.mixin({
  toast: true,
  position: 'bottom-end',
  showConfirmButton: false,
  timer: 2600,
  timerProgressBar: true,
  customClass: { popup: 'rounded-lg shadow-lg text-sm' }
});

export const toast = {
  success: (title) => toastSwal.fire({ icon: 'success', title }),
  error:   (title) => toastSwal.fire({ icon: 'error',   title, timer: 3800 }),
  info:    (title) => toastSwal.fire({ icon: 'info',    title }),
  warn:    (title) => toastSwal.fire({ icon: 'warning', title })
};

// Confirmation dialogs that resolve to boolean.
export async function confirmAction({
  title = 'Are you sure?',
  text  = '',
  confirmText = 'Yes',
  cancelText  = 'Cancel',
  icon  = 'question',
  danger = false,
  preserveLines = false
} = {}) {
  const res = await base.fire({
    title,
    text,
    ...(preserveLines ? { customClass: { popup: 'rounded-xl', htmlContainer: 'whitespace-pre-line' } } : {}),
    icon,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText:  cancelText,
    confirmButtonColor: danger ? DANGER : BRAND
  });
  return res.isConfirmed;
}

// Password-gated delete: asks for the signed-in user's password, verifies
// against the backend (reuses /api/auth/login — token is ignored). No
// deletion fires until the password check passes.
export async function confirmDelete(name) {
  const email = (() => { try { return localStorage.getItem('khatatrack_user_email') || ''; } catch { return ''; } })();
  if (!email) {
    toast.error('Session expired — dobara login karein');
    return false;
  }
  const label = name ? `"${name}" permanently delete ho jayega.` : 'Yeh permanently delete ho jayega.';
  const res = await base.fire({
    title: 'Password confirm karein',
    html: `<p style="color:#475569;font-size:13px;margin-bottom:10px;">${label}</p>
           <p style="color:#64748B;font-size:11.5px;">Delete karne se pehle apna owner password likhein.</p>`,
    input: 'password',
    inputPlaceholder: 'Owner password',
    inputAttributes: { autocapitalize: 'off', autocorrect: 'off', autocomplete: 'current-password' },
    showCancelButton: true,
    confirmButtonText: 'Verify & Delete',
    cancelButtonText:  'Cancel',
    confirmButtonColor: DANGER,
    icon: 'warning',
    showLoaderOnConfirm: true,
    preConfirm: async (password) => {
      if (!password) {
        Swal.showValidationMessage('Password zaroori hai');
        return false;
      }
      try {
        await authApi.login({ email, password });
        return true;
      } catch (err) {
        Swal.showValidationMessage('Password galat hai — dobara koshish karein');
        return false;
      }
    },
    allowOutsideClick: () => !Swal.isLoading()
  });
  return !!(res.isConfirmed && res.value);
}

export const confirmLogout = () =>
  confirmAction({
    title: 'Logout?',
    text: 'Aap ko dobara login karna hoga.',
    confirmText: 'Haan, logout',
    cancelText:  'Ruk jao',
    icon: 'question'
  });

// Old app versions could leave entries on a device that never reached the server.
export function confirmRestoreEntries(entries, names) {
  const lines = entries.slice(0, 8).map((e) =>
    `${e.date} | ${names.get(e.partyId) || 'Unknown'} | ${e.type === 'plus' ? '+' : '-'} Rs. ${Number(e.amount || 0).toLocaleString()}`);
  if (entries.length > 8) lines.push(`... aur ${entries.length - 8} entries`);
  return confirmAction({
    title: `${entries.length} entries server par nahi hain`,
    text: `Yeh entries sirf is device par hain. Agar aap ne inhe khud delete kiya tha to "Nahi" dabayein.\n\n${lines.join('\n')}`,
    confirmText: 'Haan, wapas lao',
    cancelText: 'Nahi',
    icon: 'warning',
    preserveLines: true
  });
}

export const confirmClearAll = () =>
  confirmAction({
    title: 'Clear ALL data?',
    text: 'Saara khata, orders, cheques — sab permanently hat jayega. Yeh undo nahi ho sakta.',
    confirmText: 'Haan, sab clear',
    cancelText:  'Cancel',
    icon: 'warning',
    danger: true
  });

// Prompt (returns string | null).
export async function prompt({ title, inputLabel, inputType = 'text', inputValue = '', inputPlaceholder = '' }) {
  const res = await base.fire({
    title,
    input: inputType,
    inputLabel,
    inputValue,
    inputPlaceholder,
    showCancelButton: true,
    confirmButtonText: 'OK',
    cancelButtonText:  'Cancel'
  });
  return res.isConfirmed ? res.value : null;
}

export default { toast, confirmAction, confirmDelete, confirmLogout, confirmClearAll, prompt };
