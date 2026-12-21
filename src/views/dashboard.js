// Écran d'accueil : la carte du parcours (v10, à la place du tableau de bord de la v4).
//   - une carte verticale, une étape par nœud, avec son état lisible sans la couleur (icône et
//     libellé) : acquise, en cours, à faire, verrouillée (avec la raison du verrou et ce qu'il
//     faut faire pour le lever) ;
//   - une barre de progression (pourcentage global du parcours) et la série de jours d'affilée ;
//   - un bouton principal « Continuer », fixé en bas, qui lance une leçon courte sur l'étape
//     choisie par nextActivity (voir core/lesson.js) ; toucher une étape ouverte lance une
//     leçon sur cette étape.
// Les modes secondaires sont dans « Pratiquer », les données dans « Réglages ».
// Le test de positionnement reste proposé aux nouveaux utilisateurs.

import { steps } from '../content/parcours.js';
import { lexicon, quranWordCount } from '../content/comprehension.js';
import { append, h } from '../components/dom.js';
import { masterySummary } from '../components/masteryControl.js';
import { formatPercent, quranCoverage } from '../core/comprehension.js';
import { chooseLessonTarget, planLesson } from '../core/lesson.js';
import {
  STEP_STATUS,
  computeGlobalPercent,
  computeStepViews,
  shouldOfferPlacement,
  skipPlacement,
} from '../core/pathway.js';
import { NODE_STATUS, buildMapNodes } from '../core/pathwayMap.js';
import { currentStreak, formatStreak } from '../core/streak.js';
import { summarizeWordMastery } from '../core/wordMastery.js';
import { getProgress, isPersistent, updateProgress } from '../store.js';
import { RULE_MODES } from './lesson.js';

/** Icône et libellé de chaque état : l'état se lit sans la couleur. */
export const STATUS_DISPLAY = {
  [STEP_STATUS.TODO]: { icon: '○', label: 'À faire' },
  [STEP_STATUS.IN_PROGRESS]: { icon: '◐', label: 'En cours' },
  [STEP_STATUS.ACQUIRED]: { icon: '✓', label: 'Acquise' },
  [STEP_STATUS.LOCKED]: { icon: '🔒', label: 'Verrouillée' },
  [STEP_STATUS.SOON]: { icon: '…', label: 'Bientôt disponible' },
  [NODE_STATUS.OPEN]: { icon: '📖', label: 'Ouverte, non notée' },
};

/**
 * Une étape de la carte.
 * @param {import('../core/pathwayMap.js').MapNode} node
 * @param {number} position - numéro de l'étape (1, 2…)
 * @param {import('../core/progress.js').Progress} progress
 */
function stepNode(node, position, progress) {
  const { view, status } = node;
  const { step } = view;
  const display = STATUS_DISPLAY[status];
  const headingId = `step-${step.id}`;
  const tracked = step.available && step.collection;

  return h(
    'li',
    { class: 'map-node', dataset: { status }, 'aria-labelledby': headingId },
    h('span', { class: 'map-marker', 'aria-hidden': 'true' }, display.icon),
    h(
      'div',
      { class: 'map-body' },
      h('h2', { id: headingId, class: 'map-title' }, `${position}. ${step.title}`),
      h('p', { class: 'map-status' }, display.label),
      h('p', { class: 'map-objective' }, step.objective),
      tracked &&
        status !== STEP_STATUS.LOCKED && [
          h(
            'div',
            {
              class: 'progress-bar',
              role: 'progressbar',
              'aria-label': `${step.title} : pourcentage maîtrisé`,
              'aria-valuemin': 0,
              'aria-valuemax': 100,
              'aria-valuenow': view.percent,
            },
            h('span', { style: `width: ${view.percent}%` }),
          ),
          h(
            'p',
            { class: 'muted map-figures' },
            `${view.percent} % maîtrisé · seuil ${step.threshold} %`,
          ),
        ],
      // Mots : la maîtrise réelle, calculée sur l'historique des réponses (décision 76).
      step.collection === 'words' &&
        status !== STEP_STATUS.LOCKED &&
        masterySummary(summarizeWordMastery(progress, step.itemIds)),
      view.acquiredBy === 'positionnement' &&
        h('p', { class: 'map-detail' }, 'Validée par le test de positionnement.'),
      status === NODE_STATUS.OPEN &&
        h('p', { class: 'muted map-figures' }, 'Lecture libre : cette étape n’est pas notée.'),
      node.lockReason && h('p', { class: 'map-detail' }, node.lockReason),
      node.action &&
        h(
          'a',
          {
            class: 'map-action',
            href: node.action.href,
            'aria-label': `${node.action.label} : ${step.title}`,
          },
          node.action.label,
          h('span', { 'aria-hidden': 'true' }, '→'),
        ),
    ),
  );
}

