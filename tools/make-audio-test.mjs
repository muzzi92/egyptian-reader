// Builds a small listening test comparing spellings and voices (public/audio-test)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { phoneticSentence } from '../scripts/phonetic.mjs';
const pick = [['01-el-ahwa', 0], ['01-el-ahwa', 3], ['04-koshari', 0]];
const items = [];
let html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voice test</title><style>body{font-family:system-ui;max-width:640px;margin:24px auto;padding:0 16px}audio{width:100%}h2{font-size:17px;margin-top:28px}p{margin:4px 0}.ar{font-size:22px;direction:rtl;text-align:right}</style><h1>Which sounds most Egyptian?</h1>';
pick.forEach(([id, n], i) => {
  const s = JSON.parse(readFileSync(`public/content/stories/${id}.json`, 'utf8')).sentences[n];
  const phon = phoneticSentence(s.words);
  const variants = [
    ['A', 'normal spelling, female voice', s.audioText, 'ar-EG-SalmaNeural'],
    ['B', 'pronunciation spelling, female voice', phon, 'ar-EG-SalmaNeural'],
    ['C', 'pronunciation spelling, male voice', phon, 'ar-EG-ShakirNeural']
  ];
  html += `<h2>Sentence ${i + 1}</h2><p class="ar">${s.ar}</p><p><i>${s.ln}</i></p><p>${s.en}</p>`;
  for (const [k, label, text, voice] of variants) {
    const file = `${i + 1}${k}.mp3`;
    items.push({ file, text, voice });
    html += `<p><b>${k}</b>: ${label}</p><audio controls preload="none" src="${file}"></audio>`;
  }
});
mkdirSync('public/audio-test', { recursive: true });
writeFileSync('public/audio-test/index.html', html);
writeFileSync('content/audio-test.json', JSON.stringify(items, null, 1));
console.log(items.map((x) => x.file + ' ' + x.voice + ' ' + x.text).join('\n'));
