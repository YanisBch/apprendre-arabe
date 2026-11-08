// Lecture en pause (waqf) et en liaison (waṣl) : règles de base.
//
// En pause, à la fin d'une phrase ou d'un verset :
//   1. la tā' marbūṭa (ة) se lit « h » :            raḥmatun → raḥmah ;
//   2. le fatḥatān se lit « ā » :                   kitāban  → kitābā ;
//   3. le ḍammatān et le kasratān tombent :         kitābun  → kitāb ;
//   4. une voyelle brève finale tombe (sukūn) :     ar-raḥīmi → ar-raḥīm ;
//   5. une voyelle longue ou un sukūn restent :     huwa → huw, mais anā → anā.
// Simplification : les nuances rawm et išmām ne sont pas traitées.

import { MARKS, shortVowelOf, splitClusters, tanwinOf } from './arabic.js';

/** Nature de la fin de mot, utile pour expliquer la règle appliquée. */
export const PAUSE_RULES = {
  TA_MARBUTA: 'ta_marbuta',
  FATHATAN: 'fathatan',
  TANWIN: 'tanwin',
  SHORT_VOWEL: 'short_vowel',
  UNCHANGED: 'unchanged',
};

/**
 * Détermine la règle de pause qui s'applique à la fin d'un mot.
 * @param {string} text
 */
export function pauseRule(text) {
  const clusters = splitClusters(text);
  const last = clusters.at(-1);
  if (last.base === 'ة') return PAUSE_RULES.TA_MARBUTA;
  const beforeLast = clusters.at(-2);
  const fathatanWithAlif =
    last.base === 'ا' &&
    last.marks.length === 0 &&
    beforeLast &&
    tanwinOf(beforeLast) === MARKS.fathatan;
  if (tanwinOf(last) === MARKS.fathatan || fathatanWithAlif) return PAUSE_RULES.FATHATAN;
  if (tanwinOf(last)) return PAUSE_RULES.TANWIN;
  if (shortVowelOf(last)) return PAUSE_RULES.SHORT_VOWEL;
  return PAUSE_RULES.UNCHANGED;
}

/**
 * Translittération d'un mot lu en pause, à partir de sa lecture en liaison.
 * @param {{ text: string, transliteration: string }} word - translittération en liaison
 * @returns {string}
 */
export function pauseReading(word) {
  const t = word.transliteration;
  switch (pauseRule(word.text)) {
    case PAUSE_RULES.TA_MARBUTA:
      return t.replace(/t[aiu]n?$/, 'h');
    case PAUSE_RULES.FATHATAN:
      return t.replace(/an$/, 'ā');
    case PAUSE_RULES.TANWIN:
      return t.replace(/[iu]n$/, '');
    case PAUSE_RULES.SHORT_VOWEL:
      return t.replace(/[aiu]$/, '');
    default:
      return t;
  }
}
