import { useEffect, useRef } from 'react';
import { sync } from '../utils/api.js';

/**
 * Debounced cloud sync for the full workspace blob.
 *
 * The frontend already persists to localStorage on every `setData`. This hook
 * adds a second write to the backend, debounced so bursts of edits collapse
 * into one PUT. We keep localStorage as a fallback cache so the app opens
 * even if the API is unreachable at boot.
 *
 * `enabled` is `true` only when the user is authed; otherwise the hook is
 * a no-op and data stays local. On failure we never clear local data.
 */
export function useCloudSync(data, { enabled, delay = 800, onError } = {}) {
  const timer    = useRef(null);
  const lastSent = useRef('');
  const inFlight = useRef(false);
  const revRef   = useRef(0);

  useEffect(() => {
    if (!enabled || !data) return;
    const serialized = JSON.stringify(data);
    if (serialized === lastSent.current) return;

    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (inFlight.current) {
        // reschedule: another push is already going out
        timer.current = setTimeout(() => {
          lastSent.current = ''; // force resend
        }, delay);
        return;
      }
      inFlight.current = true;
      try {
        revRef.current += 1;
        await sync.push(data, revRef.current);
        lastSent.current = serialized;
      } catch (err) {
        if (onError) onError(err);
      } finally {
        inFlight.current = false;
      }
    }, delay);

    return () => clearTimeout(timer.current);
  }, [data, enabled, delay, onError]);
}

/**
 * One-shot pull of the server workspace. Returns a stable async getter so the
 * caller controls when to use it (typically right after the auth state flips
 * to 'authed').
 */
export async function pullCloudWorkspace() {
  try {
    const { data } = await sync.pull();
    return data || null;
  } catch {
    return null;
  }
}
