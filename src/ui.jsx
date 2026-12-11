// Small shared pieces: icons, pill buttons, the display options panel, bottom nav

const svg = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export const Icon = {
  back: () => <svg {...svg} width="22" height="22"><path d="M15 18l-6-6 6-6" /></svg>,
  play: () => <svg {...svg} width="14" height="14" fill="currentColor" stroke="none"><path d="M7 4l13 8-13 8z" /></svg>,
  stop: () => <svg {...svg} width="14" height="14" fill="currentColor" stroke="none"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>,
  speaker: () => <svg {...svg}><path d="M11 5L6 9H3v6h3l5 4z" /><path d="M15.5 8.5a5 5 0 010 7" /></svg>,
  bookmark: () => <svg {...svg} width="18" height="18"><path d="M6 3h12v18l-6-4-6 4z" /></svg>,
  book: () => <svg {...svg} width="22" height="22"><path d="M4 5a2 2 0 012-2h5v18H6a2 2 0 01-2-2zM13 3h5a2 2 0 012 2v14a2 2 0 01-2 2h-5z" /></svg>,
  cog: () => <svg {...svg} width="22" height="22"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></svg>,
  close: () => <svg {...svg} width="16" height="16" strokeWidth="2.2"><path d="M6 6l12 12M18 6L6 18" /></svg>,
  flag: () => <svg {...svg} width="16" height="16"><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>,
  download: () => <svg {...svg} width="18" height="18"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>,
  check: () => <svg {...svg} width="16" height="16" strokeWidth="2.5"><path d="M5 12l5 5 9-10" /></svg>,
  trash: () => <svg {...svg} width="18" height="18"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
};

export function Pills({ options, value, onChange, label }) {
  return (
    <div className="pills" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={String(v)} role="radio" aria-checked={value === v} className={'pill' + (value === v ? ' on' : '')} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function DisplayOptions({ settings, setSettings }) {
  const set = (k) => (v) => setSettings({ ...settings, [k]: v });
  return (
    <div className="options">
      <div className="opt">
        <div className="opt-label">English</div>
        <Pills label="English" value={settings.en} onChange={set('en')} options={[['show', 'Show'], ['tap', 'Tap to reveal'], ['off', 'Off']]} />
      </div>
      <div className="opt">
        <div className="opt-label">Transliteration</div>
        <Pills label="Transliteration" value={settings.tr} onChange={set('tr')} options={[['franco', 'Franco (7, 3, 2)'], ['learner', 'Learner (ḥ, ʕ)'], ['off', 'Off']]} />
      </div>
      <div className="opt">
        <div className="opt-label">Arabic text size</div>
        <Pills label="Arabic text size" value={settings.size} onChange={set('size')} options={[['s', 'Small'], ['m', 'Medium'], ['l', 'Large']]} />
      </div>
      <div className="opt">
        <div className="opt-label">Audio speed</div>
        <Pills label="Audio speed" value={settings.speed} onChange={set('speed')} options={[[0.75, 'Slow'], [0.9, 'Relaxed'], [1, 'Normal']]} />
      </div>
    </div>
  );
}

export function BottomNav({ active, savedCount }) {
  const item = (href, key, icon, text) => (
    <a href={href} className={'nav-item' + (active === key ? ' on' : '')} aria-current={active === key ? 'page' : undefined}>
      {icon}
      <span>{text}</span>
    </a>
  );
  return (
    <nav className="bottom-nav">
      {item('#/', 'library', <Icon.book />, 'Library')}
      {item('#/words', 'words', <Icon.bookmark />, savedCount ? `My words (${savedCount})` : 'My words')}
      {item('#/settings', 'settings', <Icon.cog />, 'Settings')}
    </nav>
  );
}
