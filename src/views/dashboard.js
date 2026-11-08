// Écran d'accueil : pourcentage de l'alphabet maîtrisé, grille des lettres,
// accès aux trois modes d'exercice (v1), et indicateurs séparés pour les
// harakāt et les mots (v2).

import { letterIds, letters } from '../content/alphabet.js';
import { ruleIds } from '../content/grammar.js';
import { harakaIds } from '../content/harakat.js';
import { wordIds } from '../content/words.js';
import { append, arabic, h } from '../components/dom.js';
import { masteryMeter } from '../components/masteryMeter.js';
import {
  MIN_LETTERS_FOR_EXERCISES,
  canPractice,
  computeCollectionStats,
  computeStats,
  letterStatus,
} from '../core/progress.js';
import { getProgress, isPersistent, resetProgress } from '../store.js';
import { navigate } from '../router.js';

const STATUS_LABELS = {
  new: 'pas encore vue',
  learning: 'en cours',
  mastered: 'maîtrisée',
};

/** Première lettre jamais découverte, ou la première de l'alphabet. */
function nextLetterToDiscover(progress) {
  return letters.find((l) => !progress.letters[l.id]) ?? letters[0];
}

/** @type {import('../router.js').View} */
export function dashboardView(container) {
  const progress = getProgress();
  const stats = computeStats(progress, letterIds, Date.now());
  const practiceUnlocked = canPractice(progress);
  const next = nextLetterToDiscover(progress);

  const exerciseLink = (path, label) =>
    practiceUnlocked
      ? h('a', { class: 'btn', href: `#${path}` }, label)
      : h('button', { class: 'btn', type: 'button', disabled: true }, label);

  append(
    container,
    !isPersistent() &&
      h(
        'p',
        { class: 'notice', role: 'status' },
        'Votre progression ne peut pas être enregistrée sur cet appareil (stockage indisponible).',
      ),

    h(
      'section',
      { class: 'card mastery', 'aria-labelledby': 'mastery-title' },
      h('h1', { id: 'mastery-title' }, 'Alphabet maîtrisé'),
      h('p', { class: 'mastery-percent' }, `${stats.masteryPercent} %`),
      h(
        'div',
        {
          class: 'progress-bar',
          role: 'progressbar',
          'aria-label': 'Pourcentage de l’alphabet maîtrisé',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': stats.masteryPercent,
        },
        h('span', { style: `width: ${stats.masteryPercent}%` }),
      ),
      h(
        'dl',
        { class: 'stats' },
        h('div', null, h('dt', null, 'Découvertes'), h('dd', null, `${stats.seen}/${stats.total}`)),
        h('div', null, h('dt', null, 'Maîtrisées'), h('dd', null, stats.mastered)),
        h('div', null, h('dt', null, 'À réviser'), h('dd', null, stats.due)),
      ),
    ),

    h(
      'section',
      { class: 'card stack', 'aria-labelledby': 'practice-title' },
      h('h2', { id: 'practice-title' }, 'S’entraîner'),
      h(
        'a',
        { class: 'btn btn-primary', href: `#/decouverte/${next.id}` },
        stats.seen === 0 ? 'Commencer la découverte' : 'Continuer la découverte',
      ),
      !practiceUnlocked &&
        h(
          'p',
          { class: 'muted' },
          `Découvrez au moins ${MIN_LETTERS_FOR_EXERCISES} lettres pour débloquer les exercices.`,
        ),
      h(
        'div',
        { class: 'row' },
        exerciseLink('/reconnaissance', 'Reconnaissance'),
        exerciseLink('/association', 'Association'),
      ),
    ),

    readingCard(progress),
    grammarCard(progress),

    h(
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
    ),

    h(
      'button',
      {
        class: 'btn btn-danger',
        type: 'button',
        onclick: () => {
          if (window.confirm('Effacer toute votre progression ? Cette action est définitive.')) {
            resetProgress();
            navigate('/');
            // Le hash ne change pas si l'on est déjà sur l'accueil : on redessine.
            container.replaceChildren();
            dashboardView(container);
          }
        },
      },
      'Réinitialiser ma progression',
    ),
  );
}

/**
 * Carte des modules de la v2 : un indicateur pour les harakāt, un pour les mots.
 * @param {import('../core/progress.js').Progress} progress
 */
function readingCard(progress) {
  const now = Date.now();
  return h(
    'section',
    { class: 'card stack', 'aria-labelledby': 'reading-title' },
    h('h2', { id: 'reading-title' }, 'Harakāt et lecture'),
    masteryMeter('Harakāt', computeCollectionStats(progress, 'harakat', harakaIds, now)),
    masteryMeter('Mots', computeCollectionStats(progress, 'words', wordIds, now)),
    h(
      'div',
      { class: 'row' },
      h('a', { class: 'btn', href: '#/harakat' }, 'Harakāt'),
      h('a', { class: 'btn', href: '#/lecture' }, 'Lecture'),
    ),
  );
}

/**
 * Carte du module de la v3 : un indicateur pour la grammaire (règles maîtrisées).
 * @param {import('../core/progress.js').Progress} progress
 */
function grammarCard(progress) {
  return h(
    'section',
    { class: 'card stack', 'aria-labelledby': 'grammar-title' },
    h('h2', { id: 'grammar-title' }, 'Grammaire'),
    masteryMeter('Règles', computeCollectionStats(progress, 'grammar', ruleIds, Date.now())),
    h('a', { class: 'btn', href: '#/grammaire' }, 'Grammaire'),
  );
}
