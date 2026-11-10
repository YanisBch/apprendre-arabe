#!/usr/bin/env node
// Vérification du contenu pédagogique avant publication.
//
//   npm run check:content              affiche le rapport (code de sortie 0)
//   npm run check:content -- --strict  échoue (code 1) s'il reste quelque chose à valider
//
// Signale : les éléments sans licence ou dont la licence n'est pas « validée »,
// les textes coraniques encore « à valider » et (v5) les analyses d'iʿrāb « a_valider ».

import { readFileSync } from 'node:fs';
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
];

const report = auditContent(datasets);
console.log(formatReport(report));

// v5 : analyses d'iʿrāb (lecture mot par mot d'al-Fātiḥa).
const irab = pendingIrab(fatiha.verses);
console.log(
  irab.length
    ? `\n⚠ iʿrāb à valider (src/data/fatiha.json, verset#mot) : ${irab.length} — ${irab.join(', ')}`
    : '\n✓ iʿrāb : rien à valider',
);

if (process.argv.includes('--strict') && (!report.ok || irab.length > 0)) process.exitCode = 1;
