// Maîtrise d'un mot (v9) : « Pas encore vu », « En cours » ou « Maîtrisé », calculée à partir de
// l'historique réel des réponses (juste / faux, avec leur date) et des auto-évaluations.
//
// C'est un état distinct du niveau de répétition espacée (spacedRepetition.js), qui reste
// inchangé et continue de décider des révisions et du pourcentage du parcours (décision 40).
//
// Règles (décision 76) :
//   - un mot est « maîtrisé » après MASTERY_CORRECT_ANSWERS bonnes réponses depuis la dernière
//     erreur, réparties sur au moins MASTERY_MIN_DAYS jours différents (date locale) ;
//   - une erreur remet le compte à zéro : le mot redescend « en cours » ;
//   - « Je le connais » rend le mot maîtrisé tout de suite, jusqu'à la prochaine erreur ;
//   - « Je ne le connais pas encore » remet le compte à zéro, comme une erreur.
//
// L'historique est rangé sous une clé par mot :
//   - « words:<id> » pour un mot du vocabulaire (words.json) ;
//   - « quran:<verset>:<position> » pour un mot d'un verset qui n'a pas d'équivalent dans le
//     vocabulaire (seule l'auto-évaluation le fait avancer).
// Fonctions pures : l'heure est passée en paramètre.

import { dayKey } from './activity.js';

/** Nombre de bonnes réponses, depuis la dernière erreur, pour qu'un mot soit maîtrisé. */
export const MASTERY_CORRECT_ANSWERS = 3;

/** Nombre minimal de jours différents sur lesquels ces bonnes réponses sont réparties. */
export const MASTERY_MIN_DAYS = 2;

/** Nombre d'événements gardés par mot (les plus récents). */
export const HISTORY_MAX_EVENTS = 50;

/**
 * @typedef {{ at: number, ok: boolean }} AnswerEvent - réponse à un exercice
 * @typedef {{ at: number, self: 'known' | 'unknown' }} SelfEvent - auto-évaluation
 * @typedef {AnswerEvent | SelfEvent} MasteryEvent
 * @typedef {Record<string, MasteryEvent[]>} WordHistory
 * @typedef {'new' | 'learning' | 'mastered'} MasteryStatus
 */

/** Libellés affichés pour chaque état. */
export const MASTERY_LABELS = Object.freeze({
  new: 'Pas encore vu',
  learning: 'En cours',
  mastered: 'Maîtrisé',
});

/**
 * Clé d'historique d'un mot du vocabulaire.
 * @param {string} wordId
 */
export function vocabularyKey(wordId) {
  return `words:${wordId}`;
}

/**
 * Clé d'historique d'un mot de verset sans équivalent dans le vocabulaire.
 * @param {string} verseId - ex. « 1-4 »
 * @param {number} index - position du mot dans le verset (à partir de 0)
 */
export function quranWordKey(verseId, index) {
  return `quran:${verseId}:${index}`;
}

/**
 * Ajoute un événement à l'historique d'un mot (sans modifier l'original).
 * Seuls les HISTORY_MAX_EVENTS derniers événements sont gardés.
 * @param {WordHistory} history
 * @param {string} key
 * @param {MasteryEvent} event
 * @returns {WordHistory}
 */
export function appendEvent(history, key, event) {
  const events = [...(history[key] ?? []), event].slice(-HISTORY_MAX_EVENTS);
  return { ...history, [key]: events };
}

/**
 * État de maîtrise d'un mot à partir de son historique.
 * @param {MasteryEvent[] | undefined} events - dans l'ordre chronologique
 * @param {boolean} [seen] - le mot a déjà été vu ailleurs (ex. découvert en lecture guidée)
 * @returns {MasteryStatus}
 */
export function masteryStatus(events = [], seen = false) {
  if (events.length === 0) return seen ? 'learning' : 'new';
  let correctDays = [];
  let declaredKnown = false;
  for (const event of events) {
    if ('self' in event) {
      if (event.self === 'known') declaredKnown = true;
      else {
        correctDays = [];
        declaredKnown = false;
      }
    } else if (event.ok) {
      correctDays.push(dayKey(event.at));
    } else {
      correctDays = [];
      declaredKnown = false;
    }
  }
  if (declaredKnown) return 'mastered';
  const enough =
    correctDays.length >= MASTERY_CORRECT_ANSWERS && new Set(correctDays).size >= MASTERY_MIN_DAYS;
  return enough ? 'mastered' : 'learning';
}

/**
 * Historique des mots d'une progression (objet vide avant la v9).
 * @param {{ wordHistory?: WordHistory }} progress
 * @returns {WordHistory}
 */
export function getWordHistory(progress) {
  return progress.wordHistory ?? {};
}

/**
 * État de maîtrise d'un mot d'une progression. Un mot du vocabulaire est « vu » dès qu'il est
 * entré dans les révisions (collection `words`), même sans historique.
 * @param {{ words?: Record<string, unknown>, wordHistory?: WordHistory }} progress
 * @param {string} key - voir vocabularyKey et quranWordKey
 * @returns {MasteryStatus}
 */
export function wordMasteryStatus(progress, key) {
  const seen = key.startsWith('words:') && Boolean(progress.words?.[key.slice('words:'.length)]);
  return masteryStatus(getWordHistory(progress)[key], seen);
}

/**
 * Nombre de mots du vocabulaire dans chaque état.
 * @param {{ words?: Record<string, unknown>, wordHistory?: WordHistory }} progress
 * @param {string[]} wordIds
 * @returns {Record<MasteryStatus, number> & { total: number }}
 */
export function summarizeWordMastery(progress, wordIds) {
  const counts = { new: 0, learning: 0, mastered: 0, total: wordIds.length };
  for (const id of wordIds) counts[wordMasteryStatus(progress, vocabularyKey(id))] += 1;
  return counts;
}

/**
 * Indique si un événement a la forme attendue.
 * @param {unknown} event
 */
function isValidEvent(event) {
  if (typeof event !== 'object' || event === null || Array.isArray(event)) return false;
  const e = /** @type {any} */ (event);
  if (typeof e.at !== 'number' || !Number.isFinite(e.at)) return false;
  if ('self' in e) return e.self === 'known' || e.self === 'unknown';
  return typeof e.ok === 'boolean';
}

/**
 * Indique si l'historique des mots a la forme attendue.
 * @param {unknown} history
 */
export function isValidWordHistory(history) {
  if (typeof history !== 'object' || history === null || Array.isArray(history)) return false;
  return Object.values(history).every(
    (events) => Array.isArray(events) && events.every(isValidEvent),
  );
}
