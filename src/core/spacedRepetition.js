// Répétition espacée, inspirée du système de Leitner.
//
// Chaque lettre a un niveau de maîtrise de 0 à 5 :
//   - bonne réponse   → le niveau monte de 1 (maximum 5) ;
//   - mauvaise réponse → le niveau redescend à 1 (ou reste à 0) et la lettre
//     redevient à réviser immédiatement.
// Plus le niveau est haut, plus la prochaine révision est lointaine.
// Ces valeurs sont des choix pédagogiques : voir docs/decisions-pedagogiques.md.

import { weightedSample } from './random.js';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** Niveau maximal. */
export const MAX_LEVEL = 5;

/** Niveau à partir duquel une lettre est considérée comme maîtrisée. */
export const MASTERY_LEVEL = 4;

/** Délai avant la prochaine révision, selon le niveau atteint (index = niveau). */
export const REVIEW_INTERVALS_MS = [0, 10 * MINUTE, 1 * DAY, 3 * DAY, 7 * DAY, 14 * DAY];

/** Multiplicateur de poids appliqué aux lettres dont la révision est due. */
export const DUE_WEIGHT_FACTOR = 4;

/**
 * @typedef {object} LetterState
 * @property {number} level - niveau de maîtrise (0 à MAX_LEVEL)
 * @property {number} dueAt - date (ms) à partir de laquelle la lettre est à réviser
 * @property {number} correct - nombre total de bonnes réponses
 * @property {number} wrong - nombre total de mauvaises réponses
 * @property {number|null} lastReviewedAt - date (ms) de la dernière réponse
 */

/**
 * État initial d'une lettre qui vient d'être découverte.
 * @param {number} now
 * @returns {LetterState}
 */
export function createLetterState(now) {
  return { level: 0, dueAt: now, correct: 0, wrong: 0, lastReviewedAt: null };
}

/**
 * Calcule le nouvel état d'une lettre après une réponse (sans modifier l'original).
 * @param {LetterState} state
 * @param {boolean} isCorrect
 * @param {number} now
 * @returns {LetterState}
 */
export function applyAnswer(state, isCorrect, now) {
  if (isCorrect) {
    const level = Math.min(state.level + 1, MAX_LEVEL);
    return {
      ...state,
      level,
      dueAt: now + REVIEW_INTERVALS_MS[level],
      correct: state.correct + 1,
      lastReviewedAt: now,
    };
  }
  return {
    ...state,
    level: Math.min(state.level, 1),
    dueAt: now,
    wrong: state.wrong + 1,
    lastReviewedAt: now,
  };
}

/**
 * Indique si la lettre est à réviser.
 * @param {LetterState} state
 * @param {number} now
 */
export function isDue(state, now) {
  return state.dueAt <= now;
}

/**
 * Poids d'une lettre pour le tirage : les lettres de faible niveau et celles
 * dont la révision est due sortent plus souvent.
 * @param {LetterState} state
 * @param {number} now
 */
export function letterWeight(state, now) {
  const base = MAX_LEVEL + 1 - state.level; // de 1 (niveau 5) à 6 (niveau 0)
  return isDue(state, now) ? base * DUE_WEIGHT_FACTOR : base;
}

/**
 * Choisit `count` lettres distinctes à travailler, par tirage pondéré.
 * @param {Record<string, LetterState>} states - états des lettres candidates, par identifiant
 * @param {number} count
 * @param {number} now
 * @param {object} [options]
 * @param {string[]} [options.exclude] - identifiants à écarter (ex. la lettre précédente)
 * @param {() => number} [options.random]
 * @returns {string[]} identifiants choisis
 */
export function pickLetters(states, count, now, { exclude = [], random = Math.random } = {}) {
  const ids = Object.keys(states).filter((id) => !exclude.includes(id));
  const weights = ids.map((id) => letterWeight(states[id], now));
  return weightedSample(ids, weights, count, random);
}

/**
 * v8 : comme pickLetters, mais les éléments prioritaires (par exemple ceux qui ont une note de
 * prononciation) passent d'abord, dans l'ordre donné ; le reste est tiré comme d'habitude.
 * @param {Record<string, LetterState>} states
 * @param {number} count
 * @param {number} now
 * @param {string[]} priorityIds
 * @param {object} [options]
 * @param {() => number} [options.random]
 * @returns {string[]}
 */
export function pickWithPriority(states, count, now, priorityIds, { random = Math.random } = {}) {
  const first = [...new Set(priorityIds)].filter((id) => states[id]).slice(0, count);
  const rest = Object.fromEntries(Object.entries(states).filter(([id]) => !first.includes(id)));
  return [...first, ...pickLetters(rest, count - first.length, now, { random })];
}

/** Nombre maximal d'éléments nouveaux introduits par série, une fois les débuts passés. */
export const NEW_ITEMS_PER_SESSION = 2;

/**
 * Prépare une série d'exercices mêlant des éléments déjà vus (choisis par répétition
 * espacée) et des éléments nouveaux (pris dans l'ordre du programme).
 * Au début, quand peu d'éléments sont connus, la série est surtout faite de nouveautés ;
 * ensuite, au plus NEW_ITEMS_PER_SESSION nouveautés par série.
 * @param {Record<string, LetterState>} states - états des éléments déjà vus
 * @param {string[]} orderedIds - tous les éléments, dans l'ordre du programme
 * @param {number} count - taille de la série
 * @param {number} now
 * @param {object} [options]
 * @param {number} [options.maxNew]
 * @param {() => number} [options.random]
 * @param {string[]} [options.priorityIds] - v8 : éléments déjà vus à revoir en premier
 * @returns {{ id: string, isNew: boolean }[]}
 */
export function planSession(
  states,
  orderedIds,
  count,
  now,
  { maxNew = NEW_ITEMS_PER_SESSION, random = Math.random, priorityIds = [] } = {},
) {
  const unseen = orderedIds.filter((id) => !states[id]);
  const known = Object.fromEntries(
    Object.entries(states).filter(([id]) => orderedIds.includes(id)),
  );
  const knownCount = Object.keys(known).length;
  const newCount = Math.min(unseen.length, count, Math.max(maxNew, count - knownCount));
  const reviews = pickWithPriority(known, count - newCount, now, priorityIds, { random });
  // v8 : les éléments prioritaires (notes de prononciation) ouvrent la série.
  const first = reviews.filter((id) => priorityIds.includes(id));
  return [
    ...first.map((id) => ({ id, isNew: false })),
    ...unseen.slice(0, newCount).map((id) => ({ id, isNew: true })),
    ...reviews.filter((id) => !first.includes(id)).map((id) => ({ id, isNew: false })),
  ];
}
