// Encart « Iʿrāb » sous un mot (v5) : fonction grammaticale et désinence, replié par défaut.
// Une analyse pas encore validée porte la mention « à valider », visible même replié.

import { describeIrab } from '../core/irab.js';
import { h } from './dom.js';

/**
 * @param {{ irab?: import('../core/irab.js').Irab }} word
 * @returns {HTMLElement | null} null si le mot n'a pas d'analyse
 */
export function irabPanel(word) {
  const irab = describeIrab(word);
  if (!irab) return null;
  return h(
    'details',
    { class: 'irab-panel' },
    h(
      'summary',
      null,
      'Iʿrāb (fonction et désinence)',
      irab.pending && h('span', { class: 'badge badge-unverified' }, 'à valider'),
    ),
    h(
      'dl',
      null,
      h('dt', null, 'Fonction'),
      h('dd', null, irab.fonction),
      h('dt', null, 'Désinence'),
      h('dd', null, irab.desinence),
      irab.note && [h('dt', null, 'Remarque'), h('dd', null, irab.note)],
    ),
  );
}
