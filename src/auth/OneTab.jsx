import React, { useEffect, useRef, useState } from 'react';
import { hasUnstoredWork } from '../hooks/useCloudSync.js';

const LOCK = 'khatatrack-open-tab';

/**
 * Two tabs share one local copy, so the last to write would drop the other's
 * unsaved entries. Only the tab holding the lock runs the app; a second tab
 * asks before taking over. The browser frees the lock when a tab closes.
 */
export default function OneTab({ children }) {
  // Browsers without Web Locks (plain http) run as before.
  const supported = Boolean(navigator.locks);
  const [state, setState] = useState(supported ? 'waiting' : 'open'); // waiting | busy | open
  const take = useRef(null);

  useEffect(() => {
    if (!supported) return undefined;
    let release = () => {};
    let ended = false;
    const queue = new AbortController();
    const hold = () => new Promise((resolve) => {
      if (ended) { resolve(); return; }
      release = resolve;
      clearTimeout(slow);
      setState('open');
    });
    // Closing the app here would drop work that is saved nowhere else: let it
    // reach the server first.
    const onLost = () => {
      if (ended) return;
      if (hasUnstoredWork()) setTimeout(onLost, 1000);
      else setState('busy');
    };
    // On a refresh the old page may need a moment to let go. After that stop
    // waiting: a forgotten tab must not take over when the main one refreshes.
    const slow = setTimeout(() => { queue.abort(); setState('busy'); }, 1500);
    navigator.locks.request(LOCK, { signal: queue.signal }, hold)
      .catch(() => { if (!queue.signal.aborted) onLost(); });
    take.current = () => {
      navigator.locks.request(LOCK, { steal: true }, hold).catch(onLost);
    };
    return () => { ended = true; clearTimeout(slow); queue.abort(); release(); };
  }, [supported]);

  if (state === 'open') return children;
  if (state === 'waiting') {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">Loading…</div>;
  }
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
      <div className="max-w-sm w-full bg-white rounded-2xl border border-[#E2E8F0] p-5 text-center space-y-3">
        <h1 className="text-sm font-bold text-slate-900">App dusre tab mein khuli hai</h1>
        <p className="text-xs text-slate-500">
          Data mehfooz rakhne ke liye app ek waqt mein ek hi tab mein chalti hai. Dusre tab mein adhura form ho to pehle use save karein.
        </p>
        <button type="button" onClick={() => take.current?.()}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#0D635C] rounded-lg">
          Yahan use karein
        </button>
      </div>
    </div>
  );
}
