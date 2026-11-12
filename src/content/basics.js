// Accès au contenu des bases (v6) : hamza, lettres solaires / lunaires, sons proches et
// leçons sur les voyelles (src/data/hamza.json, sunMoon.json, soundPairs.json,
// vowelLessons.json).

import hamzaData from '../data/hamza.json';
import soundPairsData from '../data/soundPairs.json';
import sunMoonData from '../data/sunMoon.json';
import vowelLessonsData from '../data/vowelLessons.json';
import { buildSunMoonPool } from '../core/basics/sunMoon.js';
import { letters } from './alphabet.js';
import { nouns } from './grammar.js';

/** Les 5 formes de la hamza (ء أ إ ؤ ئ). */
export const hamzaForms = hamzaData.forms;

/** La hamza seule, utilisée comme « lettre » dans les paires de sons (identifiant « hamza »). */
export const hamza = hamzaForms.find((f) => f.id === 'hamza');

/** Règle des lettres solaires et lunaires. */
export const sunMoonRule = sunMoonData.rule;

/** Une entrée par lettre : catégorie et exemple. */
export const sunMoonLetters = sunMoonData.letters;

/** Identifiants suivis dans la collection « sunMoon » (les 28 lettres). */
export const sunMoonIds = sunMoonLetters.map((e) => e.letterId);

/** Mots utilisables dans les exercices : exemples de sunMoon.json et noms de la grammaire. */
export const sunMoonPool = buildSunMoonPool(sunMoonLetters, nouns, letters);

/** Les 8 paires de sons proches. */
export const soundPairs = soundPairsData.pairs;
export const soundPairIds = soundPairs.map((p) => p.id);

/** @param {string} id */
export function getSoundPair(id) {
  return soundPairs.find((p) => p.id === id);
}

/**
 * Lettre d'une paire de sons : une des 28 lettres, ou la hamza.
 * @param {string} id
 */
export function getPairLetter(id) {
  if (id === 'hamza') return hamza;
  return letters.find((l) => l.id === id);
}

/** Leçons sur les voyelles : voyelles longues, paires brève / longue, signes d'appui. */
export const vowelLessons = vowelLessonsData;
