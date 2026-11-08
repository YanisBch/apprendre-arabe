// Indicateur de maîtrise d'une collection : libellé, pourcentage et barre.

import { h } from './dom.js';

/**
 * @param {string} label - ex. « Harakāt »
 * @param {{ masteryPercent: number, mastered: number, total: number, seen: number }} stats
 */
export function masteryMeter(label, stats) {
  return h(
    'div',
    { class: 'meter' },
    h(
      'div',
      { class: 'meter-head' },
      h('span', { class: 'meter-label' }, label),
      h('span', { class: 'meter-value' }, `${stats.masteryPercent} %`),
    ),
    h(
      'div',
      {
        class: 'progress-bar',
        role: 'progressbar',
        'aria-label': `${label} : pourcentage maîtrisé`,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': stats.masteryPercent,
      },
      h('span', { style: `width: ${stats.masteryPercent}%` }),
    ),
    h(
      'p',
      { class: 'muted meter-detail' },
      `${stats.mastered} maîtrisé(s) · ${stats.seen} découvert(s) sur ${stats.total}`,
    ),
  );
}
