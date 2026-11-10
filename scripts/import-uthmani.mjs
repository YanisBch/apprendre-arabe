#!/usr/bin/env node
// Import du texte coranique en graphie ʿUthmānī (v5), depuis un fichier téléchargé sur
// tanzil.net, sans aucune saisie à la main ni modification du texte.
//
//   node scripts/import-uthmani.mjs <fichier-tanzil.txt> [date-de-téléchargement AAAA-MM-JJ]
//
// Fichier attendu : texte « Uthmani », format « Text (with aya numbers) », téléchargé depuis
// https://tanzil.net/download/ (options utilisées : signes de pause, sajda, rubʿ et tatwīl).
//
// Le script ajoute, sans rien changer d'autre :
//   - à chaque verset de src/data/fatiha.json : `textUthmani` et `quran.sha256Uthmani`,
//     plus `sourceUthmani` (source, version, notice de droits) en tête du fichier ;
//   - à chaque exemple « verse » de src/data/grammar/rules.json : `textUthmani`,
//     `sourceUthmani` et `quran.sha256Uthmani`.
// Il s'arrête sans rien écrire si un verset manque, si le fichier n'est pas le bon texte, ou
// pour un premier verset de sourate (Tanzil y ajoute la basmala, qu'il faudrait retirer).
// Les fichiers JSON sont ensuite remis en forme par Prettier.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseTanzilText } from '../src/core/quranText.js';

const EXPECTED_TITLE = 'Tanzil Quran Text (Uthmani, Version 1.1)';
const [file, retrievedAt = new Date().toISOString().slice(0, 10)] = process.argv.slice(2);
if (!file) {
  console.error('Usage : node scripts/import-uthmani.mjs <fichier-tanzil.txt> [AAAA-MM-JJ]');
  process.exit(1);
}

const raw = readFileSync(file, 'utf8');
const tanzil = parseTanzilText(raw);
const fail = (message) => {
  console.error(`Import abandonné, rien n'a été écrit : ${message}`);
  process.exit(1);
};
if (tanzil.title !== EXPECTED_TITLE) fail(`titre inattendu (« ${tanzil.title} »)`);
if (tanzil.verses.size !== 6236) fail(`${tanzil.verses.size} versets au lieu de 6236`);

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const fileSha256 = sha256(raw);

/** Texte d'un verset, avec les contrôles d'usage. */
function verseText(reference) {
  const [surah, ayah] = reference.split(':').map(Number);
  if (ayah === 1 && surah !== 1 && surah !== 9) {
    fail(`${reference} : Tanzil ajoute la basmala au premier verset, le texte serait à retoucher`);
  }
  const text = tanzil.verses.get(reference);
  if (text === undefined) fail(`verset ${reference} introuvable`);
  return text;
}

/** Copie d'un objet avec de nouvelles clés insérées juste après une clé existante. */
function insertAfter(object, afterKey, entries) {
  const result = {};
  for (const [key, value] of Object.entries(object)) {
    if (!(key in entries)) result[key] = value;
    if (key === afterKey) Object.assign(result, entries);
  }
  return result;
}

/** Retire les lignes vides au début et à la fin de la notice. */
function trimBlankLines(lines) {
  const first = lines.findIndex((l) => l.trim() !== '');
  const last = lines.findLastIndex((l) => l.trim() !== '');
  return first === -1 ? [] : lines.slice(first, last + 1);
}

const credit = (reference) =>
  `Tanzil Project, texte « Uthmani » 1.1 (tanzil.net), Coran ${reference}`;
const toImport = [];

// ---------- al-Fātiḥa ----------
const fatihaPath = new URL('../src/data/fatiha.json', import.meta.url);
const fatiha = JSON.parse(readFileSync(fatihaPath, 'utf8'));
const fatihaOut = insertAfter(fatiha, 'source', {
  sourceUthmani: {
    name: 'Tanzil Project',
    url: 'https://tanzil.net',
    text: 'Uthmani',
    textVersion: '1.1',
    license: 'Creative Commons Attribution 3.0',
    options: 'avec signes de pause, de sajda et de rubʿ ; avec tatwīl',
    retrievedAt,
    fileSha256,
    scope:
      'Le champ « textUthmani » des versets est copié à l’identique, sans aucune modification ni normalisation Unicode.',
    notice: trimBlankLines(tanzil.notice),
  },
});
fatihaOut.verses = fatiha.verses.map((verse) => {
  const reference = `${verse.surah}:${verse.ayah}`;
  const text = verseText(reference);
  toImport.push(reference);
  return {
    ...insertAfter(verse, 'text', { textUthmani: text }),
    quran: insertAfter(verse.quran, 'sha256', { sha256Uthmani: sha256(text) }),
  };
});

// ---------- Exemples de grammaire tirés de versets ----------
const rulesPath = new URL('../src/data/grammar/rules.json', import.meta.url);
const rulesData = JSON.parse(readFileSync(rulesPath, 'utf8'));
rulesData.rules = rulesData.rules.map((rule) => ({
  ...rule,
  examples: rule.examples.map((example) => {
    if (example.kind !== 'verse') return example;
    if (example.quran.references.length !== 1) fail(`${rule.id} : exemple sur plusieurs versets`);
    const reference = example.quran.references[0];
    const text = verseText(reference);
    toImport.push(reference);
    const withText = insertAfter(example, 'text', { textUthmani: text });
    return {
      ...insertAfter(withText, 'source', { sourceUthmani: credit(reference) }),
      quran: insertAfter(example.quran, 'sha256', { sha256Uthmani: sha256(text) }),
    };
  }),
}));

writeFileSync(fatihaPath, `${JSON.stringify(fatihaOut, null, 2)}\n`);
writeFileSync(rulesPath, `${JSON.stringify(rulesData, null, 2)}\n`);
execFileSync('npx', ['prettier', '--write', fileURLToPath(fatihaPath), fileURLToPath(rulesPath)], {
  stdio: 'ignore',
});

console.log(`Fichier source : ${file}`);
console.log(`  ${tanzil.title}, SHA-256 ${fileSha256}`);
console.log(`Versets importés (${toImport.length}) : ${toImport.join(', ')}`);
