import React, { useState } from 'react';
import { LogIn, AlertCircle } from 'lucide-react';
import { useAuth } from './AuthContext.jsx';

export default function LoginView() {
  const { login, error, status } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(form.email.trim(), form.password);
    } finally {
      setBusy(false);
    }
  };

  const offline = status === 'offline';

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-teal-50 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-6 py-5 bg-[#0F766E] text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center font-extrabold">KT</div>
            <div>
              <h1 className="text-base font-bold text-white">Iftikhar Textile</h1>
              <p className="text-[11px] font-semibold text-teal-100">KhataTrack ERP</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-600">
            <LogIn className="w-4 h-4" />
            <span className="text-sm font-semibold">Owner Login</span>
          </div>

          {offline && (
            <div className="flex items-start gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Server se connect nahi ho paya &mdash; backend chal raha hai? (<code>cd backend &amp;&amp; npm run dev</code>)</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-[11px] text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={submit} className="space-y-3">
            <label className="block text-[11px] font-semibold text-slate-600">
              Email
              <input
                type="email"
                value={form.email}
                onChange={update('email')}
                required
                autoComplete="email"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </label>
            <label className="block text-[11px] font-semibold text-slate-600">
              Password
              <input
                type="password"
                value={form.password}
                onChange={update('password')}
                required
                autoComplete="current-password"
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 bg-[#0F766E] text-white text-sm font-semibold rounded-lg hover:bg-[#0D635C] disabled:opacity-60"
            >
              {busy ? 'Please wait…' : 'Login'}
            </button>
          </form>

          <p className="text-[10px] text-center text-slate-400">
            Yeh instance sirf owner ke liye hai. Account creation band hai.
          </p>
        </div>
      </div>
    </div>
  );
}
