#!/usr/bin/env node
// Vérification du contenu pédagogique avant publication.
//
//   npm run check:content              affiche le rapport (code de sortie 0)
//   npm run check:content -- --strict  échoue (code 1) s'il reste quelque chose à valider
//
// Signale : les éléments sans licence ou dont la licence n'est pas « validée »,
// les textes coraniques encore « à valider » et (v5) les analyses d'iʿrāb « a_valider »
// et les fichiers audio sans source ni licence validée (audioMeta).
// v6 : les lettres incomplètes (formes, noms, prononciation, exemple) et le contenu des bases
// (hamza, lettres solaires / lunaires, sons proches, leçons sur les voyelles).

import { readFileSync } from 'node:fs';
import { findLetterGaps, formatLetterGaps } from '../src/core/basics/letterAudit.js';
import { auditContent, formatReport } from '../src/core/contentAudit.js';
import { pendingIrab } from '../src/core/irab.js';

const read = (path) =>
  JSON.parse(readFileSync(new URL(`../src/data/${path}`, import.meta.url), 'utf8'));
const entries = (list, idOf = (e) => e.id) => list.map((entry) => ({ id: idOf(entry), entry }));

const alphabet = read('alphabet.json');
const harakat = read('harakat.json');
const words = read('words.json');
const fatiha = read('fatiha.json');
const rules = read('grammar/rules.json');
const nouns = read('grammar/nouns.json');
const pronouns = read('grammar/pronouns.json');
const hamza = read('hamza.json');
const sunMoon = read('sunMoon.json');
const soundPairs = read('soundPairs.json');
const vowelLessons = read('vowelLessons.json');
const irabAccord = read('grammar/irabAccord.json');
const verbMoods = read('grammar/verbMoods.json');
const versesFile = read('verses.json');
const lexicon = read('comprehension/lexicon.json');
const affixes = read('comprehension/affixes.json');
const surahs = read('comprehension/surahs.json');

const datasets = [
  { file: 'src/data/alphabet.json', entries: entries(alphabet.letters) },
  { file: 'src/data/harakat.json', entries: entries(harakat.harakat) },
  { file: 'src/data/words.json', entries: entries(words.words) },
  {
    file: 'src/data/fatiha.json',
    quranic: true,
    // Chaque verset porte sa licence ; celle du fichier (texte Tanzil) sert de repli.
    defaultLicence: { name: fatiha.source.license, status: 'à valider' },
    entries: entries(fatiha.verses),
  },
  { file: 'src/data/grammar/rules.json (règles)', entries: entries(rules.rules) },
  {
    file: 'src/data/grammar/rules.json (exemples)',
    entries: rules.rules.flatMap((rule) =>
      rule.examples.map((example, i) => ({ id: `${rule.id}#${i + 1}`, entry: example })),
    ),
  },
  { file: 'src/data/grammar/nouns.json', entries: entries(nouns.nouns) },
  { file: 'src/data/grammar/pronouns.json', entries: entries(pronouns.pronouns) },
  // v6 : bases
  {
    file: 'src/data/alphabet.json (exemples)',
    entries: alphabet.letters.map((l) => ({ id: l.id, entry: l.example })),
  },
  { file: 'src/data/hamza.json', entries: entries(hamza.forms) },
  { file: 'src/data/sunMoon.json (règle)', entries: [{ id: 'sun_moon', entry: sunMoon.rule }] },
  {
    file: 'src/data/sunMoon.json (exemples)',
    entries: sunMoon.letters.map((e) => ({ id: e.letterId, entry: e.example })),
  },
  { file: 'src/data/soundPairs.json', entries: entries(soundPairs.pairs) },
  {
    file: 'src/data/vowelLessons.json',
    entries: [
      { id: 'shortVowels', entry: vowelLessons.shortVowels },
      ...entries(vowelLessons.longVowels),
      { id: 'shortLong', entry: vowelLessons.shortLong },
      ...entries(vowelLessons.supportSigns),
    ],
  },
  // v7 : iʿrāb et versets importés
  {
    file: 'src/data/grammar/irabAccord.json',
    entries: [{ id: 'irab_accord', entry: irabAccord.rule }, ...entries(irabAccord.functions)],
  },
  {
    file: 'src/data/grammar/verbMoods.json',
    entries: [{ id: 'verb_moods', entry: verbMoods.rule }, ...entries(verbMoods.items)],
  },
  {
    file: 'src/data/verses.json',
    quranic: true,
    entries: versesFile.verses.map((v) => ({ id: v.ref, entry: v })),
  },
  // v12 : module « Comprendre »
  { file: 'src/data/comprehension/lexicon.json', entries: entries(lexicon.entries) },
  { file: 'src/data/comprehension/affixes.json', entries: entries(affixes.items) },
  {
    file: 'src/data/comprehension/surahs.json',
    quranic: true,
    entries: entries(surahs.surahs.flatMap((s) => s.verses)),
  },
];

const report = auditContent(datasets);
console.log(formatReport(report));

// v7 : versets pas encore importés depuis Tanzil, iʿrāb des exemples de grammaire.
const notImported = versesFile.verses.filter((v) => typeof v.text !== 'string').map((v) => v.ref);
console.log(
  notImported.length
    ? `\n⚠ versets à importer (npm run import:verses) : ${notImported.length} — ${notImported.join(', ')}`
    : '\n✓ versets : tous importés depuis Tanzil',
);
const examplesIrab = rules.rules
  .flatMap((r) => r.examples)
  .flatMap((e) =>
    (e.wordsIrab ?? [])
      .filter((w) => w.irab.statut !== 'valide')
      .map((w) => `${e.quran.references[0]}#${w.index + 1}`),
  );
console.log(
  examplesIrab.length
    ? `⚠ iʿrāb des exemples à valider (verset#mot) : ${examplesIrab.length} — ${examplesIrab.join(', ')}`
    : '✓ iʿrāb des exemples : rien à valider',
);

// v6 : lettres incomplètes.
const letterGaps = findLetterGaps(alphabet.letters);
console.log(`\n${formatLetterGaps(letterGaps)}`);

// v5 : analyses d'iʿrāb (lecture mot par mot d'al-Fātiḥa).
const irab = pendingIrab(fatiha.verses);
console.log(
  irab.length
    ? `\n⚠ iʿrāb à valider (src/data/fatiha.json, verset#mot) : ${irab.length} — ${irab.join(', ')}`
    : '\n✓ iʿrāb : rien à valider',
);

// v5 : provenance des fichiers audio (champ audioMeta).
const audioEntries = [];
const collectAudio = (value) => {
  if (Array.isArray(value)) value.forEach(collectAudio);
  else if (value && typeof value === 'object') {
    if (typeof value.audio === 'string') audioEntries.push(value);
    Object.values(value).forEach(collectAudio);
  }
};
[alphabet, harakat, words, fatiha, rules, nouns, pronouns, hamza, soundPairs].forEach(collectAudio);
const audioPending = audioEntries.filter((e) => e.audioMeta?.licence?.status !== 'validée');
console.log(
  audioPending.length
    ? `⚠ audio : ${audioPending.length} fichier(s) sur ${audioEntries.length} sans source ni licence validée`
    : '✓ audio : sources et licences validées',
);

if (
  process.argv.includes('--strict') &&
  (!report.ok ||
    irab.length > 0 ||
    audioPending.length > 0 ||
    letterGaps.length > 0 ||
    examplesIrab.length > 0)
)
  process.exitCode = 1;
