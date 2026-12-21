// Migrations explicites du format de progression enregistré.
//
// Chaque migration transforme les données d'une version N en version N + 1.
// Pour changer le format :
//   1. incrémenter PROGRESS_VERSION dans progress.js ;
//   2. ajouter ici la migration de l'ancienne version vers la nouvelle ;
//   3. ajouter un test dans migrations.test.js avec un exemple réel de l'ancien format.
// Ne jamais modifier une migration déjà publiée : des utilisateurs ont peut-être
// encore des données dans ce format.

import { hasLessonCounts, initialActivity, isValidActivity, withLessonCounts } from './activity.js';
import { initialMistakes, isValidMistakes } from './mistakes.js';
import { REVIEW_INTERVALS_MS } from './spacedRepetition.js';
import { isValidWordHistory } from './wordMastery.js';
import { PLAYBACK_RATES, PROGRESS_VERSION } from './progress.js';

/**
 * Collections attendues pour chaque version du format.
 * @type {Record<number, string[]>}
 */
export const COLLECTIONS_BY_VERSION = {
  1: ['letters'],
  2: ['letters', 'harakat', 'words'],
  3: ['letters', 'harakat', 'words', 'grammar'],
  4: ['letters', 'harakat', 'words', 'grammar'],
  5: ['letters', 'harakat', 'words', 'grammar'],
  6: ['letters', 'harakat', 'words', 'grammar', 'sunMoon', 'soundPairs'],
  7: ['letters', 'harakat', 'words', 'grammar', 'sunMoon', 'soundPairs', 'irab'],
  8: ['letters', 'harakat', 'words', 'grammar', 'sunMoon', 'soundPairs', 'irab', 'verses'],
  9: ['letters', 'harakat', 'words', 'grammar', 'sunMoon', 'soundPairs', 'irab', 'verses'],
  10: ['letters', 'harakat', 'words', 'grammar', 'sunMoon', 'soundPairs', 'irab', 'verses'],
  11: [
    'letters',
    'harakat',
    'words',
    'grammar',
    'sunMoon',
    'soundPairs',
    'irab',
    'verses',
    'meaning',
  ],
};

/**
 * Migrations indexées par la version de départ.
 * @type {Record<number, (data: any) => any>}
 */
export const MIGRATIONS = {
  // v1 → v2 : ajout des collections « harakat » et « words ».
  // Les lettres sont conservées sans aucune modification.
  1: (data) => ({
    version: 2,
    letters: data.letters,
    harakat: {},
    words: {},
  }),
  // v2 → v3 : ajout de la collection « grammar » (règles de grammaire).
  // Les lettres, signes et mots sont conservés sans aucune modification.
  2: (data) => ({
    version: 3,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: {},
  }),
  // v3 → v4 : ajout du suivi du parcours (étapes acquises, test de positionnement).
  // Les lettres, signes, mots et règles sont conservés sans aucune modification :
  // l'état des étapes est recalculé à partir d'eux, ce qui était su reste su.
  // Le test de positionnement n'est pas marqué : il reste proposable depuis l'accueil.
  3: (data) => ({
    version: 4,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: data.grammar,
    pathway: { acquired: {}, placement: null },
  }),
  // v4 → v5 : ajout des éléments à revoir, des notes, des versets lus et des préférences.
  // Tout le reste est conservé sans aucune modification.
  // La liste des éléments à revoir part des éléments déjà ratés et encore au niveau 1
  // ou moins (voir mistakes.js) : la v4 ne gardait pas l'historique des réponses.
  4: (data) => ({
    version: 5,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: data.grammar,
    pathway: data.pathway,
    mistakes: initialMistakes(data),
    notes: {},
    versesRead: {},
    preferences: { playbackRate: 1 },
  }),
  // v5 → v6 : ajout des collections « sunMoon » (lettres solaires / lunaires) et
  // « soundPairs » (sons proches). Tout le reste est conservé sans aucune modification,
  // y compris les éléments à revoir, les notes et les préférences.
  5: (data) => ({
    version: 6,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: data.grammar,
    sunMoon: {},
    soundPairs: {},
    pathway: data.pathway,
    mistakes: data.mistakes,
    notes: data.notes,
    versesRead: data.versesRead,
    preferences: data.preferences,
  }),
  // v6 → v7 : ajout de la collection « irab » (accord selon la fonction, modes du verbe).
  // Tout le reste est conservé sans aucune modification.
  6: (data) => ({
    version: 7,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: data.grammar,
    sunMoon: data.sunMoon,
    soundPairs: data.soundPairs,
    irab: {},
    pathway: data.pathway,
    mistakes: data.mistakes,
    notes: data.notes,
    versesRead: data.versesRead,
    preferences: data.preferences,
  }),
  // v7 → v8 : ajout de la collection « verses » (carnet de révision) et du journal d'activité.
  // Tout le reste est conservé sans aucune modification, y compris `versesRead`.
  // Un verset déjà marqué comme lu entre dans le carnet comme lu une fois, à cette date ;
  // le journal est reconstitué à partir des dates enregistrées (voir activity.js).
  7: (data) => ({
    version: 8,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: data.grammar,
    sunMoon: data.sunMoon,
    soundPairs: data.soundPairs,
    irab: data.irab,
    verses: initialVerses(data.versesRead),
    pathway: data.pathway,
    mistakes: data.mistakes,
    notes: data.notes,
    versesRead: data.versesRead,
    preferences: data.preferences,
    activity: initialActivity(data),
  }),
  // v8 → v9 : ajout de l'historique des réponses par mot (`wordHistory`, état de maîtrise).
  // Tout le reste est conservé sans aucune modification. L'historique part vide : les
  // versions précédentes ne gardaient pas les réponses une à une, et rien n'est inventé.
  // Un mot déjà découvert apparaît donc « en cours » (voir wordMastery.js).
  8: (data) => ({
    version: 9,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: data.grammar,
    sunMoon: data.sunMoon,
    soundPairs: data.soundPairs,
    irab: data.irab,
    verses: data.verses,
    pathway: data.pathway,
    mistakes: data.mistakes,
    notes: data.notes,
    versesRead: data.versesRead,
    preferences: data.preferences,
    activity: data.activity,
    wordHistory: {},
  }),
  // v9 → v10 : chaque jour du journal d'activité compte les leçons terminées (`lessons`), pour
  // la série de jours d'affilée. Tout le reste est conservé sans aucune modification.
  // Les jours passés en comptent 0 : les versions précédentes n'avaient pas de leçons, et rien
  // n'est inventé. La série repart donc de zéro.
  9: (data) => ({
    version: 10,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: data.grammar,
    sunMoon: data.sunMoon,
    soundPairs: data.soundPairs,
    irab: data.irab,
    verses: data.verses,
    pathway: data.pathway,
    mistakes: data.mistakes,
    notes: data.notes,
    versesRead: data.versesRead,
    preferences: data.preferences,
    activity: withLessonCounts(data.activity),
    wordHistory: data.wordHistory,
  }),
  // v10 → v11 : ajout de la collection « meaning » (sens des mots et des versets, module
  // « Comprendre »). Tout le reste est conservé sans aucune modification. Elle part vide :
  // savoir lire un mot ne dit pas qu'on en connaît le sens.
  10: (data) => ({ ...data, version: 11, meaning: {} }),
};

