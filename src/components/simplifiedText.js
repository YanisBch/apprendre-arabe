// Texte en graphie simplifiée, replié sous un verset affiché en graphie ʿUthmānī (v5).
// Les deux textes viennent de Tanzil, sans modification ; la graphie simplifiée est celle
// des explications et des exercices.

import { arabic, h } from './dom.js';

/**
 * @param {string} text
 * @returns {HTMLElement}
 */
export function simplifiedText(text) {
  return h(
    'details',
    { class: 'simplified-text' },
    h('summary', null, 'Graphie simplifiée'),
    arabic('p', text, { class: 'verse-text vocalized' }),
  );
}
