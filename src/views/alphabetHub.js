// Page du module Alphabet : regroupe les trois modes de la v1, inchangés.

import { letterIds } from '../content/alphabet.js';
import { MIN_LETTERS_FOR_EXERCISES, canPractice, computeStats } from '../core/progress.js';
import { getProgress } from '../store.js';
import { renderHub } from './hub.js';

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
  });
}
