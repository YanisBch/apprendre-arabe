// Application des harakāt aux lettres et questions de reconnaissance des signes.

import { buildChoices } from './quiz.js';
import { shuffle } from './random.js';

/**
 * @typedef {object} Haraka
 * @property {string} id
 * @property {'short' | 'sukun' | 'shadda' | 'tanwin' | 'long'} category
 * @property {{ ar: string, fr: string }} name
 * @property {string} soundLabel - son en quelques caractères (« a », « an », « ā »…)
 * @property {{ text: string, transliteration: string }} pattern
 *   modèle d'application : {L} = la lettre arabe, {t} = sa translittération
 * @property {string[]} similarTo - signes facilement confondus avec celui-ci
 */

/** Libellés français des catégories de signes. */
export const CATEGORY_LABELS = {
  short: 'Voyelle brève',
  sukun: 'Absence de voyelle',
  shadda: 'Redoublement',
  tanwin: 'Tanwīn (voyelle + n)',
  long: 'Voyelle longue',
};

/**
 * Applique un signe à une lettre : texte arabe vocalisé et translittération.
 * Le texte est normalisé (NFC) pour que l'ordre des signes soit toujours le même.
 * @param {Haraka} haraka
 * @param {{ char: string, transliteration: string }} letter
 * @returns {{ text: string, transliteration: string }}
 */
export function applyHaraka(haraka, letter) {
  return {
    text: haraka.pattern.text.replaceAll('{L}', letter.char).normalize('NFC'),
    transliteration: haraka.pattern.transliteration.replaceAll('{t}', letter.transliteration),
  };
}

/**
 * Indique si une lettre peut porter un signe dans les exercices.
 * L'alif est exclu : il ne porte pas de voyelle à ce stade (il sert de support
 * à la hamza ou de voyelle longue).
 * @param {{ id: string }} letter
 */
export function canCarryHaraka(letter) {
  return letter.id !== 'alif';
}

/**
 * Construit une question de reconnaissance : une lettre portant le signe cible,
 * et 4 propositions de signes (dont des signes facilement confondus).
 * @param {Haraka} target - le signe à reconnaître
 * @param {Haraka[]} allHarakat
 * @param {Array<{ id: string, char: string, transliteration: string }>} letterPool
 *   lettres utilisables comme support (de préférence celles déjà découvertes)
 * @param {() => number} [random]
 */
export function buildHarakaQuestion(target, allHarakat, letterPool, random = Math.random) {
  const carriers = letterPool.filter(canCarryHaraka);
  if (carriers.length === 0) throw new Error('Aucune lettre disponible pour porter le signe');
  const [letter] = shuffle(carriers, random);
  const { text, transliteration } = applyHaraka(target, letter);
  return {
    haraka: target,
    letter,
    text,
    transliteration,
    choices: buildChoices(target, allHarakat, 4, random),
  };
}
