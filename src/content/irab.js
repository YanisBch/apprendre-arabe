// Accès au contenu de l'iʿrāb (v7) : accord selon la fonction (irabAccord.json), modes du
// verbe (verbMoods.json) et versets importés depuis Tanzil (verses.json).

import accordData from '../data/grammar/irabAccord.json';
import verbMoodsData from '../data/grammar/verbMoods.json';
import versesData from '../data/verses.json';
import { accordNouns } from '../core/grammar/accord.js';
import { availableMoodItems, coversAllMoods, verseLookup } from '../core/grammar/verbMoods.js';
import { isImported } from '../core/verseImport.js';
import { verses as fatihaVerses } from './fatiha.js';
import { nouns, rules } from './grammar.js';

/** Règle de l'accord, fonctions et cas. */
export const accordRule = accordData.rule;
export const accordFunctions = accordData.functions;
export const accordCases = accordData.cases;
/** Noms utilisables pour l'accord (singuliers à déclinaison complète). */
export const accordItemNouns = accordNouns(nouns);
/** Identifiants suivis dans la collection « irab » pour l'accord. */
export const accordItemIds = accordFunctions.map((f) => `accord:${f.id}`);

/** Règle des modes du verbe et exercices. */
export const verbMoodsRule = verbMoodsData.rule;
export const verbMoodItems = verbMoodsData.items;

/** Texte d'un verset, cherché dans al-Fātiḥa, les exemples de grammaire et verses.json. */
export const lookupVerse = verseLookup({
  fatiha: fatihaVerses,
  ruleExamples: rules.flatMap((r) => r.examples),
  verses: versesData.verses,
});

/** Exercices dont le verset est disponible et cohérent avec le texte. */
export const availableMoods = availableMoodItems(verbMoodItems, lookupVerse);
/** L'exercice s'ouvre quand les trois modes sont représentés. */
export const moodsReady = coversAllMoods(availableMoods);
/** Identifiants suivis dans la collection « irab » pour les modes. */
export const moodItemIds = availableMoods.map((i) => `mode:${i.id}`);

/** Versets encore à importer (références). */
export const versesToImport = versesData.verses.filter((v) => !isImported(v)).map((v) => v.ref);
