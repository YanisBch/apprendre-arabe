// Leçon courte (v10) : ce que lance le bouton « Continuer » du parcours.
//
// Une leçon porte sur une étape du parcours et compte de 5 à 8 éléments, nouveautés et
// révisions mêlées. Le choix de l'étape reste celui de nextActivity.js (décision 44), le tirage
// des éléments celui de la répétition espacée (planSession, décision 24) : rien n'y est changé.
//
// Règles propres à la leçon (décision 77) :
//   - taille : nouveautés prévues + révisions dues, ramenée entre LESSON_MIN_ITEMS et
//     LESSON_MAX_ITEMS ;
//   - une nouveauté est d'abord présentée (fiche), puis interrogée une fois en fin de leçon ;
//   - une étape qui compte moins d'éléments que le minimum (3 règles de grammaire) repasse
//     sur les mêmes éléments, avec d'autres questions ;
//   - tant que la lecture n'est pas ouverte (unlocks.js), une leçon sur les mots ou la
//     grammaire porte sur les signes qui manquent.
// Fonctions pures : l'heure, le hasard et le contenu sont passés en paramètres.

import { nextActivity } from './nextActivity.js';
import { STEP_STATUS } from './pathway.js';
import { getStates } from './progress.js';
import { MASTERY_LEVEL, NEW_ITEMS_PER_SESSION, isDue, planSession } from './spacedRepetition.js';
import { HARAKAT_REQUIRED_FOR_READING, canReadWords } from './unlocks.js';
import { vocabularyKey, wordMasteryStatus } from './wordMastery.js';

/** Nombre minimal d'éléments d'une leçon. */
export const LESSON_MIN_ITEMS = 5;

/** Nombre maximal d'éléments d'une leçon. */
export const LESSON_MAX_ITEMS = 8;

/**
 * @typedef {import('./progress.js').Collection} Collection
 * @typedef {{ id: string, isNew: boolean, repeat?: boolean }} LessonItem
 *   repeat : élément déjà présent dans la leçon, repris pour atteindre la taille minimale
 * @typedef {{ kind: 'intro' | 'question', id: string, isNew: boolean }} LessonStep
 *   intro : fiche d'une nouveauté (non notée) ; question : réponse notée
 * @typedef {object} LessonTarget
 * @property {string} stepId - étape du parcours travaillée
 * @property {'learn' | 'review'} kind
 * @property {Collection} collection - collection des éléments de la leçon
 * @property {string[]} itemIds - éléments possibles, dans l'ordre du programme
 * @property {boolean} prerequisite - la leçon porte sur les signes nécessaires à la lecture
 * @typedef {{ id: string, isCorrect: boolean }} LessonResult
 */

/**
 * Taille d'une leçon : nouveautés prévues + révisions dues, entre 5 et 8.
 * @param {number} newCount
 * @param {number} dueCount
 */
export function lessonSize(newCount, dueCount) {
  return Math.min(LESSON_MAX_ITEMS, Math.max(LESSON_MIN_ITEMS, newCount + dueCount));
}

/**
 * Éléments d'une leçon, tirés par répétition espacée (planSession).
 * @param {Record<string, import('./spacedRepetition.js').LetterState>} states
 *   états des éléments déjà vus de la collection
 * @param {string[]} orderedIds - éléments de l'étape, dans l'ordre du programme
 * @param {number} now
 * @param {object} [options]
 * @param {number} [options.maxNew] - nouveautés au plus, une fois les débuts passés
 * @param {() => number} [options.random]
 * @param {string[]} [options.priorityIds] - éléments déjà vus à revoir en premier (notes)
 * @returns {LessonItem[]}
 */
export function planLessonItems(
  states,
  orderedIds,
  now,
  { maxNew = NEW_ITEMS_PER_SESSION, random = Math.random, priorityIds = [] } = {},
) {
  const unseen = orderedIds.filter((id) => !states[id]);
  const dueCount = orderedIds.filter((id) => states[id] && isDue(states[id], now)).length;
  const count = lessonSize(Math.min(maxNew, unseen.length), dueCount);
  /** @type {LessonItem[]} */
  const items = planSession(states, orderedIds, count, now, { maxNew, random, priorityIds });
  // Étape plus petite que le minimum : on repasse sur les mêmes éléments.
  const distinct = items.length;
  for (let i = 0; distinct > 0 && items.length < LESSON_MIN_ITEMS; i += 1) {
    items.push({ id: items[i % distinct].id, isNew: false, repeat: true });
  }
  return items;
}

/**
 * Déroulé d'une leçon : chaque nouveauté est présentée à sa place (fiche), puis interrogée
 * une fois en fin de leçon ; chaque révision est une question.
 * @param {LessonItem[]} items
 * @returns {LessonStep[]}
 */
