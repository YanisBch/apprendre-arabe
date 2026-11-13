#!/usr/bin/env node
// Import de versets choisis depuis Tanzil (v7), sans aucune saisie à la main.
//
//   npm run import:verses -- <quran-simple.txt> <quran-uthmani.txt> <AAAA-MM-JJ>
//
// Fichiers attendus (https://tanzil.net/download/), format « Text (with aya numbers) » :
//   - texte « Simple » : sans signes de pause, avec tatwīl sous l'alif suscrit ;
//   - texte « Uthmani » : avec signes de pause, de sajda et de rubʿ, avec tatwīl.
// Ce sont les mêmes options que pour al-Fātiḥa (voir README).
//
// Le script remplit `text`, `textUthmani` et leurs empreintes pour chaque verset listé dans
// src/data/verses.json, ainsi que la source et la date d'import. Il s'arrête sans rien écrire
// si un fichier n'est pas le bon, si un verset manque, ou pour un premier verset de sourate.
// Il contrôle ensuite les exercices des modes du verbe sur le texte importé.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseTanzilText } from '../src/core/quranText.js';
import { importVerses } from '../src/core/verseImport.js';
import { checkMoodItem, verseLookup } from '../src/core/grammar/verbMoods.js';

const [simpleFile, uthmaniFile, retrievedAt] = process.argv.slice(2);
if (!simpleFile || !uthmaniFile || !/^\d{4}-\d{2}-\d{2}$/.test(retrievedAt ?? '')) {
  console.error(
    'Usage : npm run import:verses -- <quran-simple.txt> <quran-uthmani.txt> <AAAA-MM-JJ>',
  );
  process.exit(1);
}

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const rawSimple = readFileSync(simpleFile, 'utf8');
const rawUthmani = readFileSync(uthmaniFile, 'utf8');
const dataUrl = (path) => new URL(`../src/data/${path}`, import.meta.url);
const read = (path) => JSON.parse(readFileSync(dataUrl(path), 'utf8'));

const versesPath = dataUrl('verses.json');
const { data, imported, errors } = importVerses(
  read('verses.json'),
  { simple: parseTanzilText(rawSimple), uthmani: parseTanzilText(rawUthmani) },
  { retrievedAt, sha256, fileSha256: { simple: sha256(rawSimple), uthmani: sha256(rawUthmani) } },
);
if (errors.length > 0) {
  console.error('Import abandonné, rien n’a été écrit :');
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

writeFileSync(versesPath, `${JSON.stringify(data, null, 2)}\n`);
execFileSync('npx', ['prettier', '--write', fileURLToPath(versesPath)], { stdio: 'ignore' });
console.log(`Versets importés (${imported.length}) : ${imported.join(', ')}`);

// Contrôle des exercices des modes du verbe sur le texte importé.
const lookup = verseLookup({
  fatiha: read('fatiha.json').verses,
  ruleExamples: read('grammar/rules.json').rules.flatMap((r) => r.examples),
  verses: data.verses,
});
const problems = read('grammar/verbMoods.json').items.flatMap((item) => {
  const verse = lookup(item.ref);
  return verse ? checkMoodItem(item, verse.text) : [`${item.id} : verset ${item.ref} absent`];
});
if (problems.length > 0) {
  console.warn('\n⚠ Exercices des modes du verbe à corriger (ils restent fermés) :');
  problems.forEach((p) => console.warn(`  - ${p}`));
} else {
  console.log('✓ Exercices des modes du verbe : tous cohérents avec le texte importé.');
}
console.log('Lancez ensuite « npm test ».');
