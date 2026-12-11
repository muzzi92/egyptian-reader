// Creates any missing audio clips with Azure's Egyptian Arabic voice.
// Needs AZURE_SPEECH_KEY and AZURE_SPEECH_REGION. Run `npm run content` first.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { VOICE } from './lib.mjs';

const KEY = process.env.AZURE_SPEECH_KEY;
const REGION = process.env.AZURE_SPEECH_REGION;
const OUT = 'public/audio';
if (!KEY || !REGION) {
  console.log('AZURE_SPEECH_KEY / AZURE_SPEECH_REGION not set: skipping audio (the app will fall back to the phone voice).');
  process.exit(0);
}
mkdirSync(`${OUT}/s`, { recursive: true });
mkdirSync(`${OUT}/w`, { recursive: true });

const jobs = new Map();
for (const f of readdirSync('public/content/stories')) {
  const story = JSON.parse(readFileSync(`public/content/stories/${f}`, 'utf8'));
  for (const s of story.sentences) {
    jobs.set(s.audioAlt, s.audioText);
    for (const w of s.words) jobs.set(w.audio, w.spoken);
  }
}
if (existsSync('public/content/lexicon.json')) {
  for (const entry of Object.values(JSON.parse(readFileSync('public/content/lexicon.json', 'utf8'))))
    for (const g of entry.groups) for (const f of g.forms) jobs.set(f.audio, f.spoken);
}
const todo = [...jobs].filter(([path]) => !existsSync(`${OUT}/${path}`));
console.log(`${jobs.size} clips needed, ${todo.length} missing`);

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let chars = 0;

async function synth(text) {
  const ssml = `<speak version="1.0" xml:lang="ar-EG"><voice name="${VOICE}">${esc(text)}</voice></speak>`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://${REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': KEY,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        'User-Agent': 'egyptian-reader'
      },
      body: ssml
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if ((res.status === 429 || res.status >= 500) && attempt < 6) { await sleep(2000 * attempt); continue; }
    throw new Error(`Azure TTS failed (${res.status}): ${await res.text()}`);
  }
}

let done = 0;
async function worker() {
  while (todo.length) {
    const [path, text] = todo.shift();
    writeFileSync(`${OUT}/${path}`, await synth(text));
    chars += text.length;
    if (++done % 25 === 0) console.log(`  ${done} done`);
  }
}
await Promise.all([worker(), worker(), worker()]);
console.log(`Generated ${done} clips (~${chars} characters of the free 500,000/month).`);
