// Message affiché quand un exercice n'est pas encore accessible.

import { append, h } from '../components/dom.js';
import { MIN_LETTERS_FOR_EXERCISES } from '../core/progress.js';

/**
 * @param {HTMLElement} container
 * @param {string} title - nom de l'exercice
 * @param {object} [options] - par défaut, le message de l'alphabet (v1)
 * @param {string} [options.message]
 * @param {string} [options.href]
 * @param {string} [options.linkLabel]
 */
export function renderLocked(
  container,
  title,
  {
    message = `Cet exercice se débloque quand vous avez découvert au moins ${MIN_LETTERS_FOR_EXERCISES} lettres.`,
    href = '#/decouverte',
    linkLabel = 'Découvrir des lettres',
  } = {},
) {
  append(
    container,
    h(
      'section',
      { class: 'card stack' },
      h('h1', null, title),
      h('p', null, message),
      h('a', { class: 'btn btn-primary', href }, linkLabel),
    ),
  );
}
