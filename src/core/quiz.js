// Génération des questions des exercices (Reconnaissance et Association).

import { shuffle } from './random.js';

/** Les quatre positions possibles d'une lettre dans un mot. */
export const FORMS = ['isolated', 'initial', 'medial', 'final'];

/** Niveau à partir duquel les formes autres que l'isolée sont proposées. */
export const ALL_FORMS_FROM_LEVEL = 2;

/** Nombre maximal de distracteurs choisis parmi les lettres de forme semblable. */
export const MAX_SIMILAR_DISTRACTORS = 2;

/**
 * @typedef {object} Letter
 * @property {string} id
 * @property {string} char
 * @property {{ ar: string, fr: string }} name
 * @property {{ isolated: string, initial: string, medial: string, final: string }} forms
 * @property {string} transliteration
 * @property {string[]} similarTo
 */

/**
 * Choisit la forme à afficher : la forme isolée pour une lettre peu connue,
 * puis n'importe laquelle des quatre formes.
 * @param {number} level
 * @param {() => number} [random]
 * @returns {'isolated' | 'initial' | 'medial' | 'final'}
 */
export function pickForm(level, random = Math.random) {
  if (level < ALL_FORMS_FROM_LEVEL) return 'isolated';
  return FORMS[Math.floor(random() * FORMS.length)];
}

/**
 * Construit les propositions d'une question : la bonne réponse et des
 * distracteurs, dont une partie parmi les lettres de forme semblable
 * (pour entraîner l'œil à distinguer les points), le tout mélangé.
 * @param {Letter} target
 * @param {Letter[]} allLetters
 * @param {number} [count] - nombre total de propositions
 * @param {() => number} [random]
 * @returns {Letter[]}
 */
export function buildChoices(target, allLetters, count = 4, random = Math.random) {
  const others = allLetters.filter((l) => l.id !== target.id);
  const similar = shuffle(
    others.filter((l) => target.similarTo.includes(l.id)),
    random,
  ).slice(0, Math.min(MAX_SIMILAR_DISTRACTORS, count - 1));
  const rest = shuffle(
    others.filter((l) => !similar.includes(l)),
    random,
  ).slice(0, count - 1 - similar.length);
  return shuffle([target, ...similar, ...rest], random);
}

/**
 * Construit une question de reconnaissance.
 * @param {Letter} target
 * @param {Letter[]} allLetters
 * @param {number} level - niveau de maîtrise actuel de la lettre
 * @param {() => number} [random]
 */
export function buildRecognitionQuestion(target, allLetters, level, random = Math.random) {
  const form = pickForm(level, random);
  return {
    letter: target,
    form,
    displayed: target.forms[form],
    choices: buildChoices(target, allLetters, 4, random),
  };
}

/**
 * Construit une manche d'association : les lettres d'un côté,
 * leurs translittérations de l'autre, chaque colonne mélangée séparément.
 * @param {Letter[]} letters
 * @param {() => number} [random]
 */
export function buildMatchingRound(letters, random = Math.random) {
  return {
    left: shuffle(letters, random).map((l) => ({ id: l.id, text: l.char })),
    right: shuffle(letters, random).map((l) => ({ id: l.id, text: l.transliteration })),
  };
}
