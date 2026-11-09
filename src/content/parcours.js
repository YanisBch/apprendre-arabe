// Accès au parcours d'apprentissage (src/data/parcours.json).
// Chaque étape est complétée par la liste des éléments qu'elle couvre,
// lue dans le contenu existant (le parcours ne recopie aucune donnée).

import data from '../data/parcours.json';
import { resolveSteps } from '../core/pathway.js';
import { letterIds } from './alphabet.js';
import { verses } from './fatiha.js';
import { ruleIds } from './grammar.js';
import { harakaIds } from './harakat.js';
import { wordIds } from './words.js';

/** Identifiants de tout le contenu, par type de référence (`contenu.type`). */
export const CONTENT_IDS = {
  letters: letterIds,
  harakat: harakaIds,
  words: wordIds,
  grammar: ruleIds,
  fatiha: verses.map((v) => v.id),
};

/** @type {import('../core/pathway.js').Step[]} */
export const steps = resolveSteps(data.etapes, CONTENT_IDS);

/** @param {string} id */
export function getStep(id) {
  return steps.find((s) => s.id === id);
}