/** @type {import('../router.js').View} */
export function dashboardView(container) {
  const now = Date.now();
  const progress = getProgress();
  const views = computeStepViews(progress, steps, now);
  const global = computeGlobalPercent(views);
  const available = views.filter((v) => v.step.available);
  const acquiredCount = available.filter((v) => v.acquiredBy).length;
  const offerPlacement = shouldOfferPlacement(progress);
  const streak = currentStreak(progress.activity, now);
  const target = chooseLessonTarget(progress, views, RULE_MODES);
  const lessonLength = target ? planLesson(progress, target, now).length : 0;
  const targetTitle = target ? steps.find((s) => s.id === target.stepId).title : '';

  const redraw = () => {
    container.replaceChildren();
    dashboardView(container);
  };

  let streakDetail = 'Terminez une leçon aujourd’hui pour commencer une série.';
  if (streak.days > 0) {
    streakDetail = streak.doneToday
      ? 'Leçon du jour faite.'
      : 'Faites une leçon aujourd’hui pour garder votre série.';
  }

  append(
    container,
    !isPersistent() &&
      h(
        'p',
        { class: 'notice', role: 'status' },
        'Votre progression ne peut pas être enregistrée sur cet appareil (stockage indisponible).',
      ),

    offerPlacement &&
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'welcome-title' },
        h('h2', { id: 'welcome-title' }, 'Bienvenue !'),
        h(
          'p',
          null,
          'Vous connaissez déjà un peu l’arabe ? Un court test permet de passer directement aux étapes qui vous conviennent.',
        ),
        h('a', { class: 'btn btn-primary', href: '#/positionnement' }, 'Passer le test'),
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onclick: () => {
              updateProgress((p) => skipPlacement(p, Date.now()));
              redraw();
            },
          },
          'Commencer depuis le début',
        ),
      ),

    h(
      'section',
      { class: 'card stack map-summary', 'aria-labelledby': 'pathway-title' },
      h('h1', { id: 'pathway-title' }, 'Mon parcours'),
      h(
        'div',
        {
          class: 'progress-bar',
          role: 'progressbar',
          'aria-label': 'Progression globale dans le parcours',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': global,
        },
        h('span', { style: `width: ${global}%` }),
      ),
      h(
        'p',
        { class: 'muted' },
        `${global} % du parcours · ${acquiredCount} étape${acquiredCount > 1 ? 's' : ''} acquise${acquiredCount > 1 ? 's' : ''} sur ${available.length}`,
      ),
      h(
        'p',
        { class: 'streak-chip' },
        h('span', { 'aria-hidden': 'true' }, '🔥'),
        `Série : ${formatStreak(streak.days)}`,
      ),
      h('p', { class: 'muted small' }, streakDetail),
    ),

    // v12 : le sens des mots, en parallèle de la lecture.
    h(
      'section',
      { class: 'card stack', 'aria-labelledby': 'understand-title' },
      h('h2', { id: 'understand-title' }, 'Comprendre le Coran'),
      h(
        'p',
        null,
        `Vous comprenez ${formatPercent(quranCoverage(progress, lexicon, quranWordCount))} des mots du Coran.`,
      ),
      h('a', { class: 'btn', href: '#/comprendre' }, 'Apprendre le sens'),
    ),

    h(
      'ol',
      { class: 'map', 'aria-label': 'Étapes du parcours' },
      buildMapNodes(views).map((node, i) => stepNode(node, i + 1, progress)),
    ),

    // Bouton « Continuer », fixé au-dessus de la barre de navigation.
    h('div', { class: 'continue-spacer', 'aria-hidden': 'true' }),
    h(
      'div',
      { class: 'continue-bar' },
      target
        ? h(
            'a',
            {
              class: 'btn btn-primary btn-continue',
              href: '#/lecon',
              'aria-describedby': 'continue-detail',
            },
            'Continuer',
          )
        : h('button', { class: 'btn btn-continue', type: 'button', disabled: true }, 'Continuer'),
      h(
        'p',
        { id: 'continue-detail', class: 'continue-detail' },
        target
          ? `${targetTitle} · ${target.kind === 'review' ? 'révision' : 'leçon'} de ${lessonLength} éléments`
          : 'Tout est à jour : revenez plus tard pour vos prochaines révisions.',
      ),
    ),
  );
}
