// Accès au contenu des harakāt (src/data/harakat.json).

import data from '../data/harakat.json';

/** @typedef {typeof data.harakat[number]} Haraka */

/** Les signes, dans l'ordre de présentation. */
export const harakat = data.harakat;

/** Identifiants de tous les signes. */
export const harakaIds = harakat.map((h) => h.id);

/**
 * @param {string} id
 * @returns {Haraka | undefined}
 */
export function getHaraka(id) {
  return harakat.find((h) => h.id === id);
}

/**
 * Signes précédent et suivant dans l'ordre de présentation.
 * @param {string} id
 */
export function getHarakaNeighbors(id) {
  const index = harakat.findIndex((h) => h.id === id);
  return {
    previous: index > 0 ? harakat[index - 1] : null,
    next: index >= 0 && index < harakat.length - 1 ? harakat[index + 1] : null,
  };
}
