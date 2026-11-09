// Migrations explicites du format de progression enregistré.
//
// Chaque migration transforme les données d'une version N en version N + 1.
// Pour changer le format :
//   1. incrémenter PROGRESS_VERSION dans progress.js ;
//   2. ajouter ici la migration de l'ancienne version vers la nouvelle ;
//   3. ajouter un test dans migrations.test.js avec un exemple réel de l'ancien format.
// Ne jamais modifier une migration déjà publiée : des utilisateurs ont peut-être
// encore des données dans ce format.

import { PROGRESS_VERSION } from './progress.js';

/**
 * Collections attendues pour chaque version du format.
 * @type {Record<number, string[]>}
 */
export const COLLECTIONS_BY_VERSION = {
  1: ['letters'],
  2: ['letters', 'harakat', 'words'],
  3: ['letters', 'harakat', 'words', 'grammar'],
  4: ['letters', 'harakat', 'words', 'grammar'],
};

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
  // v2 → v3 : ajout de la collection « grammar » (règles de grammaire).
  // Les lettres, signes et mots sont conservés sans aucune modification.
  2: (data) => ({
    version: 3,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: {},
  }),
  // v3 → v4 : ajout du suivi du parcours (étapes acquises, test de positionnement).
  // Les lettres, signes, mots et règles sont conservés sans aucune modification :
  // l'état des étapes est recalculé à partir d'eux, ce qui était su reste su.
  // Le test de positionnement n'est pas marqué : il reste proposable depuis l'accueil.
  3: (data) => ({
    version: 4,
    letters: data.letters,
    harakat: data.harakat,
    words: data.words,
    grammar: data.grammar,
    pathway: { acquired: {}, placement: null },
  }),
};

/**
 * Indique si le suivi du parcours (v4) a la forme attendue.
 * @param {unknown} pathway
 */
export function isValidPathway(pathway) {
  if (typeof pathway !== 'object' || pathway === null || Array.isArray(pathway)) return false;
  const { acquired, placement } = /** @type {any} */ (pathway);
  if (typeof acquired !== 'object' || acquired === null || Array.isArray(acquired)) return false;
  if (!Object.values(acquired).every((at) => typeof at === 'number')) return false;
  if (placement === null) return true;
  return (
    typeof placement === 'object' &&
    ['done', 'skipped'].includes(placement.status) &&
    typeof placement.at === 'number' &&
    Array.isArray(placement.validated) &&
    placement.validated.every((id) => typeof id === 'string')
  );
}

/**
 * Indique si des données ont la forme attendue pour leur version
 * (une version connue, et toutes ses collections présentes).
 * @param {unknown} data
 */
export function isValidProgress(data) {
  if (typeof data !== 'object' || data === null) return false;
  const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
  const expected = COLLECTIONS_BY_VERSION[data.version];
  if (!expected || !expected.every((c) => isObject(data[c]))) return false;
  return data.version < 4 || isValidPathway(data.pathway);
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
