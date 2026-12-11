// One shared <audio> element: iOS only lets a page play sound from an element
// the user has already started by tapping, so we reuse it for everything.
const BASE = import.meta.env.BASE_URL + 'audio/';
const el = typeof Audio !== 'undefined' ? new Audio() : null;
let token = 0;

function pickVoice() {
  try {
    const vs = window.speechSynthesis.getVoices();
    return vs.find((v) => v.lang === 'ar-EG') || vs.find((v) => (v.lang || '').startsWith('ar'));
  } catch {
    return null;
  }
}

// Backup when an Azure clip isn't there yet: the phone's own Arabic voice
function speakFallback(text, rate) {
  return new Promise((resolve) => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ar-EG';
      u.rate = 0.9 * rate;
      const v = pickVoice();
      if (v) u.voice = v;
      u.onend = () => resolve(true);
      u.onerror = () => resolve(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {
      resolve(false);
    }
  });
}

export function stop() {
  token++;
  if (el) {
    el.onended = el.onerror = null;
    el.pause();
  }
  try {
    window.speechSynthesis.cancel();
  } catch {}
}

// Resolves true when the clip finished normally, false if stopped or failed.
// altPath is tried if the main clip isn't there yet, then the device's own voice.
export function play(path, text, rate = 1, altPath = null) {
  stop();
  const my = token;
  return playOne(path, text, rate, altPath, my);
}

function playOne(path, text, rate, altPath, my) {
  return new Promise((resolve) => {
    if (!el) return resolve(false);
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      resolve(ok && my === token);
    };
    const fail = () => {
      if (settled || my !== token) return finish(false);
      settled = true;
      el.onended = el.onerror = null;
      if (altPath) playOne(altPath, text, rate, null, my).then(resolve);
      else speakFallback(text, rate).then((ok) => resolve(ok && my === token));
    };
    el.onended = () => finish(true);
    el.onerror = fail;
    el.src = BASE + path;
    el.defaultPlaybackRate = rate;
    el.playbackRate = rate;
    el.play().catch((err) => {
      if (err && err.name === 'AbortError') return;
      fail();
    });
  });
}

// Fetch every clip of a story so the service worker keeps them for offline use
export async function downloadStory(story) {
  const paths = new Set();
  for (const s of story.sentences) {
    paths.add(s.audio);
    paths.add(s.audioAlt);
    for (const w of s.words) paths.add(w.audio);
  }
  let ok = 0;
  await Promise.all(
    [...paths].map(async (p) => {
      try {
        const r = await fetch(BASE + p);
        if (r.ok) {
          await r.arrayBuffer();
          ok++;
        }
      } catch {}
    })
  );
  return { ok, total: paths.size };
}
