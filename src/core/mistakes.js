// Liste des éléments à revoir (v5) : lettres, signes et mots mal réussis.
//
// Règle (décision pédagogique 47, à valider) :
//   - une mauvaise réponse met l'élément dans la liste (ou remet sa série à zéro) ;
//   - il en sort après MISTAKE_EXIT_STREAK bonnes réponses d'affilée.
// La liste est enregistrée dans la progression (`progress.mistakes`), sous des clés
// « collection:identifiant » (ex. « letters:ba »), car un même identifiant peut exister
// dans deux collections.
// Toutes les fonctions sont pures.

/** Collections concernées par « revoir les erreurs » en v5 (figées pour la migration v4 → v5). */
export const V5_MISTAKE_COLLECTIONS = Object.freeze(['letters', 'harakat', 'words']);

/**
 * Collections concernées par « revoir les erreurs ».
 * v6 : s'y ajoutent le classement solaire / lunaire et les sons proches.
 * v7 : et l'iʿrāb (accord selon la fonction, modes du verbe).
 */
export const MISTAKE_COLLECTIONS = [...V5_MISTAKE_COLLECTIONS, 'sunMoon', 'soundPairs', 'irab'];

/** Nombre de bonnes réponses d'affilée pour sortir de la liste. */
export const MISTAKE_EXIT_STREAK = 2;

/**
 * @typedef {{ since: number, streak: number }} Mistake
 *   since : date (ms) de la première erreur encore en cours ;
 *   streak : bonnes réponses d'affilée depuis la dernière erreur.
 * @typedef {Record<string, Mistake>} Mistakes
 */

/**
 * Clé d'un élément dans la liste des erreurs (et dans les notes).
 * @param {string} collection
 * @param {string} id
 */
export function itemKey(collection, id) {
  return `${collection}:${id}`;
}

/**
 * Décompose une clé « collection:identifiant ».
 * @param {string} key
 * @returns {{ collection: string, id: string }}
 */
export function parseItemKey(key) {
  const separator = key.indexOf(':');
  return { collection: key.slice(0, separator), id: key.slice(separator + 1) };
}

/**
 * Met à jour la liste après une réponse. Renvoie la même liste si rien ne change
 * (collection non concernée, ou bonne réponse sur un élément absent de la liste).
 * @param {Mistakes} mistakes
 * @param {string} collection
 * @param {string} id
 * @param {boolean} isCorrect
 * @param {number} now
 * @returns {Mistakes}
 */
export function applyMistakeAnswer(mistakes, collection, id, isCorrect, now) {
  if (!MISTAKE_COLLECTIONS.includes(collection)) return mistakes;
  const key = itemKey(collection, id);
  const current = mistakes[key];
  if (!isCorrect) {
    return { ...mistakes, [key]: { since: current?.since ?? now, streak: 0 } };
  }
  if (!current) return mistakes;
  const streak = current.streak + 1;
  if (streak >= MISTAKE_EXIT_STREAK) {
    const rest = { ...mistakes };
    delete rest[key];
    return rest;
  }
  return { ...mistakes, [key]: { ...current, streak } };
}

/**
 * Liste de départ, calculée à partir d'une progression v4 (sans historique des réponses) :
 * éléments déjà ratés au moins une fois et dont le niveau est encore à 1 ou moins
 * (une erreur ramène le niveau à 1 au plus, chaque bonne réponse le fait monter de 1).
 * @param {Record<string, any>} data - progression d'avant la v5
 * @returns {Mistakes}
 */
export function initialMistakes(data) {
  /** @type {Mistakes} */
  const mistakes = {};
  // Liste figée : cette migration ne doit pas changer quand de nouvelles collections arrivent.
  for (const collection of V5_MISTAKE_COLLECTIONS) {
    for (const [id, state] of Object.entries(data[collection] ?? {})) {
      if (state.wrong > 0 && state.level <= 1) {
        mistakes[itemKey(collection, id)] = {
          since: state.lastReviewedAt ?? state.dueAt,
          streak: 0,
        };
      }
    }
  }
  return mistakes;
}

/**
 * @typedef {{ collection: string, id: string, since: number, streak: number }} MistakeItem
 */

/**
 * Éléments à revoir, dans l'ordre où les proposer : d'abord ceux qui n'ont encore aucune
 * bonne réponse depuis la dernière erreur, puis les plus anciennes erreurs.
 * Les éléments qui n'existent plus dans le contenu sont ignorés.
 * @param {import('./progress.js').Progress} progress
 * @param {(collection: string, id: string) => boolean} exists
 * @returns {MistakeItem[]}
 */
export function listMistakes(progress, exists = () => true) {
  return Object.entries(progress.mistakes ?? {})
    .map(([key, m]) => ({ ...parseItemKey(key), since: m.since, streak: m.streak }))
    .filter((item) => MISTAKE_COLLECTIONS.includes(item.collection))
    .filter((item) => exists(item.collection, item.id))
    .sort((a, b) => a.streak - b.streak || a.since - b.since || a.id.localeCompare(b.id));
}

/**
 * Indique si la liste des erreurs a la forme attendue.
 * @param {unknown} mistakes
 */
export function isValidMistakes(mistakes) {
  if (!isPlainObject(mistakes)) return false;
  return Object.entries(mistakes).every(
    ([key, m]) =>
      key.includes(':') &&
      isPlainObject(m) &&
      typeof m.since === 'number' &&
      Number.isInteger(m.streak) &&
      m.streak >= 0,
  );
}

/** @param {unknown} value */
function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
