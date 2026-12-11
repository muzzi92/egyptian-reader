// The shared dictionary of word forms (content/lexicon) and how story words link to it.
import { readFileSync, existsSync } from 'node:fs';
import { cleanArabic, hash, VOICE } from './lib.mjs';
import { phoneticWord } from './phonetic.mjs';

const PERSONS = [
  ['1s', 'ana', 'I'], ['2m', 'inta', 'you (m)'], ['2f', 'inti', 'you (f)'], ['3m', 'huwwa', 'he'],
  ['3f', 'hiyya', 'she'], ['1p', 'iḥna', 'we'], ['2p', 'intu', 'you (pl)'], ['3p', 'humma', 'they']
];
const IMP = [['m', 'to a man'], ['f', 'to a woman'], ['p', 'to a group']];

// Franco-Arabic from the learner transliteration
export function learnerToFranco(ln) {
  const map = { ʔ: '2', ʕ: '3', ḥ: '7', x: '5', ġ: 'gh', š: 'sh', ṣ: 's', ḍ: 'd', ṭ: 't', ẓ: 'z', ā: 'a', ī: 'ee', ū: 'oo', ē: 'ei', ō: 'o', i: 'e', u: 'o' };
  // a final -i is usually typed as i (betroo7i), not e
  return ln.normalize('NFC').split(/(\s+)/).map((w) => [...w].map((c, i, a) => (c === 'i' && i === a.length - 1 && a.length > 1 ? 'i' : map[c] ?? c)).join('')).join('');
}

function form(code, label, value, where) {
  if (typeof value !== 'string' || !value.includes('|')) throw new Error(`${where}: form ${code} should be "arabic|learner", got ${JSON.stringify(value)}`);
  const [ar, ln] = value.split('|').map((x) => x.trim());
  const spoken = ln.split(/\s+/).map(phoneticWord).join(' ');
  return { code, label, ar, ln, fr: learnerToFranco(ln), audio: `w/${hash(VOICE + spoken)}.mp3`, spoken };
}

function load(name) {
  const p = `content/lexicon/${name}.json`;
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {};
}

export function loadLexicon() {
  const lex = {};
  for (const [id, v] of Object.entries(load('verbs'))) {
    const where = `verb ${id}`;
    if (v.past?.length !== 8 || v.pres?.length !== 8) throw new Error(`${where}: needs 8 past and 8 present forms`);
    const groups = [
      { name: 'Past', forms: v.past.map((x, i) => form('past.' + PERSONS[i][0], `${PERSONS[i][1]} · ${PERSONS[i][2]}`, x, where)) },
      { name: 'Present', forms: v.pres.map((x, i) => form('pres.' + PERSONS[i][0], `${PERSONS[i][1]} · ${PERSONS[i][2]}`, x, where)) }
    ];
    if (v.imp) {
      if (v.imp.length !== 3) throw new Error(`${where}: needs 3 command forms`);
      groups.push({ name: 'Command', forms: v.imp.map((x, i) => form('imp.' + IMP[i][0], IMP[i][1], x, where)) });
    }
    lex[id] = { id, type: 'verb', en: v.en, note: v.note || '', groups, tip: 'Future: put ha- in front of the present without b- (biyrūḥ → hayrūḥ).' };
  }
  for (const [id, v] of Object.entries(load('nouns'))) {
    const where = `noun ${id}`;
    const forms = [['sg', 'one', v.sg], ['du', 'two', v.du], ['pl', 'more', v.pl]].filter((f) => f[2]).map(([c, l, x]) => form(c, l, x, where));
    lex[id] = { id, type: 'noun', en: v.en, note: v.note || '', groups: [{ name: 'Forms', forms }] };
  }
  for (const [id, v] of Object.entries(load('adjectives'))) {
    const where = `adjective ${id}`;
    const forms = [['m', 'masculine', v.m], ['f', 'feminine', v.f], ['pl', 'plural', v.pl]].filter((f) => f[2]).map(([c, l, x]) => form(c, l, x, where));
    lex[id] = { id, type: 'adjective', en: v.en, note: v.note || '', groups: [{ name: 'Forms', forms }] };
  }
  const tags = {};
  for (const [k, v] of Object.entries(load('tags'))) tags[cleanArabic(k)] = v;
  return { lex, tags };
}

// "id@code|note" → { id, code, note }, checked against the lexicon
export function resolveRef(ref, lex, where) {
  const [main, ...rest] = ref.split('|');
  const [id, code] = main.split('@').map((x) => x.trim());
  const entry = lex[id];
  if (!entry) throw new Error(`${where}: unknown dictionary word "${id}"`);
  if (!entry.groups.some((g) => g.forms.some((f) => f.code === code))) throw new Error(`${where}: "${id}" has no form "${code}"`);
  return { id, code, note: rest.join('|').trim() };
}
