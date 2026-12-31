// Tiny fetch wrapper that attaches the JWT and parses JSON. Kept outside the
// React tree so it can also be used by non-component code (migrations, etc.).

const TOKEN_KEY = 'khatatrack_token';

// API host resolution:
//  1. VITE_API_BASE from build env (Vercel / .env.production) — WINS.
//  2. Dev fallback: same hostname as the page on port 4000 — this keeps LAN
//     and phone access working without rebuilding.
//  3. Prod fallback: same origin as the page — assumes the API is reverse-
//     proxied under the same domain (e.g. Vercel rewrite to Render).
const defaultApiBase = () => {
  if (typeof window === 'undefined') return 'http://localhost:4000';
  const { protocol, hostname, origin } = window.location;
  const isDev = import.meta.env?.DEV;
  if (isDev) return `${protocol}//${hostname}:4000`;
  return origin;
};
export const API_BASE =
  (import.meta.env && import.meta.env.VITE_API_BASE) || defaultApiBase();

export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
};
export const setToken = (t) => {
  try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch {}
};
export const clearToken = () => setToken('');

export async function apiFetch(path, { method = 'GET', body, auth = true, signal } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const t = getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal
  });
  const text = await res.text();
  let payload = null;
  if (text) {
    try { payload = JSON.parse(text); } catch { payload = { raw: text }; }
  }
  if (!res.ok) {
    const err = new Error(payload?.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

// Convenience helpers
export const auth = {
  register: (body) => apiFetch('/api/auth/register', { method: 'POST', body, auth: false }),
  login:    (body) => apiFetch('/api/auth/login',    { method: 'POST', body, auth: false }),
  me:       ()     => apiFetch('/api/auth/me')
};
export const sync = {
  pull: (signal) => apiFetch('/api/sync', { signal }),
  // Without `data` when the server still has revision `rev`.
  pullIfNewer: (rev, signal) => apiFetch(`/api/sync?rev=${rev}`, { signal }),
  push: (data, baseRev, signal) => apiFetch('/api/sync', { method: 'PUT', signal, body: { data, baseRev, clientRev: baseRev + 1 } })
};
export const backups = {
  list: ()   => apiFetch('/api/backups'),
  get:  (id) => apiFetch(`/api/backups/${id}`)
};
export const staff = {
  list:   ()                 => apiFetch('/api/staff'),
  create: (body)             => apiFetch('/api/staff',             { method: 'POST',   body }),
  resetPassword: (id, pw)    => apiFetch(`/api/staff/${id}/password`, { method: 'PUT',    body: { password: pw } }),
  remove: (id)               => apiFetch(`/api/staff/${id}`,       { method: 'DELETE' })
};
