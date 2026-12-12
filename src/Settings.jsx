import { useState } from 'react';
import { BottomNav, DisplayOptions } from './ui.jsx';

export default function Settings({ settings, setSettings, flags, setFlags, index, savedCount }) {
  const [copied, setCopied] = useState(false);
  const items = flags.items;
  const title = (id) => index.stories.find((s) => s.id === id)?.titleEn || id;

  const text =
    'Corrections for Masry Reader:\n\n' +
    items.map((f, i) => `${i + 1}. [${f.storyId}] sentence ${f.sentence}: ${f.ar}\n   Note: ${f.note || '(no note)'}`).join('\n');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.getSelection()?.selectAllChildren(document.getElementById('flag-text'));
    }
  };

  return (
    <div className="screen">
      <div className="scroll">
        <header className="lib-header">
          <h1>Settings</h1>
        </header>
        <main className="list">
          <section className="card">
            <h2>Reading</h2>
            <DisplayOptions settings={settings} setSettings={setSettings} />
          </section>

          <section className="card">
            <h2>Reported problems ({items.length})</h2>
            {items.length === 0 ? (
              <p className="muted small">Tap the flag on any sentence to report a mistake. They collect here so you can send them to Muzzi in one go.</p>
            ) : (
              <>
                <ul className="flag-list" id="flag-text">
                  {items.map((f, i) => (
                    <li key={i}>
                      <div className="small muted">
                        {title(f.storyId)} · sentence {f.sentence}
                      </div>
                      <div className="ar" lang="ar" dir="rtl">
                        {f.ar}
                      </div>
                      {f.note && <div className="small">{f.note}</div>}
                    </li>
                  ))}
                </ul>
                <div className="row gap">
                  <button className="btn primary grow" onClick={copy}>
                    {copied ? 'Copied!' : 'Copy all reports'}
                  </button>
                  <button className="btn" onClick={() => window.confirm('Clear all reports?') && setFlags({ items: [] })}>
                    Clear
                  </button>
                </div>
                <p className="muted small">Paste them into a message to Muzzi, then clear them once they're fixed.</p>
              </>
            )}
          </section>

          <section className="card">
            <h2>About</h2>
            <p className="muted small">
              This educational app was built by Muzzi Aldean and is not for commercial use. Please reach out to Muzzi if you have any questions or feedback.
            </p>
            <p className="muted small">Your settings, saved words and reports are stored on this phone only.
            </p>
          </section>
        </main>
      </div>
      <BottomNav active="settings" savedCount={savedCount} />
    </div>
  );
}
