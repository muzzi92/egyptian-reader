// Turns the learner transliteration (exact Egyptian pronunciation) back into
// fully-vowelled Arabic script spelled the way it sounds, e.g. il-ʔahwa → إِلْأَهْوَ.
// Text-to-speech reads this far more like Egyptian than the normal spelling,
// which it tends to read with Standard Arabic rules (al-qahwa).
const C = { b: 'ب', t: 'ت', g: 'ج', ḥ: 'ح', x: 'خ', d: 'د', r: 'ر', z: 'ز', s: 'س', š: 'ش', ṣ: 'ص', ḍ: 'ض', ṭ: 'ط', ẓ: 'ظ', ʕ: 'ع', ġ: 'غ', f: 'ف', q: 'ق', k: 'ك', l: 'ل', m: 'م', n: 'ن', h: 'ه', w: 'و', y: 'ي', ʔ: 'ء', j: 'ج', v: 'ف', p: 'ب' };
const SHORT = { a: 'َ', i: 'ِ', u: 'ُ', e: 'ِ', o: 'ُ' };
// ē and ō get no vowel mark: the Egyptian voice then says bēt / yōm rather than bayt / yawm
const LONG = { ā: '\u064Eا', ī: '\u0650ي', ū: '\u064Fو', ē: 'ي', ō: 'و' };
// a short vowel at the very end is written as a letter, as Egyptians do (illi → إِلِّي), or the voice drops it
const FINAL = { a: '\u064Eا', i: '\u0650ي', u: '\u064Fو', e: '\u0650ي', o: '\u064Fو' };
const SEAT = { a: 'أ', ā: 'أ', i: 'ئ', ī: 'ئ', e: 'ئ', u: 'ؤ', ū: 'ؤ', o: 'ؤ' };
const SUKUN = 'ْ', SHADDA = 'ّ';
const INITIAL = { a: 'أَ', i: 'إِ', u: 'أُ', e: 'إِ', o: 'أُ', ā: 'آ', ī: 'إِي', ū: 'أُو', ē: 'إِي', ō: 'أُو' };

export function phoneticWord(word) {
  const s = word.toLowerCase().normalize('NFC').replace(/[-'’]/g, '');
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (i === 0 && INITIAL[ch]) { out += INITIAL[ch]; continue; }
    if (C[ch]) {
      let letter = C[ch];
      if (ch === 'ʔ') {
        const v = s[i + 1];
        if (i === 0 && v === 'ā') { out += 'آ'; i++; continue; }
        if (i === 0) letter = v === 'i' || v === 'ī' || v === 'e' ? 'إ' : 'أ';
        else if (i === s.length - 1) letter = 'ء';
        else letter = SEAT[v] || SEAT[s[i - 1]] || 'ء';
      }
      out += letter;
      if (s[i + 1] === ch) { out += SHADDA; i++; }
      const v = s[i + 1];
      if (SHORT[v] && i + 2 === s.length) { out += FINAL[v]; i++; }
      else if (SHORT[v]) { out += SHORT[v]; i++; }
      else if (LONG[v]) { out += LONG[v]; i++; }
      else if (i + 1 < s.length) out += SUKUN;
      continue;
    }
    if (SHORT[ch]) out += 'ا';           // stray vowel after a vowel
    else if (LONG[ch]) out += LONG[ch].slice(1);
  }
  return out;
}

const PUNCT = { '،': '،', '.': '.', '؟': '؟', '?': '؟', '!': '!', ':': '،', ',': '،' };
// sentence: built sentence object (words with ar + ln)
export function phoneticSentence(words) {
  const parts = words.map((w) => {
      const tail = [...w.ar].reverse().find((c) => PUNCT[c]);
      const spoken = w.ln.split(/\s+/).map(phoneticWord).join(' ');
      return spoken + (tail && /[،.؟?!:]$/.test(w.ar.replace(/[«»"]/g, '')) ? PUNCT[tail] : '');
  });
  // "wi" (and) is attached to the next word, as in normal spelling: وِبَعْدين
  return parts.join(' ').replace(/(^|\s)وِي /g, '$1وِ').replace(/(^|\s)وِي(?=[^\s])/g, '$1وِي');
}
