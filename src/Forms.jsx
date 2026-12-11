import { useState } from 'react';
import { Icon } from './ui.jsx';
import { play } from './audio.js';

const BASE_CODE = { verb: 'past.3m', noun: 'sg', adjective: 'm' };

export function baseForm(entry) {
  for (const g of entry.groups) for (const f of g.forms) if (f.code === BASE_CODE[entry.type]) return f;
  return entry.groups[0].forms[0];
}

export function findForm(entry, code) {
  for (const g of entry.groups) for (const f of g.forms) if (f.code === code) return { group: g, form: f };
  return null;
}

const TYPE_LABEL = { verb: 'verb', noun: 'noun', adjective: 'adjective' };

// Table of all forms of a dictionary word, with the one used in the story highlighted
export default function Forms({ entry, highlight, settings }) {
  const start = Math.max(0, entry.groups.findIndex((g) => g.forms.some((f) => f.code === highlight)));
  const [tab, setTab] = useState(start);
  const group = entry.groups[tab] || entry.groups[0];
  const tr = (f) => (settings.tr === 'learner' ? f.ln : f.fr);

  return (
    <div className="forms">
      <div className="forms-head">
        <span className="eyebrow">{TYPE_LABEL[entry.type]} · {entry.en}</span>
        {entry.note && <span className="muted small">{entry.note}</span>}
      </div>
      {entry.groups.length > 1 && (
        <div className="forms-tabs" role="tablist">
          {entry.groups.map((g, i) => (
            <button key={g.name} role="tab" aria-selected={i === tab} className={'pill' + (i === tab ? ' on' : '')} onClick={() => setTab(i)}>
              {g.name}
            </button>
          ))}
        </div>
      )}
      <div className="forms-table">
        {group.forms.map((f) => (
          <button key={f.code} className={'form-row' + (f.code === highlight ? ' here' : '')} onClick={() => play(f.audio, f.spoken, settings.speed)} aria-label={`Play ${f.ln}`}>
            <span className="form-label">{f.label}</span>
            <span className="form-tr">{tr(f)}</span>
            <span className="ar form-ar" lang="ar" dir="rtl">{f.ar}</span>
            <span className="form-play"><Icon.speaker /></span>
          </button>
        ))}
      </div>
      {entry.tip && <div className="muted small">{entry.tip}</div>}
    </div>
  );
}
