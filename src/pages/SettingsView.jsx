import React, { useEffect, useState } from 'react';
import { Trash2, Users, UserPlus, KeyRound, AlertCircle, ShieldCheck } from 'lucide-react'; // Trash2 used by staff rows
import { staff as staffApi, backups as backupsApi } from '../utils/api.js';
import { confirmDelete } from '../utils/alerts.js';
import { useAuth } from '../auth/AuthContext.jsx';

// ============================================================================
// Settings — shop profile + staff access. The old WhatsApp / QR / Low-stock
// sections were removed on request; what remains is what the owner actively
// uses day-to-day.
// ============================================================================
function SettingsView({ whatsappSettings, onUpdateSettings, onShowToast }) {
  const { user } = useAuth();
  const isOwner  = user?.role === 'owner';

  return (
    <div className="space-y-4 max-w-4xl">
      <div>
        <h2 className="text-base font-extrabold text-slate-900">Settings</h2>
        <p className="text-[11px] text-slate-500">
          Shop info aur team access manage karein.
        </p>
      </div>

      {/* Shop profile */}
      <section className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">Shop Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block text-[11px] font-semibold text-slate-600">
            Shop Name
            <input
              type="text"
              value={whatsappSettings.shopName}
              onChange={(e) => onUpdateSettings({ shopName: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg"
            />
          </label>
          <label className="block text-[11px] font-semibold text-slate-600">
            Shop Contact (phone / WhatsApp)
            <input
              type="text"
              value={whatsappSettings.shopContactWhatsapp}
              onChange={(e) => onUpdateSettings({ shopContactWhatsapp: e.target.value })}
              placeholder="e.g. 0300-1122334"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E2E8F0] rounded-lg"
            />
          </label>
        </div>
      </section>

      {/* Staff access (owner only) */}
      {isOwner ? (
        <>
          <BackupSection onShowToast={onShowToast} />
          <StaffSection onShowToast={onShowToast} />
        </>
      ) : (
        <section className="bg-white rounded-xl border border-[#E2E8F0] p-4 flex items-start gap-2 text-[12px] text-slate-500">
          <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
          <span>Aap staff account use kar rahe hain. Team management owner ke paas hai.</span>
        </section>
      )}

    </div>
  );
}

const BACKUP_LABEL = { day: 'Roz ki copy', hour: 'Ghante ki copy', delete: 'Delete se pehle', restore: 'Restore se pehle' };
const backupTime = (iso) => new Date(iso).toLocaleString('en-GB', {
  timeZone: 'Asia/Karachi', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
});

function BackupSection({ onShowToast }) {
  const [list, setList]   = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy]   = useState('');
  const [all, setAll]     = useState(false);

  useEffect(() => {
    backupsApi.list().then((r) => setList(r.backups)).catch((err) => setError(err.message || 'Could not load backups'));
  }, []);

  const download = async (b) => {
    setBusy(b.id);
    try {
      const { data } = await backupsApi.get(b.id);
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `khatatrack-backup-${b.kind}-${b.slot}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      onShowToast?.(err.message || 'Download failed', 'error');
    } finally {
      setBusy('');
    }
  };

  return (
    <section className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-2">
      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">Automatic Backup</h3>
      <p className="text-[11px] text-slate-500">Server khud copy rakhta hai: roz, har ghante, aur kuch delete hone se pehle.</p>
      {error && <p className="text-[11px] text-red-600">{error}</p>}
      {!error && !list && <p className="text-[11px] text-slate-400">Loading…</p>}
      {list?.length === 0 && <p className="text-[11px] text-slate-400">Agli entry save hote hi pehla backup banega.</p>}
      <ul className="divide-y divide-slate-100">
        {(all ? list : list?.slice(0, 5))?.map((b) => (
          <li key={b.id} className="flex items-center justify-between gap-2 py-2 text-xs">
            <span className="min-w-0">
              <span className="block font-semibold text-slate-800">{backupTime(b.savedAt || b.createdAt)}</span>
              <span className="block text-[11px] text-slate-500">{BACKUP_LABEL[b.kind]} · {b.entries} entries · {b.parties} parties</span>
            </span>
            <button type="button" disabled={busy === b.id} onClick={() => download(b)}
              className="shrink-0 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-[#E2E8F0] text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Download
            </button>
          </li>
        ))}
      </ul>
      {!all && list?.length > 5 && (
        <button type="button" onClick={() => setAll(true)} className="text-[11px] font-semibold text-[#0F766E]">Sab dikhayein ({list.length})</button>
      )}
    </section>
  );
}

function StaffSection({ onShowToast }) {
  const [list, setList]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [form, setForm]       = useState({ name: '', email: '', password: '' });
  const [busy, setBusy]       = useState(false);
  const [pwFor, setPwFor]     = useState(null);
  const [pwValue, setPwValue] = useState('');

  const refresh = async () => {
    setLoading(true);
    setError('');
    try {
      const { staff } = await staffApi.list();
      setList(staff);
    } catch (err) {
      setError(err.message || 'Could not load staff');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); }, []);

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await staffApi.create(form);
      setForm({ name: '', email: '', password: '' });
      onShowToast?.('Staff account created');
      await refresh();
    } catch (err) {
      setError(err.message || 'Create failed');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (s) => {
    if (!(await confirmDelete(s.email))) return;
    try {
      await staffApi.remove(s.id);
      onShowToast?.('Staff removed');
      setList((l) => l.filter((x) => x.id !== s.id));
    } catch (err) {
      onShowToast?.(err.message || 'Delete failed', 'error');
    }
  };

  const resetPw = async (s) => {
    if (!pwValue || pwValue.length < 6) {
      onShowToast?.('Password min 6 characters', 'error');
      return;
    }
    try {
      await staffApi.resetPassword(s.id, pwValue);
      onShowToast?.(`Password reset for ${s.email}`);
      setPwFor(null); setPwValue('');
    } catch (err) {
      onShowToast?.(err.message || 'Reset failed', 'error');
    }
  };

  return (
    <section className="bg-white rounded-xl border border-[#E2E8F0] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
          <Users className="w-4 h-4 text-[#0F766E]" />
          Staff Access
        </h3>
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
          {list.length} active
        </span>
      </div>
      <p className="text-[11px] text-slate-500 -mt-1">
        Staff accounts owner ka wahi data dekhte hain. Add karne ke baad email + password dein staff ko, wo login kar sakte hain.
      </p>

      {/* Add form */}
      <form onSubmit={add} className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] p-3">
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Name (optional)"
          className="px-2.5 py-2 text-xs border border-[#E2E8F0] rounded-lg bg-white"
        />
        <input
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="staff@example.com"
          className="px-2.5 py-2 text-xs border border-[#E2E8F0] rounded-lg bg-white"
        />
        <input
          type="text"
          required
          minLength={6}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="Password (min 6)"
          className="px-2.5 py-2 text-xs border border-[#E2E8F0] rounded-lg bg-white"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#0F766E] text-white hover:bg-[#0D635C] disabled:opacity-60"
        >
          <UserPlus className="w-3.5 h-3.5" />
          {busy ? 'Adding…' : 'Add Staff'}
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-[11px] text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="text-[11px] text-slate-400 py-3">Loading staff…</div>
      ) : list.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-400">
          Abhi tak koi staff nahi. Upar form se add karein.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase font-semibold text-slate-500">
              <tr>
                <th className="px-3 py-2 text-left">Name</th>
                <th className="px-3 py-2 text-left">Email</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {list.map((s) => (
                <React.Fragment key={s.id}>
                  <tr>
                    <td className="px-3 py-2 font-semibold text-slate-800">{s.name || '—'}</td>
                    <td className="px-3 py-2 text-slate-600">{s.email}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => { setPwFor(s.id); setPwValue(''); }}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50"
                        >
                          <KeyRound className="w-3 h-3" />
                          Reset Password
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(s)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold text-red-600 border border-red-100 hover:bg-red-50"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                  {pwFor === s.id && (
                    <tr className="bg-amber-50/40">
                      <td colSpan={3} className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            minLength={6}
                            value={pwValue}
                            onChange={(e) => setPwValue(e.target.value)}
                            placeholder="New password (min 6)"
                            className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => resetPw(s)}
                            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-[#0F766E] text-white hover:bg-[#0D635C]"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => { setPwFor(null); setPwValue(''); }}
                            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
                          >
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default SettingsView;
