import { useEffect, useState } from 'react';
import { usePersistent, useHashRoute, DEFAULT_SETTINGS } from './store.js';
import { stop } from './audio.js';
import Library from './Library.jsx';
import Reader from './Reader.jsx';
import Words from './Words.jsx';
import Settings from './Settings.jsx';

export default function App() {
  const route = useHashRoute();
  const [index, setIndex] = useState(null);
  const [error, setError] = useState(null);
  const [lexicon, setLexicon] = useState({});
  const [settings, setSettings] = usePersistent('settings', DEFAULT_SETTINGS);
  const [saved, setSaved] = usePersistent('saved', {});
  const [finished, setFinished] = usePersistent('finished', {});
  const [offline, setOffline] = usePersistent('offline', {});
  const [flags, setFlags] = usePersistent('flags', { items: [] });
  const [filters, setFilters] = usePersistent('filters', { topic: 'All', level: 'All' });

  useEffect(() => {
    fetch(import.meta.env.BASE_URL + 'content/index.json')
      .then((r) => r.json())
      .then(setIndex)
      .catch(() => setError('Could not load the library. Check your connection and try again.'));
    fetch(import.meta.env.BASE_URL + 'content/lexicon.json')
      .then((r) => r.json())
      .then(setLexicon)
      .catch(() => {});
  }, []);

  // Stop any audio when leaving a page
  useEffect(() => stop, [route.join('/')]);

  if (error) return <div className="center-msg">{error}</div>;
  if (!index) return <div className="center-msg">Loading…</div>;

  const shared = { lexicon, settings, setSettings, saved, setSaved, finished, setFinished, offline, setOffline, flags, setFlags, index };
  const savedCount = Object.keys(saved).length;

  if (route[0] === 's' && route[1]) return <Reader key={route[1]} id={route[1]} {...shared} />;
  if (route[0] === 'words') return <Words {...shared} savedCount={savedCount} />;
  if (route[0] === 'settings') return <Settings {...shared} savedCount={savedCount} />;
  return <Library {...shared} filters={filters} setFilters={setFilters} savedCount={savedCount} />;
}
