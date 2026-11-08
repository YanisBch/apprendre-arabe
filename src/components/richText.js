// Texte français contenant des passages arabes.
// Chaque passage arabe est isolé dans son propre élément (dir="rtl", lang="ar") :
// l'algorithme bidirectionnel du navigateur ne mélange plus l'ordre des mots
// français et arabes, ni la place des parenthèses.

import { h } from './dom.js';

const ARABIC = '\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
/** Un passage arabe : des mots arabes, éventuellement séparés par des espaces. */
const ARABIC_RUN = new RegExp(`[${ARABIC}]+(?:\\s+[${ARABIC}]+)*`, 'g');

/**
 * Découpe un texte en morceaux français et arabes.
 * @param {string} text
 * @returns {{ text: string, arabic: boolean }[]}
 */
export function splitArabicRuns(text) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(ARABIC_RUN)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index), arabic: false });
    parts.push({ text: match[0], arabic: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), arabic: false });
  return parts;
}

/**
 * Nœuds à insérer dans un élément : texte français et passages arabes isolés.
 * @param {string} text
 * @returns {(string | HTMLElement)[]}
 */
export function richText(text) {
  return splitArabicRuns(text).map((part) =>
    part.arabic ? h('span', { class: 'ar-inline', lang: 'ar', dir: 'rtl' }, part.text) : part.text,
  );
}
