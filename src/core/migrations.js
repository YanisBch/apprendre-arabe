// Migrations explicites du format de progression enregistré.
//
// Chaque migration transforme les données d'une version N en version N + 1.
// Pour changer le format :
//   1. incrémenter PROGRESS_VERSION dans progress.js ;
//   2. ajouter ici la migration de l'ancienne version vers la nouvelle ;
//   3. ajouter un test dans migrations.test.js avec un exemple réel de l'ancien format.
// Ne jamais modifier une migration déjà publiée : des utilisateurs ont peut-être
// encore des données dans ce format.

import { COLLECTIONS, PROGRESS_VERSION } from './progress.js';

/**
 * Migrations indexées par la version de départ.
 * @type {Record<number, (data: any) => any>}
 */
export const MIGRATIONS = {
  // v1 → v2 : ajout des collections « harakat » et « words ».
  // Les lettres sont conservées sans aucune modification.
  1: (data) => ({
    version: 2,
    letters: data.letters,
    harakat: {},
    words: {},
  }),
};

/**
 * Indique si des données ont la forme attendue pour leur version
 * (une version connue, et toutes ses collections présentes).
 * @param {unknown} data
 */
export function isValidProgress(data) {
  if (typeof data !== 'object' || data === null) return false;
  const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
  if (data.version === 1) return isObject(data.letters);
  if (data.version === PROGRESS_VERSION) return COLLECTIONS.every((c) => isObject(data[c]));
  return false;
}

/**
 * Indique si des données peuvent être amenées à la version actuelle.
 * @param {unknown} data
 */
export function canMigrate(data) {
  return isValidProgress(data) && data.version <= PROGRESS_VERSION;
}

/**
 * Applique, dans l'ordre, toutes les migrations nécessaires pour atteindre la version actuelle.
 * Les données d'origine ne sont pas modifiées.
 * @param {any} data - données valides d'une version connue
 * @returns {import('./progress.js').Progress}
 */
export function migrate(data) {
  let current = data;
  while (current.version < PROGRESS_VERSION) {
    const step = MIGRATIONS[current.version];
    if (!step) throw new Error(`Aucune migration depuis la version ${current.version}`);
    current = step(current);
  }
  return current;
}
