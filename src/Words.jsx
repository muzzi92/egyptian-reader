import { useState } from 'react';
import { BottomNav, Icon } from './ui.jsx';
import Forms from './Forms.jsx';
import { play } from './audio.js';

export default function Words({ saved, setSaved, settings, index, savedCount, lexicon }) {
  const [open, setOpen] = useState(null);
  const words = Object.entries(saved).map(([k, w]) => ({ ...w, key: k })).sort((a, b) => b.at - a.at);
  const title = (id) => index.stories.find((s) => s.id === id)?.titleEn;
  const remove = (k) => {
    const next = { ...saved };
    delete next[k];
    setSaved(next);
  };

  return (
    <div className="screen">
      <div className="scroll">
        <header className="lib-header">
          <h1>My words</h1>
          <div className="muted small">{words.length ? `${words.length} saved` : 'Tap any word while reading, then "Save word".'}</div>
        </header>
        <main className="list">
          {words.map((w) => (
            <div key={w.key} className="card word-card">
              <div className="row between top">
                <div className="row gap">
                  <button className="round-btn" aria-label={`Play ${w.fr}`} onClick={() => play(w.audio, w.spoken || w.ar, settings.speed)}>
                    <Icon.play />
                  </button>
                  <div>
                    <div className="word-en">{w.en}</div>
                    <div className="translit">{settings.tr === 'learner' ? w.ln : w.fr}</div>
                  </div>
                </div>
                <div className="ar word-ar" lang="ar" dir="rtl">
                  {w.ar}
                </div>
              </div>
              {w.lexId && lexicon[w.lexId] && open === w.key && <Forms entry={lexicon[w.lexId]} settings={settings} />}
              <div className="row between">
                {w.lexId && lexicon[w.lexId] && (
                  <button className="btn subtle small-text" onClick={() => setOpen(open === w.key ? null : w.key)}>
                    {open === w.key ? 'Hide forms' : 'Show forms'}
                  </button>
                )}
                <a className="small" href={`#/s/${w.storyId}`}>
                  From: {title(w.storyId) || 'a story'}
                </a>
                <button className="icon-btn soft small-btn" aria-label={`Remove ${w.fr}`} onClick={() => remove(w.key)}>
                  <Icon.trash />
                </button>
              </div>
            </div>
          ))}
        </main>
      </div>
      <BottomNav active="words" savedCount={savedCount} />
    </div>
  );
}
