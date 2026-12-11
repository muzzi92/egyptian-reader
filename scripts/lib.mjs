import { createHash } from 'node:crypto';
import { phoneticSentence, phoneticWord } from './phonetic.mjs';

// Arabic letters only (no punctuation, no tatweel), used for word lookup + audio keys
export const cleanArabic = (s) => s.replace(/[^ء-ي٠-٩ٱ-ۓ]/g, '');

// Changing the voice changes every audio file name, so all clips are regenerated with the new voice
export const VOICE = 'ar-EG-ShakirNeural';
// Sentences are voiced by Gemini (chosen by ear); changing this tag re-records them all
export const GEMINI_TAG = 'gemini-2.5-flash-preview-tts|Orus|cairo-v1';

export const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);

const TRAIL = { '،': ',', '.': '.', '؟': '?', '?': '?', '!': '!', ':': ':', '"': '"', '؛': ';', '»': '"' };
const LEAD = { '"': '"', '«': '"' };

// carry punctuation from the Arabic token onto its transliteration
export function punctuate(arToken, translit) {
  let pre = '';
  let post = '';
  for (const ch of arToken) { if (LEAD[ch]) pre += LEAD[ch]; else break; }
  for (const ch of [...arToken].reverse()) { if (TRAIL[ch]) post = TRAIL[ch] + post; else break; }
  return pre + translit + post;
}

export function buildSentence(s, sIdx, storyId) {
  if (!s.en || !Array.isArray(s.w) || !s.w.length) throw new Error(`${storyId} sentence ${sIdx}: needs en and w`);
  s.w.forEach((w, i) => {
    if (!Array.isArray(w) || w.length < 4 || w.length > 5 || w.some((x) => typeof x !== 'string' || !x.trim()))
      throw new Error(`${storyId} sentence ${sIdx} word ${i}: expected [ar, franco, learner, english] (+ optional dictionary link), got ${JSON.stringify(w)}`);
    if (!cleanArabic(w[0])) throw new Error(`${storyId} sentence ${sIdx} word ${i}: no Arabic letters in "${w[0]}"`);
  });
  const ar = s.w.map((w) => w[0]).join(' ');
  let fr = s.w.map((w) => punctuate(w[0], w[1])).join(' ');
  fr = fr.replace(/^("?)([a-z])/, (m, q, c) => q + c.toUpperCase());
  const ln = s.w.map((w) => punctuate(w[0], w[2])).join(' ');
  const words = s.w.map(([a, f, l, e]) => ({ ar: a, clean: cleanArabic(a), fr: f, ln: l, en: e }));
  // Main sentence audio: Gemini reading the normal spelling in a Cairo accent
  const geminiText = ar.replace(/["«»]/g, '');
  // Backup sentence audio (and all single words): the Microsoft voice, which reads normal
  // spelling with Standard Arabic rules, so it gets the sentence spelled the way it sounds
  const audioText = phoneticSentence(words);
  return {
    ar, fr, ln, en: s.en,
    audio: `s/${hash(GEMINI_TAG + geminiText)}.mp3`,
    geminiText,
    audioAlt: `s/${hash(VOICE + audioText)}.mp3`,
    audioText,
    words: words.map((w) => {
      const spoken = w.ln.split(/\s+/).map(phoneticWord).join(' ').replace(/^وِي /, 'وِ');
      return { ...w, spoken, audio: `w/${hash(VOICE + spoken)}.mp3` };
    })
  };
}
