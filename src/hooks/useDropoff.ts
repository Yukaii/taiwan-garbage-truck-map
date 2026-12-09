import { useEffect, useState } from 'react';
import { DROPOFF_URL, parseDropoffSites, type DropoffSite } from '../utils/dropoff';

const STORAGE_KEY = 'layers.dropoff';
/** `?dropoff=1` (links from the static /dropoff/ pages) shows the layer for this visit without saving it. */
export const DROPOFF_URL_PARAM = 'dropoff';

// localStorage access lives outside the hook: React Compiler can't analyze try/catch around value blocks
function readSetting(): boolean {
  if (new URLSearchParams(window.location.search).get(DROPOFF_URL_PARAM) === '1') return true;
  try {
    // On unless the visitor turned it off: few points, and they answer the app's own question
    // (where can my garbage go), unlike street bins, which don't take household waste
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function writeSetting(shown: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, shown ? 'on' : 'off');
  } catch {
    // Private mode: the choice just isn't remembered
  }
}

/** The visitor's own choice replaces a `?dropoff=1` deep link, so a shared URL matches what they chose. */
function clearUrlParam() {
  const params = new URLSearchParams(window.location.search);
  if (!params.has(DROPOFF_URL_PARAM)) return;
  params.delete(DROPOFF_URL_PARAM);
  const query = params.toString();
  window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
}

/** Whether the drop-off layer is shown: on by default, the visitor's choice remembered per device. */
export function useDropoffSetting(): [boolean, (shown: boolean) => void] {
  const [shown, setShown] = useState(readSetting);
  const update = (next: boolean) => {
    setShown(next);
    writeSetting(next);
    clearUrlParam();
  };
  return [shown, update];
}

/**
 * Drop-off points, fetched the first time `enabled` is true (Taipei is in view and the layer is on)
 * and kept afterwards. A missing file (before the data branch has it) or a network error leaves the
 * list empty, which the map shows as no points.
 */
export function useDropoffSites(enabled: boolean): DropoffSite[] {
  const [sites, setSites] = useState<DropoffSite[] | null>(null);
  const [requested, setRequested] = useState(false);
  if (enabled && !requested) setRequested(true);

  useEffect(() => {
    if (!requested) return;
    let cancelled = false;
    fetch(DROPOFF_URL)
      .then(res => (res.ok ? res.json() : []))
      .then(rows => !cancelled && setSites(parseDropoffSites(Array.isArray(rows) ? rows : [])))
      .catch(() => !cancelled && setSites([]));
    return () => {
      cancelled = true;
    };
  }, [requested]);

  return sites ?? [];
}
