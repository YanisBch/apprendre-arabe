// Page du module Alphabet : regroupe les trois modes de la v1, inchangés.
// v4 : la grille des 28 lettres, auparavant sur l'accueil, est affichée ici.

import { letterIds, letters } from '../content/alphabet.js';
import { arabic, h } from '../components/dom.js';
import {
  MIN_LETTERS_FOR_EXERCISES,
  canPractice,
  computeStats,
  letterStatus,
} from '../core/progress.js';
import { getProgress } from '../store.js';
import { renderHub } from './hub.js';

const STATUS_LABELS = {
  new: 'pas encore vue',
  learning: 'en cours',
  mastered: 'maîtrisée',
};

/**
 * Grille des 28 lettres, chacune avec son état (couleur et libellé accessible).
 * @param {import('../core/progress.js').Progress} progress
 */
function letterGrid(progress) {
  return h(
    'section',
    { class: 'card', 'aria-labelledby': 'letters-title' },
    h('h2', { id: 'letters-title' }, 'Les 28 lettres'),
    h(
      'ul',
      { class: 'letter-grid', dir: 'rtl' },
      letters.map((letter) => {
        const status = letterStatus(progress.letters[letter.id]);
        return h(
          'li',
          null,
          h(
            'a',
            {
              class: 'letter-tile',
              href: `#/decouverte/${letter.id}`,
              dataset: { status },
              'aria-label': `${letter.name.fr}, ${STATUS_LABELS[status]}`,
            },
            arabic('span', letter.char, { 'aria-hidden': 'true' }),
          ),
        );
      }),
    ),
    h(
      'ul',
      { class: 'legend' },
      h('li', { class: 'new' }, 'Pas encore vue'),
      h('li', { class: 'learning' }, 'En cours'),
      h('li', { class: 'mastered' }, 'Maîtrisée'),
    ),
  );
}

/** @type {import('../router.js').View} */
export function alphabetHubView(container) {
  const progress = getProgress();
  const locked = canPractice(progress)
    ? null
    : `Découvrez au moins ${MIN_LETTERS_FOR_EXERCISES} lettres pour débloquer cet exercice.`;
  renderHub(container, {
    title: 'Alphabet',
    intro: 'Les 28 lettres, leurs formes et leur prononciation.',
    meterLabel: 'Alphabet',
    stats: computeStats(progress, letterIds, Date.now()),
    entries: [
      {
        href: '#/decouverte',
        label: 'Découverte',
        description: 'Une fiche par lettre : formes, translittération, prononciation.',
      },
      {
        href: '#/reconnaissance',
        label: 'Reconnaissance',
        description: 'Retrouver le nom d’une lettre parmi 4 propositions.',
        lockedReason: locked,
      },
      {
        href: '#/association',
        label: 'Association',
        description: 'Relier chaque lettre à sa translittération.',
        lockedReason: locked,
      },
    ],
    extra: letterGrid(progress),
  });
}
