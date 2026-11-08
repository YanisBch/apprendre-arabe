// Accès au texte d'al-Fātiḥa (src/data/fatiha.json).
// Le texte des versets provient de Tanzil et ne doit jamais être modifié,
// ni normalisé (voir src/data/fatiha.test.js).

import data from '../data/fatiha.json';

/** @typedef {typeof data.verses[number]} Verse */

export const surah = data.surah;
export const source = data.source;
export const verses = data.verses;

/** Indique si au moins un verset n'a pas encore été validé. */
export const hasUnvalidatedVerses = verses.some((v) => v.validation.status !== 'validé');
