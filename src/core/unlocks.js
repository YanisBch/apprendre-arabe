// Règles de déblocage des exercices de la v2 (voir docs/decisions-pedagogiques.md).

import { MIN_LETTERS_FOR_EXERCISES, countSeen } from './progress.js';
import { placementValidated } from './pathway.js';

/** Signes à avoir découverts avant de lire des mots. */
export const HARAKAT_REQUIRED_FOR_READING = ['fatha', 'damma', 'kasra', 'sukun'];

/** Nombre minimal de signes découverts pour la reconnaissance des harakāt. */
export const MIN_HARAKAT_FOR_EXERCISES = MIN_LETTERS_FOR_EXERCISES;

/** Nombre minimal de mots déjà lus pour la dictée visuelle. */
export const MIN_WORDS_FOR_DICTATION = MIN_LETTERS_FOR_EXERCISES;

/** @param {import('./progress.js').Progress} progress */
export function canPracticeHarakat(progress) {
  return countSeen(progress, 'harakat') >= MIN_HARAKAT_FOR_EXERCISES;
}

/** Étape du parcours qui couvre les harakāt (v4). */
export const HARAKAT_STEP_ID = 'voyelles';

/**
 * La lecture s'ouvre quand fatḥa, ḍamma, kasra et sukūn ont été découverts,
 * ou (v4) quand l'étape des harakāt a été validée par le test de positionnement :
 * dans ce cas, aucun signe n'a été « découvert » dans l'application.
 * @param {import('./progress.js').Progress} progress
 */
export function canReadWords(progress) {
  return (
    countSeen(progress, 'harakat', HARAKAT_REQUIRED_FOR_READING) ===
      HARAKAT_REQUIRED_FOR_READING.length || placementValidated(progress).includes(HARAKAT_STEP_ID)
  );
}

/** @param {import('./progress.js').Progress} progress */
export function canDictate(progress) {
  return canReadWords(progress) && countSeen(progress, 'words') >= MIN_WORDS_FOR_DICTATION;
}

// ---------- v3 : grammaire ----------

/**
 * Le module de grammaire s'ouvre quand la lecture est possible
 * (fatḥa, ḍamma, kasra et sukūn découverts).
 * @param {import('./progress.js').Progress} progress
 */
export function canStudyGrammar(progress) {
  return canReadWords(progress);
}

/**
 * Un exercice de grammaire s'ouvre dès qu'au moins une des règles qu'il travaille
 * a été expliquée.
 * @param {import('./progress.js').Progress} progress
 * @param {string[]} ruleIds - règles travaillées par l'exercice
 */
export function canPracticeRules(progress, ruleIds) {
  return canStudyGrammar(progress) && countSeen(progress, 'grammar', ruleIds) > 0;
}
