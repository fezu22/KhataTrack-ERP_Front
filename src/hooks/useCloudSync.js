import { useEffect, useRef, useState } from 'react';
import { sync } from '../utils/api.js';
import { same, mergeWorkspace, missingEntries, addMissing } from '../utils/mergeWorkspace.js';
import { confirmRestoreEntries } from '../utils/alerts.js';
import { STORAGE_KEY } from '../utils/index.js';

// This device's data together with the server copy it was based on, so unsaved
// work survives a refresh. Both live in ONE key: if they were written apart, a
// second tab could mix them and entries would look deleted. The older app's
// cache (STORAGE_KEY) is only read, never overwritten.
const SYNC_KEY = `${STORAGE_KEY}_sync`;
const SAVE_DELAY = 800;
const REFRESH_EVERY = 60000;
const MAX_RETRY = 30000;
// When wifi drops mid-request the browser can wait for minutes. Give up sooner
// and retry; long enough for the free server to wake from sleep.
const REQUEST_TIMEOUT = 60000;

// True while this tab holds work that neither the server nor the device has.
let unstoredWork = false;
export const hasUnstoredWork = () => unstoredWork;

const readStored = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SYNC_KEY));
    return s?.base && s?.local ? s : null;
  } catch { return null; }
};

const readOldCache = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return null; }
};

export const readLocalWorkspace = () => {
  const stored = readStored();
  if (stored) return stored.local;
  return readOldCache();
};

/**
 * Keeps the workspace saved on the server.
 *  - Nothing is sent until the server copy has been loaded.
 *  - Each save names the revision it is based on. If another device saved
 *    first, both sets of changes are merged and the save is repeated.
 *  - A failed load or save is retried until it works.
 * Returns 'syncing' | 'synced' | 'offline' | 'expired', or 'unstored' when
 * unsaved work could not even be kept on this device.
 */
export function useCloudSync(data, setData, prepare) {
  const [status, setStatus] = useState('syncing');
  const [stored, setStored] = useState(true);
  const latest = useRef(data);
  const engine = useRef(null);
  latest.current = data;

  useEffect(() => {
    let stopped = false;
    let busy = false;
    let loaded = false;
    let timer = null;
    let retry = 2000;
    let request = null; // AbortController of the running request
    let lastSent = null;
    let adopting = false; // a server copy is merged but not rendered yet
    const saved = readStored();
    let base = saved?.base || latest.current;
    let rev = saved?.rev || 0;
    // True until the older app version's cache was compared with the server.
    let unchecked = !saved || saved.unchecked;

    const isDirty = () => latest.current !== base && JSON.stringify(latest.current) !== JSON.stringify(base);
    const persist = () => {
      if (adopting || stopped) return;
      try {
        localStorage.setItem(SYNC_KEY, JSON.stringify({ rev, base, local: latest.current, unchecked }));
        unstoredWork = false;
        setStored(true);
      } catch (err) {
        console.error('Could not store local data:', err);
        unstoredWork = isDirty();
        setStored(false);
      }
    };
    const send = async (call) => {
      request = new AbortController();
      const limit = setTimeout(() => request?.abort(), REQUEST_TIMEOUT);
      try { return await call(request.signal); }
      finally { clearTimeout(limit); request = null; }
    };
    const schedule = (ms) => {
      clearTimeout(timer);
      if (!stopped) timer = setTimeout(run, ms);
    };
    const adopt = (remote, remoteRev) => {
      const from = base;
      const server = remote || prepare({});
      const ready = prepare(server);
      base = server;
      rev = remoteRev;
      adopting = true;
      // Updater form, so typing that lands during the request is merged too.
      setData((prev) => mergeWorkspace(from, prev, ready));
    };

    const offerRescue = async (remote) => {
      const cache = readOldCache();
      const missing = missingEntries(cache, remote);
      if (missing.length) {
        const names = new Map((cache.parties || []).map((p) => [p.id, p.name]));
        const restore = await confirmRestoreEntries(missing, names);
        if (stopped) return;
        if (restore) setData((prev) => addMissing(prev, cache));
      }
      unchecked = false;
      persist();
    };

    async function run() {
      if (busy || stopped) return;
      if (adopting) { schedule(100); return; }
      busy = true;
      let next = null;
      try {
        if (!loaded) {
          const res = await send((signal) => sync.pull(signal));
          if (stopped) return;
          loaded = true;
          adopt(res.data, res.clientRev || 0);
          if (unchecked) offerRescue(res.data);
          next = SAVE_DELAY;
        } else if (isDirty()) {
          setStatus((s) => (s === 'synced' ? 'syncing' : s)); // a retry stays 'not saved'
          const sent = latest.current;
          lastSent = sent;
          const res = await send((signal) => sync.push(sent, rev, signal));
          if (stopped) return;
          base = sent;
          rev = res.clientRev;
          persist();
          if (isDirty()) next = SAVE_DELAY;
          else setStatus('synced');
        } else {
          setStatus('synced');
        }
        retry = 2000;
      } catch (err) {
        if (stopped) return;
        if (err.status === 409 && err.payload && 'clientRev' in err.payload) {
          // Our earlier save arrived but wifi dropped before the reply came.
          if (lastSent && same(err.payload.data, lastSent)) base = lastSent;
          adopt(err.payload.data, err.payload.clientRev);
          next = 200;
        } else if (err.status === 401) {
          setStatus('expired');
          next = MAX_RETRY; // the user may log in again in another window
        } else {
          setStatus('offline');
          next = retry;
          retry = Math.min(retry * 2, MAX_RETRY);
        }
      } finally {
        busy = false;
        if (next !== null) schedule(next);
      }
    }

    // Bring in what other devices saved.
    const refresh = async () => {
      if (stopped || busy || adopting || !loaded || document.hidden || isDirty()) return;
      busy = true;
      try {
        const res = await send((signal) => sync.pullIfNewer(rev, signal));
        if (!stopped && !res.unchanged && (res.clientRev || 0) !== rev) adopt(res.data, res.clientRev || 0);
      } catch { /* the next save or refresh reports it */ }
      finally {
        busy = false;
        if (isDirty()) schedule(SAVE_DELAY);
      }
    };
    // A request started before wifi dropped may never finish: drop it, go again.
    const onOnline = () => { retry = 2000; request?.abort(); schedule(300); };
    const onOffline = () => request?.abort(); // shows 'not saved' at once
    const onLeave = (e) => { if (isDirty()) { e.preventDefault(); e.returnValue = ''; } };
    const poll = setInterval(refresh, REFRESH_EVERY);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeunload', onLeave);

    engine.current = () => {
      adopting = false;
      persist();
      if (!loaded || !isDirty()) return;
      setStatus((s) => (s === 'synced' ? 'syncing' : s));
      schedule(SAVE_DELAY);
    };
    run();

    return () => {
      stopped = true;
      request?.abort();
      clearTimeout(timer);
      clearInterval(poll);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeunload', onLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { engine.current?.(); }, [data]);

  return !stored && status !== 'synced' ? 'unstored' : status;
}