/**
 * Versets déjà lus (v5) → états de répétition espacée (v8) : lus une fois, à cette date.
 * @param {Record<string, number>} versesRead
 */
export function initialVerses(versesRead = {}) {
  return Object.fromEntries(
    Object.entries(versesRead).map(([id, at]) => [
      id,
      { level: 1, dueAt: at + REVIEW_INTERVALS_MS[1], correct: 1, wrong: 0, lastReviewedAt: at },
    ]),
  );
}

/**
 * Indique si le suivi du parcours (v4) a la forme attendue.
 * @param {unknown} pathway
 */
export function isValidPathway(pathway) {
  if (typeof pathway !== 'object' || pathway === null || Array.isArray(pathway)) return false;
  const { acquired, placement } = /** @type {any} */ (pathway);
  if (typeof acquired !== 'object' || acquired === null || Array.isArray(acquired)) return false;
  if (!Object.values(acquired).every((at) => typeof at === 'number')) return false;
  if (placement === null) return true;
  return (
    typeof placement === 'object' &&
    ['done', 'skipped'].includes(placement.status) &&
    typeof placement.at === 'number' &&
    Array.isArray(placement.validated) &&
    placement.validated.every((id) => typeof id === 'string')
  );
}

/** @param {unknown} value */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Indique si les champs ajoutés en v5 ont la forme attendue.
 * @param {any} data
 */
export function isValidV5Fields(data) {
  const { mistakes, notes, versesRead, preferences } = data;
  return (
    isValidMistakes(mistakes) &&
    isPlainObject(notes) &&
    Object.values(notes).every(
      (n) => isPlainObject(n) && typeof n.text === 'string' && typeof n.updatedAt === 'number',
    ) &&
    isPlainObject(versesRead) &&
    Object.values(versesRead).every((at) => typeof at === 'number') &&
    isPlainObject(preferences) &&
    PLAYBACK_RATES.includes(preferences.playbackRate)
  );
}

/**
 * Indique si des données ont la forme attendue pour leur version
 * (une version connue, et toutes ses collections présentes).
 * @param {unknown} data
 */
export function isValidProgress(data) {
  if (typeof data !== 'object' || data === null) return false;
  const expected = COLLECTIONS_BY_VERSION[data.version];
  if (!expected || !expected.every((c) => isPlainObject(data[c]))) return false;
  if (data.version >= 4 && !isValidPathway(data.pathway)) return false;
  if (data.version >= 8 && !isValidActivity(data.activity)) return false;
  if (data.version >= 9 && !isValidWordHistory(data.wordHistory)) return false;
  if (data.version >= 10 && !hasLessonCounts(data.activity)) return false;
  return data.version < 5 || isValidV5Fields(data);
}

/**
 * Indique si des données peuvent être amenées à la version actuelle.
 * @param {unknown} data
 */
export function canMigrate(data) {
  return isValidProgress(data) && data.version <= PROGRESS_VERSION;
}

/**
 * Applique, dans l'ordre, toutes les migrations nécessaires pour atteindre la version actuelle.
 * Les données d'origine ne sont pas modifiées.
 * v6 : `target` permet de s'arrêter à une version intermédiaire (tests des anciennes migrations).
 * @param {any} data - données valides d'une version connue
 * @param {number} [target] - version à atteindre (par défaut, la version actuelle)
 * @returns {import('./progress.js').Progress}
 */
export function migrate(data, target = PROGRESS_VERSION) {
  let current = data;
  while (current.version < target) {
    const step = MIGRATIONS[current.version];
    if (!step) throw new Error(`Aucune migration depuis la version ${current.version}`);
    current = step(current);
  }
  return current;
}
