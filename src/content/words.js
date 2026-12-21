// Accès au contenu des mots vocalisés (src/data/words.json).

import data from '../data/words.json';

/** @typedef {typeof data.words[number]} Word */

/**
 * Tous les mots, dans l'ordre de la lecture guidée : niveau 1 (2 à 3 lettres),
 * niveau 2 (4 lettres), niveau 3 (5 lettres et plus).
 */
export const words = data.words;

/** Identifiants de tous les mots. */
export const wordIds = words.map((w) => w.id);

/**
 * @param {string} id
 * @returns {Word | undefined}
 */
export function getWord(id) {
  return words.find((w) => w.id === id);
}
