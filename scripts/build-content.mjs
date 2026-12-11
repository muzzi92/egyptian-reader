// Turns the hand-written files in content/stories into what the app loads (public/content)
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { buildSentence, cleanArabic } from './lib.mjs';
import { loadLexicon, resolveRef } from './lexicon.mjs';

const SRC = 'content/stories';
const OUT = 'public/content';
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const TOPICS = ['Travel', 'Food', 'Facts', 'Daily life', 'Sport', 'Stories'];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/stories`, { recursive: true });

const { lex, tags } = loadLexicon();
const used = new Set();
const index = [];
for (const file of readdirSync(SRC).filter((f) => f.endsWith('.json')).sort()) {
  const raw = JSON.parse(readFileSync(`${SRC}/${file}`, 'utf8'));
  const id = file.replace(/\.json$/, '');
  if (!LEVELS.includes(raw.level)) throw new Error(`${id}: level must be one of ${LEVELS}`);
  if (!TOPICS.includes(raw.topic)) throw new Error(`${id}: topic must be one of ${TOPICS}`);
  const sentences = raw.sentences.map((s, i) => {
    const built = buildSentence(s, i, id);
    built.words.forEach((w, j) => {
      // a 5th item on the word overrides the shared tag for that spelling
      const ref = s.w[j][4] || tags[w.clean];
      if (ref) {
        w.lex = resolveRef(ref, lex, `${id} sentence ${i} word ${j}`);
        used.add(w.lex.id);
      }
    });
    return built;
  });
  const wordCount = sentences.reduce((n, s) => n + s.words.length, 0);
  const minutes = Math.max(1, Math.round(wordCount / 35));
  const meta = { id, titleAr: raw.titleAr, titleEn: raw.titleEn, kind: raw.kind, topic: raw.topic, level: raw.level, order: raw.order ?? 999, wordCount, minutes };
  writeFileSync(`${OUT}/stories/${id}.json`, JSON.stringify({ ...meta, sentences }));
  index.push(meta);
}
index.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
writeFileSync(`${OUT}/lexicon.json`, JSON.stringify(lex));
const unused = Object.keys(lex).filter((k) => !used.has(k));
if (unused.length) console.log(`Dictionary words not used in any story: ${unused.join(', ')}`);
writeFileSync(`${OUT}/index.json`, JSON.stringify({ topics: TOPICS, levels: LEVELS, stories: index }));
console.log(`Built ${index.length} stories, ${index.reduce((n, s) => n + s.wordCount, 0)} words, ${Object.keys(lex).length} dictionary words`);
