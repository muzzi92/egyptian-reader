import { useEffect, useRef, useState } from 'react';
import { DisplayOptions, Icon } from './ui.jsx';
import Forms, { baseForm, findForm } from './Forms.jsx';
import { play, stop, downloadStory } from './audio.js';
import { go } from './store.js';

const SIZES = { s: 22, m: 26, l: 31 };

export default function Reader({ id, index, lexicon, settings, setSettings, saved, setSaved, finished, setFinished, offline, setOffline, flags, setFlags }) {
  const [story, setStory] = useState(null);
  const [failed, setFailed] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [revealed, setRevealed] = useState({});
  const [sel, setSel] = useState(null); // {s, w}
  const [playing, setPlaying] = useState(-1);
  const [flagging, setFlagging] = useState(null); // sentence index
  const [note, setNote] = useState('');
  const [dl, setDl] = useState(null); // download status text
  const playingRef = useRef(false);
  const cardRefs = useRef([]);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}content/stories/${id}.json`)
      .then((r) => r.json())
      .then(setStory)
      .catch(() => setFailed(true));
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => () => { playingRef.current = false; }, []);

  if (failed) return <div className="center-msg">This story isn't available offline yet. <a href="#/">Back to library</a></div>;
  if (!story) return <div className="center-msg">Loading…</div>;

  const rate = settings.speed;
  const pos = index.stories.findIndex((s) => s.id === id);
  const next = index.stories[pos + 1];

  const stopAll = () => {
    playingRef.current = false;
    stop();
    setPlaying(-1);
  };

  const playSentence = async (i) => {
    playingRef.current = false;
    setPlaying(i);
    const s = story.sentences[i];
    await play(s.audio, s.geminiText, rate, s.audioAlt);
    setPlaying((p) => (p === i ? -1 : p));
  };

  const playFrom = async (start) => {
    playingRef.current = true;
    for (let i = start; i < story.sentences.length; i++) {
      if (!playingRef.current) return;
      setPlaying(i);
      cardRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const s = story.sentences[i];
      const ok = await play(s.audio, s.geminiText, rate, s.audioAlt);
      if (!ok || !playingRef.current) return;
    }
    playingRef.current = false;
    setPlaying(-1);
  };

  const word = sel ? story.sentences[sel.s].words[sel.w] : null;
  const entry = word?.lex ? lexicon[word.lex.id] : null;
  const here = entry ? findForm(entry, word.lex.code) : null;
  // Saving any form of a dictionary word saves the word itself
  const saveKey = word ? (entry ? 'lex:' + entry.id : word.clean) : null;
  const isSaved = word && !!saved[saveKey];
  const toggleSave = () => {
    const next = { ...saved };
    if (next[saveKey]) delete next[saveKey];
    else {
      const b = entry ? baseForm(entry) : null;
      next[saveKey] = b
        ? { key: saveKey, lexId: entry.id, ar: b.ar, spoken: b.spoken, fr: b.fr, ln: b.ln, en: entry.en, audio: b.audio, storyId: id, sentence: story.sentences[sel.s].ar, at: Date.now() }
        : { key: saveKey, ar: word.clean, spoken: word.spoken, fr: word.fr, ln: word.ln, en: word.en, audio: word.audio, storyId: id, sentence: story.sentences[sel.s].ar, at: Date.now() };
    }
    setSaved(next);
  };

  const saveFlag = () => {
    const s = story.sentences[flagging];
    setFlags({ items: [...flags.items, { storyId: id, sentence: flagging + 1, ar: s.ar, note: note.trim(), at: Date.now() }] });
    setFlagging(null);
    setNote('');
  };

  const download = async () => {
    setDl('Downloading…');
    const { ok, total } = await downloadStory(story);
    if (ok === total) {
      setOffline({ ...offline, [id]: true });
      setDl(null);
    } else if (ok === 0) setDl('Audio not generated yet');
    else setDl(`${ok} of ${total} clips saved`);
  };

  const arStyle = { fontSize: SIZES[settings.size] + 'px' };

  return (
    <div className="screen reader">
      <header className="topbar">
        <a href="#/" className="icon-btn" aria-label="Back to library">
          <Icon.back />
        </a>
        <div className="topbar-title">
          <div className="title">{story.titleEn}</div>
          <div className="muted small">
            {story.kind} · {story.topic} · {story.level}
          </div>
        </div>
        <button className={'icon-btn aa' + (showOptions ? ' on' : '')} aria-label="Display settings" aria-expanded={showOptions} onClick={() => setShowOptions(!showOptions)}>
          Aa
        </button>
      </header>
      {showOptions && (
        <div className="options-panel">
          <DisplayOptions settings={settings} setSettings={(s) => { setSettings(s); setRevealed({}); }} />
        </div>
      )}

      <main className="scroll reader-body">
        <h1 className="ar story-h1" lang="ar" dir="rtl">
          {story.titleAr}
        </h1>
        {story.sentences.map((s, i) => {
          const enShown = settings.en === 'show' || (settings.en === 'tap' && revealed[i]);
          return (
            <div key={i} ref={(el) => (cardRefs.current[i] = el)} className={'card sentence' + (playing === i ? ' playing' : '')}>
              <div className="row top">
                <button className="round-btn" aria-label={playing === i ? 'Stop' : 'Play this sentence'} onClick={() => (playing === i ? stopAll() : playSentence(i))}>
                  {playing === i ? <Icon.stop /> : <Icon.play />}
                </button>
                <p className="ar sentence-ar" lang="ar" dir="rtl" style={arStyle}>
                  {s.words.map((w, j) => {
                    const on = sel && sel.s === i && sel.w === j;
                    return (
                      <span key={j}>
                        <button
                          className={'word' + (on ? ' on' : (saved[w.clean] || (w.lex && saved['lex:' + w.lex.id])) ? ' saved' : '')}
                          onClick={() => {
                            setSel({ s: i, w: j });
                            playingRef.current = false;
                            setPlaying(-1);
                            play(w.audio, w.spoken, rate);
                          }}
                        >
                          {w.ar}
                        </button>{' '}
                      </span>
                    );
                  })}
                </p>
              </div>
              {settings.tr !== 'off' && <p className="translit">{settings.tr === 'learner' ? s.ln : s.fr}</p>}
              {enShown && <p className="english">{s.en}</p>}
              {settings.en === 'tap' && !revealed[i] && (
                <button className="english blurred" aria-label="Reveal English translation" onClick={() => setRevealed({ ...revealed, [i]: true })}>
                  {s.en}
                </button>
              )}
              <button className="flag-btn" aria-label={`Report a problem with sentence ${i + 1}`} onClick={() => setFlagging(i)}>
                <Icon.flag />
              </button>
            </div>
          );
        })}

        <div className="end-box">
          {finished[id] ? (
            <div className="done big">
              <Icon.check /> Finished
            </div>
          ) : (
            <button className="btn primary" onClick={() => setFinished({ ...finished, [id]: true })}>
              Mark as finished
            </button>
          )}
          {next && (
            <button className="btn" onClick={() => go(`s/${next.id}`)}>
              Next: {next.titleEn}
            </button>
          )}
          <button className="btn subtle" onClick={download} disabled={offline[id] || dl === 'Downloading…'}>
            <Icon.download /> {offline[id] ? 'Audio saved for offline' : dl || 'Save audio for offline'}
          </button>
        </div>
      </main>

      <div className="playbar">
        <button className="btn primary grow" onClick={() => (playing >= 0 ? stopAll() : playFrom(0))}>
          {playing >= 0 ? <Icon.stop /> : <Icon.play />} {playing >= 0 ? 'Stop' : 'Read whole page'}
        </button>
      </div>

      {word && (
        <div className="sheet word-sheet" role="dialog" aria-label="Word details">
          <div className="row between top">
            <button className="icon-btn soft" aria-label="Close" onClick={() => setSel(null)}>
              <Icon.close />
            </button>
            <div className="ar sheet-word" lang="ar" dir="rtl">
              {word.clean}
            </div>
          </div>
          <div className="sheet-translit">
            <div>
              <span className="muted small">Franco </span>
              <b>{word.fr}</b>
            </div>
            <div>
              <span className="muted small">Learner </span>
              <b>{word.ln}</b>
            </div>
          </div>
          <div className="sheet-en">{word.en}</div>
          {here && (
            <div className="here-note">
              Here: <b>{here.group.name === 'Forms' ? here.form.label : `${here.group.name.toLowerCase()}, ${here.form.label}`}</b>
              {word.lex.note && <span> · {word.lex.note}</span>}
            </div>
          )}
          {entry && <Forms key={entry.id + word.lex.code} entry={entry} highlight={word.lex.code} settings={settings} />}
          <div className="row gap">
            <button className="btn grow" onClick={() => play(word.audio, word.spoken, rate)}>
              <Icon.speaker /> Listen
            </button>
            <button className={'btn grow ' + (isSaved ? 'saved' : 'primary')} onClick={toggleSave}>
              <Icon.bookmark /> {isSaved ? 'Saved' : 'Save word'}
            </button>
          </div>
        </div>
      )}

      {flagging !== null && (
        <div className="sheet" role="dialog" aria-label="Report a problem">
          <div className="row between top">
            <b>Something wrong with sentence {flagging + 1}?</b>
            <button className="icon-btn soft" aria-label="Close" onClick={() => setFlagging(null)}>
              <Icon.close />
            </button>
          </div>
          <label className="muted small" htmlFor="flag-note">
            What's off? (e.g. "a native speaker would say …", "translation wrong", "audio sounds odd")
          </label>
          <textarea id="flag-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn primary" onClick={saveFlag}>
            Save report
          </button>
          <div className="muted small">Your reports are collected under Settings, ready to send to Claude.</div>
        </div>
      )}
    </div>
  );
}
