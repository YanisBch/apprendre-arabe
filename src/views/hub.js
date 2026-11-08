// Page d'un module (Alphabet, Harakāt, Lecture) : indicateur de maîtrise
// et liste des exercices, avec le motif de blocage éventuel.

import { append, h } from '../components/dom.js';
import { masteryMeter } from '../components/masteryMeter.js';

/**
 * @typedef {object} HubEntry
 * @property {string} href
 * @property {string} label
 * @property {string} description
 * @property {string | null} [lockedReason] - si renseigné, l'exercice est bloqué
 */

/**
 * @param {HTMLElement} container
 * @param {object} options
 * @param {string} options.title
 * @param {string} options.intro
 * @param {string} options.meterLabel
 * @param {Parameters<typeof masteryMeter>[1]} options.stats
 * @param {HubEntry[]} options.entries
 * @param {HTMLElement | null} [options.extra] - contenu ajouté en bas (grille d'éléments…)
 */
export function renderHub(container, { title, intro, meterLabel, stats, entries, extra = null }) {
  append(
    container,
    h(
      'section',
      { class: 'card' },
      h('h1', null, title),
      h('p', { class: 'muted' }, intro),
      masteryMeter(meterLabel, stats),
    ),
    h(
      'section',
      { class: 'card stack', 'aria-label': 'Exercices' },
      entries.map((entry) =>
        h(
          'div',
          { class: 'hub-entry' },
          entry.lockedReason
            ? h('button', { class: 'btn', type: 'button', disabled: true }, entry.label)
            : h('a', { class: 'btn btn-primary', href: entry.href }, entry.label),
          h('p', { class: 'muted' }, entry.lockedReason ?? entry.description),
        ),
      ),
    ),
    extra,
  );
}
