// Message affiché quand un exercice n'est pas encore accessible.

import { append, h } from '../components/dom.js';
import { MIN_LETTERS_FOR_EXERCISES } from '../core/progress.js';

/**
 * @param {HTMLElement} container
 * @param {string} title - nom de l'exercice
 */
export function renderLocked(container, title) {
  append(
    container,
    h(
      'section',
      { class: 'card stack' },
      h('h1', null, title),
      h(
        'p',
        null,
        `Cet exercice se débloque quand vous avez découvert au moins ${MIN_LETTERS_FOR_EXERCISES} lettres.`,
      ),
      h('a', { class: 'btn btn-primary', href: '#/decouverte' }, 'Découvrir des lettres'),
    ),
  );
}
