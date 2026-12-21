// Page du module Lecture : indicateur des mots, exercices et liste des mots.
// v9 : la couleur de chaque mot de la liste suit son état de maîtrise (historique des réponses,
// voir core/wordMastery.js) ; l'indicateur, lui, reste celui du parcours (niveau ≥ 4).

import { words, wordIds } from '../../content/words.js';
import { arabic, h } from '../../components/dom.js';
import { computeCollectionStats } from '../../core/progress.js';
import { MIN_WORDS_FOR_DICTATION, canDictate, canReadWords } from '../../core/unlocks.js';
import { MASTERY_LABELS, vocabularyKey, wordMasteryStatus } from '../../core/wordMastery.js';
import { getProgress } from '../../store.js';
import { renderHub } from '../hub.js';

// v11 : niveau 3 (5 lettres et plus) ; le niveau 2 ne contient plus que des mots de 4 lettres.
const LEVEL_TITLES = {
  1: 'Niveau 1 · 2 à 3 lettres',
  2: 'Niveau 2 · 4 lettres',
  3: 'Niveau 3 · 5 lettres et plus',
};
const LEVELS = Object.keys(LEVEL_TITLES).map(Number);

/** @type {import('../../router.js').View} */
export function readingHubView(container) {
  const progress = getProgress();
  const readingLocked = canReadWords(progress)
    ? null
    : 'Découvrez d’abord la fatḥa, la ḍamma, la kasra et le sukūn (module Harakāt).';

  renderHub(container, {
    title: 'Lecture',
    intro: 'Lire des mots vocalisés, lettre par lettre puis en entier.',
    meterLabel: 'Mots',
    stats: computeCollectionStats(progress, 'words', wordIds, Date.now()),
    entries: [
      {
        href: '#/lecture/guidee',
        label: 'Lecture guidée',
        description: 'Découvrir de nouveaux mots lettre par lettre, et réviser ceux déjà lus.',
        lockedReason: readingLocked,
      },
      {
        href: '#/lecture/dictee',
        label: 'Dictée visuelle',
        description: 'Reconstituer un mot à partir de ses lettres vocalisées.',
        lockedReason:
          readingLocked ??
          (canDictate(progress)
            ? null
            : `Lisez au moins ${MIN_WORDS_FOR_DICTATION} mots en lecture guidée pour débloquer la dictée.`),
      },
      {
        href: '#/lecture/fatiha',
        label: 'Al-Fātiḥa',
        description: 'Lecture guidée des premiers versets (texte en cours de validation).',
      },
      {
        href: '#/lecture/libre',
        label: 'Lecture libre',
        description: 'Un verset en grand, à lire à son rythme, puis à marquer comme lu.',
      },
      // v7
      {
        href: '#/lecture/ecouter',
        label: 'Écouter et répéter',
        description:
          'Lecture pas à pas, mot en surbrillance, répétition en boucle et enregistrement de sa voix.',
      },
    ],
    extra: h(
      'section',
      { class: 'card', 'aria-labelledby': 'words-title' },
      h('h2', { id: 'words-title' }, 'Les mots'),
      LEVELS.map((level) => [
        h('h3', { class: 'muted level-title' }, LEVEL_TITLES[level]),
        h(
          'ul',
          { class: 'word-list' },
          words
            .filter((w) => w.level === level)
            .map((word) => {
              const status = wordMasteryStatus(progress, vocabularyKey(word.id));
              return h(
                'li',
                {
                  class: 'word-chip',
                  dataset: { status },
                  'aria-label': `${word.transliteration}, ${MASTERY_LABELS[status].toLowerCase()}`,
                },
                arabic('span', word.text, { 'aria-hidden': 'true' }),
              );
            }),
        ),
      ]),
      h(
        'ul',
        { class: 'legend' },
        h('li', { class: 'new' }, MASTERY_LABELS.new),
        h('li', { class: 'learning' }, MASTERY_LABELS.learning),
        h('li', { class: 'mastered' }, MASTERY_LABELS.mastered),
      ),
    ),
  });
}
