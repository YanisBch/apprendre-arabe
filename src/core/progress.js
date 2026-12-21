// Progression de l'apprenant, répartie en collections :
//   - letters : les 28 lettres (v1) ;
//   - harakat : les signes de vocalisation (v2) ;
//   - words   : les mots vocalisés (v2) ;
//   - grammar : les règles de grammaire (v3).
// S'y ajoute `pathway` (v4) : les étapes acquises du parcours et le test de positionnement
// (voir pathway.js).
// v5 : s'y ajoutent `mistakes` (éléments à revoir, voir mistakes.js), `notes` (notes
// personnelles sur une lettre ou un mot), `versesRead` (versets marqués comme lus) et
// `preferences` (vitesse de lecture de l'audio).
// v6 : s'y ajoutent deux collections de répétition espacée, `sunMoon` (classement solaire /
// lunaire, une entrée par lettre ou hamza) et `soundPairs` (paires de sons proches).
// v7 : s'y ajoute `irab` (accord de la désinence selon la fonction, modes du verbe).
// v8 : s'y ajoutent `verses` (versets du carnet de révision, répétition espacée) et `activity`
// (journal par jour pour les statistiques, voir activity.js).
// v9 : s'y ajoute `wordHistory` (historique des réponses et auto-évaluations par mot, pour
// l'état de maîtrise, voir wordMastery.js).
// v10 : le journal d'activité compte les leçons terminées par jour (série de jours d'affilée,
// voir streak.js) ; aucun nouveau champ à la racine.
// v11 : s'y ajoute la collection `meaning` (sens des mots, des morceaux collés et des versets,
// module « Comprendre », voir comprehension.js).
// Chaque élément suivi a le même état de répétition espacée (voir spacedRepetition.js).
// Toutes les fonctions sont pures : elles renvoient un nouvel objet
// au lieu de modifier celui qu'on leur passe.

import { applyMistakeAnswer } from './mistakes.js';
import { MASTERY_LEVEL, applyAnswer, createLetterState, isDue } from './spacedRepetition.js';
import { appendEvent, getWordHistory, vocabularyKey } from './wordMastery.js';

/**
 * Version du format de progression enregistré.
 * À incrémenter à chaque changement de format, en ajoutant une migration
 * dans migrations.js.
 */
export const PROGRESS_VERSION = 11;

/** Collections suivies dans la progression. */
export const COLLECTIONS = ['letters', 'harakat', 'words', 'grammar'];

/** Collections ajoutées en v6 (bases : lettres solaires / lunaires, sons proches). */
export const BASICS_COLLECTIONS = ['sunMoon', 'soundPairs'];

/** Collection ajoutée en v7 : iʿrāb (accord selon la fonction, modes du verbe). */
export const IRAB_COLLECTION = 'irab';

/** Toutes les collections suivies par répétition espacée. */
/** Collection ajoutée en v8 : versets (carnet de révision, répétition espacée). */
export const VERSES_COLLECTION = 'verses';

/** Collection ajoutée en v11 : sens des mots et des versets (module « Comprendre »). */
export const MEANING_COLLECTION = 'meaning';

export const ALL_COLLECTIONS = [
  ...COLLECTIONS,
  ...BASICS_COLLECTIONS,
  IRAB_COLLECTION,
  VERSES_COLLECTION,
  MEANING_COLLECTION,
];

/** Vitesses de lecture proposées pour l'audio (v5). */
export const PLAYBACK_RATES = [0.5, 0.75, 1];

/** Préférences par défaut (v5). */
export const DEFAULT_PREFERENCES = Object.freeze({ playbackRate: 1 });

/** Nombre minimal d'éléments découverts pour débloquer les exercices d'une collection. */
export const MIN_LETTERS_FOR_EXERCISES = 4;

/**
 * @typedef {import('./spacedRepetition.js').LetterState} ItemState
 * @typedef {ItemState} LetterState
 * @typedef {'letters' | 'harakat' | 'words' | 'grammar' | 'sunMoon' | 'soundPairs' | 'irab' | 'verses' | 'meaning'} Collection
 * @typedef {{
 *   version: number,
 *   letters: Record<string, ItemState>,
 *   harakat: Record<string, ItemState>,
 *   words: Record<string, ItemState>,
 *   grammar: Record<string, ItemState>,
 *   sunMoon: Record<string, ItemState>,
 *   soundPairs: Record<string, ItemState>,
 *   irab: Record<string, ItemState>,
 *   verses: Record<string, ItemState>,
 *   meaning: Record<string, ItemState>,
 *   activity: import('./activity.js').Activity,
 *   pathway: Pathway,
 *   mistakes: import('./mistakes.js').Mistakes,
 *   notes: Record<string, Note>,
 *   versesRead: Record<string, number>,
 *   preferences: Preferences,
 *   wordHistory: import('./wordMastery.js').WordHistory,
 * }} Progress
 * @typedef {{ text: string, updatedAt: number }} Note
 *   note personnelle, sous une clé « collection:identifiant » (ex. « letters:ba »)
 * @typedef {{ playbackRate: number }} Preferences
 * @typedef {{ status: 'done' | 'skipped', at: number, validated: string[] }} Placement
 * @typedef {{ acquired: Record<string, number>, placement: Placement | null }} Pathway
 */

/**
 * Suivi du parcours vide : aucune étape acquise, test de positionnement jamais proposé.
 * @returns {Pathway}
 */
export function createEmptyPathway() {
  return { acquired: {}, placement: null };
}

