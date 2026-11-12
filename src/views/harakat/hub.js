// Page du module Harakāt : indicateur, exercices et grille des 11 signes.

import { harakaIds, harakat } from '../../content/harakat.js';
import { arabic, h } from '../../components/dom.js';
import { computeCollectionStats, getStates, letterStatus } from '../../core/progress.js';
import { MIN_HARAKAT_FOR_EXERCISES, canPracticeHarakat, canReadWords } from '../../core/unlocks.js';
import { getProgress } from '../../store.js';
import { renderHub } from '../hub.js';

const STATUS_LABELS = { new: 'pas encore vu', learning: 'en cours', mastered: 'maîtrisé' };

/** @type {import('../../router.js').View} */
export function harakatHubView(container) {
  const progress = getProgress();
  const states = getStates(progress, 'harakat');
  renderHub(container, {
    title: 'Harakāt',
    intro: 'Les signes qui notent les voyelles, leur absence et le redoublement des consonnes.',
    meterLabel: 'Harakāt',
    stats: computeCollectionStats(progress, 'harakat', harakaIds, Date.now()),
    entries: [
      {
        href: '#/harakat/decouverte',
        label: 'Découverte',
        description: 'Chaque signe, sa position, son son et un exemple.',
      },
      {
        href: '#/harakat/reconnaissance',
        label: 'Reconnaissance',
        description: 'Identifier le signe porté par une lettre, parmi 4 propositions.',
        lockedReason: canPracticeHarakat(progress)
          ? null
          : `Découvrez au moins ${MIN_HARAKAT_FOR_EXERCISES} signes pour débloquer cet exercice.`,
      },
      // v6 : leçon sur les voyelles et les signes d'appui, et trois exercices.
      {
        href: '#/harakat/voyelles',
        label: 'Voyelles et signes d’appui',
        description:
          'Les voyelles brèves sur chaque lettre, les voyelles longues, sukūn, shadda et tanwīn.',
      },
      {
        href: '#/harakat/lire',
        label: 'Identifier et lire',
        description: 'Reconnaître la voyelle d’une lettre, la lire, distinguer brève et longue.',
        lockedReason: canPracticeHarakat(progress)
          ? null
          : `Découvrez au moins ${MIN_HARAKAT_FOR_EXERCISES} signes pour débloquer cet exercice.`,
      },
      {
        href: '#/harakat/dictee',
        label: 'Dictée des voyelles',
        description: 'Retrouver la vocalisation d’un mot, lettre par lettre.',
        lockedReason: canReadWords(progress)
          ? null
          : 'Découvrez d’abord fatḥa, ḍamma, kasra et sukūn.',
      },
      {
        href: '#/harakat/erreurs',
        label: 'Erreurs fréquentes',
        description: 'Trouver la lettre mal vocalisée dans un mot, puis la corriger.',
        lockedReason: canReadWords(progress)
          ? null
          : 'Découvrez d’abord fatḥa, ḍamma, kasra et sukūn.',
      },
    ],
    extra: h(
      'section',
      { class: 'card', 'aria-labelledby': 'signs-title' },
      h('h2', { id: 'signs-title' }, 'Les 11 signes'),
      h(
        'ul',
        { class: 'letter-grid sign-grid' },
        harakat.map((haraka) => {
          const status = letterStatus(states[haraka.id]);
          return h(
            'li',
            null,
            h(
              'a',
              {
                class: 'letter-tile',
                href: `#/harakat/decouverte/${haraka.id}`,
                dataset: { status },
                'aria-label': `${haraka.name.fr}, ${STATUS_LABELS[status]}`,
              },
              arabic('span', haraka.example.text, { 'aria-hidden': 'true' }),
            ),
          );
        }),
      ),
    ),
  });
}