export function buildLessonSteps(items) {
  const news = items.filter((item) => item.isNew);
  return [
    ...items.map((item) => ({
      kind: /** @type {'intro' | 'question'} */ (item.isNew ? 'intro' : 'question'),
      id: item.id,
      isNew: item.isNew,
    })),
    ...news.map((item) => ({
      kind: /** @type {'question'} */ ('question'),
      id: item.id,
      isNew: true,
    })),
  ];
}

/**
 * Déroulé de la mini-session « Réviser les éléments ratés » : une question par élément.
 * @param {string[]} ids
 * @returns {LessonStep[]}
 */
export function buildRetrySteps(ids) {
  return ids.map((id) => ({ kind: /** @type {'question'} */ ('question'), id, isNew: false }));
}

/**
 * Sur quoi porte la leçon.
 * Sans `stepId`, l'étape est celle que choisit « Continuer » (nextActivity) ; avec `stepId`
 * (étape touchée sur la carte), c'est cette étape si elle est ouverte.
 * @param {import('./progress.js').Progress} progress
 * @param {import('./pathway.js').StepView[]} views
 * @param {import('./nextActivity.js').ActivityContent} content
 * @param {object} [options]
 * @param {string} [options.stepId]
 * @returns {LessonTarget | null} null si tout est à jour
 */
export function chooseLessonTarget(progress, views, content, { stepId } = {}) {
  const chosen = stepId ? views.find((v) => v.step.id === stepId && isPlayable(v)) : undefined;
  let view = chosen;
  /** @type {'learn' | 'review'} */
  let kind = 'learn';
  if (!view) {
    const next = nextActivity(progress, views, content);
    if (next.kind === 'done') return null;
    view = views.find((v) => v.step.id === next.stepId);
    kind = /** @type {'learn' | 'review'} */ (next.kind);
  }
  const { step } = view;
  // La lecture n'est pas encore ouverte : d'abord les signes qui manquent (décisions 23 et 45).
  if ((step.collection === 'words' || step.collection === 'grammar') && !canReadWords(progress)) {
    return {
      stepId: step.id,
      kind: 'learn',
      collection: 'harakat',
      itemIds: [...HARAKAT_REQUIRED_FOR_READING],
      prerequisite: true,
    };
  }
  return {
    stepId: step.id,
    kind,
    collection: step.collection,
    itemIds: step.itemIds,
    prerequisite: false,
  };
}

/**
 * Une étape sur laquelle on peut lancer une leçon : disponible, suivie, pas verrouillée.
 * @param {import('./pathway.js').StepView} view
 */
export function isPlayable(view) {
  return Boolean(view.step.available && view.step.collection) && view.status !== STEP_STATUS.LOCKED;
}

/**
 * Éléments de la leçon choisie.
 * @param {import('./progress.js').Progress} progress
 * @param {LessonTarget} target
 * @param {number} now
 * @param {object} [options]
 * @param {() => number} [options.random]
 * @param {string[]} [options.priorityIds]
 * @returns {LessonItem[]}
 */
export function planLesson(progress, target, now, { random = Math.random, priorityIds = [] } = {}) {
  return planLessonItems(getStates(progress, target.collection), target.itemIds, now, {
    // Leçon de révision : pas de nouveauté, sauf s'il n'y a pas assez d'éléments déjà vus.
    maxNew: target.kind === 'review' ? 0 : NEW_ITEMS_PER_SESSION,
    random,
    priorityIds,
  });
}

/**
 * Éléments ratés pendant la leçon : au moins une mauvaise réponse, chacun une seule fois,
 * dans l'ordre de la première erreur. Une bonne réponse donnée ensuite ne l'en retire pas.
 * @param {LessonResult[]} results
 * @returns {string[]}
 */
export function missedIds(results) {
  return [...new Set(results.filter((r) => !r.isCorrect).map((r) => r.id))];
}

/**
 * Bilan de fin de leçon : chaque élément dans un seul groupe.
 *   - ratés : au moins une mauvaise réponse dans la leçon ;
 *   - acquis : pour un mot, « maîtrisé » d'après son historique (wordMastery.js, décision 76) ;
 *     pour une lettre, un signe ou une règle, niveau de maîtrise atteint (décision 8) ;
 *   - en cours : le reste.
 * @param {import('./progress.js').Progress} progress - progression après la leçon
 * @param {Collection} collection
 * @param {string[]} ids - éléments de la leçon
 * @param {LessonResult[]} results
 * @returns {{ acquired: string[], learning: string[], missed: string[] }}
 */
export function summarizeLesson(progress, collection, ids, results) {
  const unique = [...new Set(ids)];
  const missed = missedIds(results).filter((id) => unique.includes(id));
  const states = getStates(progress, collection);
  const isAcquired = (id) =>
    collection === 'words'
      ? wordMasteryStatus(progress, vocabularyKey(id)) === 'mastered'
      : (states[id]?.level ?? 0) >= MASTERY_LEVEL;
  const others = unique.filter((id) => !missed.includes(id));
  return {
    acquired: others.filter(isAcquired),
    learning: others.filter((id) => !isAcquired(id)),
    missed,
  };
}
