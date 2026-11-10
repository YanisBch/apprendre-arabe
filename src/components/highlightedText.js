// Texte arabe (verset ou phrase) dont certains mots sont mis en évidence.
// Les mots étant séparés par des espaces, chacun peut être placé dans son propre
// élément sans toucher à la liaison des lettres.
// v5 : un signe de pause isolé (graphie ʿUthmānī) reste avec le mot qui le précède.

import { splitQuranWords } from '../core/quranText.js';
import { arabic, h } from './dom.js';

/**
 * @param {string} text
 * @param {number[] | null} focus - index des mots à mettre en évidence
 * @param {object} [options]
 * @param {string} [options.class]
 */
export function highlightedText(text, focus, { class: className = '' } = {}) {
  const paragraph = arabic('p', '', { class: `verse-text vocalized ${className}`.trim() });
  splitQuranWords(text).forEach((word, i) => {
    if (i > 0) paragraph.append(' ');
    paragraph.append(
      h('span', { class: focus?.includes(i) ? 'segment is-current' : 'segment' }, word),
    );
  });
  return paragraph;
}
