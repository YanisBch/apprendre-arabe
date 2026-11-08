// Progression de l'apprenant : quelles lettres ont été découvertes,
// leur niveau, et le pourcentage de l'alphabet maîtrisé.
// Toutes les fonctions sont pures : elles renvoient un nouvel objet
// au lieu de modifier celui qu'on leur passe.

import { MASTERY_LEVEL, applyAnswer, createLetterState, isDue } from './spacedRepetition.js';

/** Version du format de progression enregistré (à incrémenter en cas de changement). */
export const PROGRESS_VERSION = 1;

/** Nombre minimal de lettres découvertes pour débloquer les exercices. */
export const MIN_LETTERS_FOR_EXERCISES = 4;

/**
 * @typedef {import('./spacedRepetition.js').LetterState} LetterState
 * @typedef {{ version: number, letters: Record<string, LetterState> }} Progress
 */

/** @returns {Progress} */
export function createEmptyProgress() {
  return { version: PROGRESS_VERSION, letters: {} };
}

/**
 * Marque une lettre comme découverte (sans effet si elle l'est déjà).
 * @param {Progress} progress
 * @param {string} letterId
 * @param {number} now
 * @returns {Progress}
 */
export function markSeen(progress, letterId, now) {
  if (progress.letters[letterId]) return progress;
  return {
    ...progress,
    letters: { ...progress.letters, [letterId]: createLetterState(now) },
  };
}

/**
 * Enregistre une réponse à un exercice. Une lettre jamais découverte
 * est d'abord marquée comme découverte.
 * @param {Progress} progress
 * @param {string} letterId
 * @param {boolean} isCorrect
 * @param {number} now
 * @returns {Progress}
 */
export function recordAnswer(progress, letterId, isCorrect, now) {
  const seen = markSeen(progress, letterId, now);
  return {
    ...seen,
    letters: {
      ...seen.letters,
      [letterId]: applyAnswer(seen.letters[letterId], isCorrect, now),
    },
  };
}

/**
 * Statut d'affichage d'une lettre.
 * @param {LetterState | undefined} state
 * @returns {'new' | 'learning' | 'mastered'}
 */
export function letterStatus(state) {
  if (!state) return 'new';
  return state.level >= MASTERY_LEVEL ? 'mastered' : 'learning';
}

/**
 * Statistiques globales pour le tableau de bord.
 * @param {Progress} progress
 * @param {string[]} allLetterIds - identifiants de toutes les lettres de l'alphabet
 * @param {number} now
 */
export function computeStats(progress, allLetterIds, now) {
  const total = allLetterIds.length;
  const states = allLetterIds.map((id) => progress.letters[id]).filter(Boolean);
  const mastered = states.filter((s) => s.level >= MASTERY_LEVEL).length;
  return {
    total,
    seen: states.length,
    mastered,
    due: states.filter((s) => isDue(s, now)).length,
    masteryPercent: total === 0 ? 0 : Math.round((mastered / total) * 100),
  };
}

/**
 * Indique si l'apprenant a découvert assez de lettres pour faire les exercices.
 * @param {Progress} progress
 */
export function canPractice(progress) {
  return Object.keys(progress.letters).length >= MIN_LETTERS_FOR_EXERCISES;
}