/** @returns {Progress} */
export function createEmptyProgress() {
  return {
    version: PROGRESS_VERSION,
    letters: {},
    harakat: {},
    words: {},
    grammar: {},
    sunMoon: {},
    soundPairs: {},
    irab: {},
    verses: {},
    meaning: {},
    pathway: createEmptyPathway(),
    mistakes: {},
    notes: {},
    versesRead: {},
    preferences: { ...DEFAULT_PREFERENCES },
    activity: {},
    wordHistory: {},
  };
}

// ---------- Fonctions génériques (toutes collections) ----------

/**
 * États d'une collection (objet vide si la collection n'existe pas encore).
 * @param {Progress} progress
 * @param {Collection} collection
 * @returns {Record<string, ItemState>}
 */
export function getStates(progress, collection) {
  return progress[collection] ?? {};
}

/**
 * Marque un élément comme découvert (sans effet s'il l'est déjà).
 * @param {Progress} progress
 * @param {Collection} collection
 * @param {string} id
 * @param {number} now
 * @returns {Progress}
 */
export function markItemSeen(progress, collection, id, now) {
  const states = getStates(progress, collection);
  if (states[id]) return progress;
  return { ...progress, [collection]: { ...states, [id]: createLetterState(now) } };
}

/**
 * Enregistre une réponse à un exercice. Un élément jamais découvert
 * est d'abord marqué comme découvert.
 * v5 : la liste des éléments à revoir est mise à jour (voir mistakes.js).
 * @param {Progress} progress
 * @param {Collection} collection
 * @param {string} id
 * @param {boolean} isCorrect
 * @param {number} now
 * @returns {Progress}
 */
export function recordItemAnswer(progress, collection, id, isCorrect, now) {
  const seen = markItemSeen(progress, collection, id, now);
  const states = getStates(seen, collection);
  const updated = {
    ...seen,
    [collection]: { ...states, [id]: applyAnswer(states[id], isCorrect, now) },
  };
  // v9 : une réponse sur un mot entre dans son historique (état de maîtrise).
  const withHistory =
    collection === 'words'
      ? {
          ...updated,
          wordHistory: appendEvent(getWordHistory(seen), vocabularyKey(id), {
            at: now,
            ok: isCorrect,
          }),
        }
      : updated;
  const mistakes = seen.mistakes ?? {};
  const nextMistakes = applyMistakeAnswer(mistakes, collection, id, isCorrect, now);
  return nextMistakes === mistakes ? withHistory : { ...withHistory, mistakes: nextMistakes };
}

/**
 * v9 : auto-évaluation d'un mot (« Je le connais » / « Je ne le connais pas encore »),
 * enregistrée dans son historique. Elle ne change ni la répétition espacée, ni les éléments à
 * revoir, ni le journal d'activité : seulement l'état de maîtrise (voir wordMastery.js).
 * @param {Progress} progress
 * @param {string} key - clé d'historique (vocabularyKey ou quranWordKey)
 * @param {boolean} known
 * @param {number} now
 * @returns {Progress}
 */
export function recordSelfAssessment(progress, key, known, now) {
  const event = { at: now, self: known ? 'known' : 'unknown' };
  return { ...progress, wordHistory: appendEvent(getWordHistory(progress), key, event) };
}

/**
 * Statistiques d'une collection pour le tableau de bord.
 * @param {Progress} progress
 * @param {Collection} collection
 * @param {string[]} allIds - identifiants de tous les éléments de la collection
 * @param {number} now
 */
export function computeCollectionStats(progress, collection, allIds, now) {
  const all = getStates(progress, collection);
  const total = allIds.length;
  const states = allIds.map((id) => all[id]).filter(Boolean);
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
 * Nombre d'éléments découverts dans une collection, éventuellement limité à certains identifiants.
 * @param {Progress} progress
 * @param {Collection} collection
 * @param {string[]} [ids]
 */
export function countSeen(progress, collection, ids) {
  const states = getStates(progress, collection);
  return ids ? ids.filter((id) => states[id]).length : Object.keys(states).length;
}

/**
 * Statut d'affichage d'un élément.
 * @param {ItemState | undefined} state
 * @returns {'new' | 'learning' | 'mastered'}
 */
export function letterStatus(state) {
  if (!state) return 'new';
  return state.level >= MASTERY_LEVEL ? 'mastered' : 'learning';
}

// ---------- Fonctions de la v1 (lettres), conservées telles quelles ----------

/**
 * Marque une lettre comme découverte (sans effet si elle l'est déjà).
 * @param {Progress} progress
 * @param {string} letterId
 * @param {number} now
 * @returns {Progress}
 */
export function markSeen(progress, letterId, now) {
  return markItemSeen(progress, 'letters', letterId, now);
}

/**
 * Enregistre une réponse à un exercice sur une lettre.
 * @param {Progress} progress
 * @param {string} letterId
 * @param {boolean} isCorrect
 * @param {number} now
 * @returns {Progress}
 */
export function recordAnswer(progress, letterId, isCorrect, now) {
  return recordItemAnswer(progress, 'letters', letterId, isCorrect, now);
}

/**
 * Statistiques de l'alphabet pour le tableau de bord.
 * @param {Progress} progress
 * @param {string[]} allLetterIds - identifiants de toutes les lettres de l'alphabet
 * @param {number} now
 */
export function computeStats(progress, allLetterIds, now) {
  return computeCollectionStats(progress, 'letters', allLetterIds, now);
}

/**
 * Indique si l'apprenant a découvert assez de lettres pour faire les exercices.
 * @param {Progress} progress
 */
export function canPractice(progress) {
  return countSeen(progress, 'letters') >= MIN_LETTERS_FOR_EXERCISES;
}
