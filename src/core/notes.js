// Notes personnelles (v5) : sur une lettre ou un mot, par exemple un son que l'on confond.
// Enregistrées dans `progress.notes`, sous la clé « collection:identifiant », donc
// sauvegardées et exportées avec la progression. Fonctions pures.

import { itemKey } from './mistakes.js';

/** Collections sur lesquelles on peut écrire une note. */
export const NOTE_COLLECTIONS = ['letters', 'words'];

/** Longueur maximale d'une note. */
export const MAX_NOTE_LENGTH = 300;

/**
 * @param {import('./progress.js').Progress} progress
 * @param {string} collection
 * @param {string} id
 * @returns {string} texte de la note, ou chaîne vide
 */
export function getNote(progress, collection, id) {
  return progress.notes?.[itemKey(collection, id)]?.text ?? '';
}

/**
 * Enregistre une note (espaces de début et de fin retirés, tronquée à MAX_NOTE_LENGTH).
 * Une note vide supprime la note existante. Renvoie la même progression si rien ne change.
 * @param {import('./progress.js').Progress} progress
 * @param {string} collection
 * @param {string} id
 * @param {string} text
 * @param {number} now
 */
export function setNote(progress, collection, id, text, now) {
  if (!NOTE_COLLECTIONS.includes(collection)) {
    throw new Error(`Pas de note possible sur la collection « ${collection} »`);
  }
  const clean = text.trim().slice(0, MAX_NOTE_LENGTH);
  const key = itemKey(collection, id);
  if (clean === getNote(progress, collection, id)) return progress;
  const notes = { ...progress.notes };
  if (clean === '') delete notes[key];
  else notes[key] = { text: clean, updatedAt: now };
  return { ...progress, notes };
}
