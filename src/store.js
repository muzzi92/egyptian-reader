import { useEffect, useState } from 'react';

const PREFIX = 'masry:';

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

// State that survives closing the app (kept on this phone only)
export function usePersistent(key, fallback) {
  const [value, setValue] = useState(() => load(key, fallback));
  useEffect(() => {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {}
  }, [key, value]);
  return [value, setValue];
}

export const DEFAULT_SETTINGS = { en: 'tap', tr: 'franco', size: 'm', speed: 1 };

export function useHashRoute() {
  const read = () => (window.location.hash.replace(/^#\/?/, '') || '').split('/');
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const go = (path) => {
  window.location.hash = '/' + path;
};
