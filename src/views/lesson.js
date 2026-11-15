// Leçon courte (v10) : ce que lance « Continuer » sur le parcours (`#/lecon`), ou une étape
// ouverte de la carte (`#/lecon/:stepId`).
//   - 5 à 8 éléments de l'étape, nouveautés et révisions mêlées (voir core/lesson.js) ;
//   - une nouveauté est présentée sur une fiche, puis interrogée en fin de leçon ;
//   - après chaque réponse : juste ou faux tout de suite, avec la bonne réponse et le texte
//     arabe vocalisé ;
//   - un seul fil du début à la fin : pas d'écran de choix, la barre du bas est masquée ;
//   - écran de fin : éléments acquis, en cours, ratés ; « Réviser les … ratés » relance une
//     mini-session sur ces seuls éléments ; « Continuer » ramène au parcours.
// Une leçon menée jusqu'au bout compte pour la série de jours d'affilée (core/streak.js) ;
// la mini-session, non.
// Chaque réponse est enregistrée comme dans les exercices habituels (répétition espacée,
// éléments à revoir, historique des mots).

import { letters } from '../content/alphabet.js';
import { nouns, pronouns, rules } from '../content/grammar.js';
import { harakat } from '../content/harakat.js';
import { steps } from '../content/parcours.js';
import { words } from '../content/words.js';
import { choiceQuestion } from '../components/choiceQuestion.js';
import { arabic, h, replace } from '../components/dom.js';
import { ITEM_NOUNS, correctionCard, describeItem, introCard } from '../components/lessonCards.js';
import {
  buildLessonSteps,
  buildRetrySteps,
  chooseLessonTarget,
  missedIds,
  planLesson,
  summarizeLesson,
} from '../core/lesson.js';
import { buildLessonQuestion } from '../core/lessonQuestions.js';
import { notedWordIds } from '../core/notebook.js';
import { computeStepViews } from '../core/pathway.js';
import { markItemSeen, recordItemAnswer } from '../core/progress.js';
import { currentStreak, formatStreak, recordLessonDone } from '../core/streak.js';
import { navigate } from '../router.js';
import { getProgress, updateProgress } from '../store.js';

const CONTENT = { letters, harakat, words, rules, nouns, pronouns };
export const RULE_MODES = { ruleModes: Object.fromEntries(rules.map((r) => [r.id, r.modes])) };

/** Titre de la leçon quand elle porte sur les signes nécessaires à la lecture. */
const PREREQUISITE_TITLE = 'Les signes nécessaires à la lecture';

/** @type {import('../router.js').View} */
export function lessonView(container, { stepId } = {}) {
  const start = getProgress();
  const views = computeStepViews(start, steps, Date.now());
  const target = chooseLessonTarget(start, views, RULE_MODES, { stepId });

  if (!target) {
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Tout est à jour'),
        h(
          'p',
          null,
          'Toutes les étapes sont acquises et rien n’est à réviser pour l’instant. Revenez plus tard pour vos prochaines révisions.',
        ),
        h('a', { class: 'btn btn-primary', href: '#/pratiquer' }, 'Pratiquer'),
        h('a', { class: 'btn', href: '#/' }, 'Retour au parcours'),
      ),
    );
    return;
  }

  const { collection } = target;
  const title = target.prerequisite
    ? PREREQUISITE_TITLE
    : steps.find((s) => s.id === target.stepId).title;
  const items = planLesson(start, target, Date.now(), {
    // Les mots qui portent une note de prononciation ouvrent la leçon (décision 72).
    priorityIds: collection === 'words' ? notedWordIds(start, words) : [],
  });

  /** @type {import('../core/lesson.js').LessonStep[]} */
  let queue = buildLessonSteps(items);
  let position = 0;
  /** Dernière réponse connue de chaque question (la mini-session remplace les ratés). */
  /** @type {import('../core/lesson.js').LessonResult[]} */
  let results = [];
  /** Mini-session « réviser les éléments ratés » en cours. */
  let retrying = false;
  /** La leçon a déjà été comptée comme terminée. */
  let counted = false;
  const lessonIds = [...new Set(items.map((item) => item.id))];
  const itemNouns = ITEM_NOUNS[collection];

  /** En-tête de la leçon : quitter, avancement. */
  function header() {
    return h(
      'div',
      { class: 'lesson-head' },
      h(
        'button',
        {
          class: 'lesson-quit',
          type: 'button',
          'aria-label': 'Quitter la leçon',
          title: 'Quitter la leçon',
          onclick: () => {
            const message =
              'Quitter la leçon ? Vos réponses sont enregistrées, mais la leçon ne comptera pas comme terminée.';
            if (window.confirm(message)) navigate('/');
          },
        },
        h('span', { 'aria-hidden': 'true' }, '✕'),
      ),
      h(
        'div',
        {
          class: 'progress-bar lesson-progress',
          role: 'progressbar',
          'aria-label': 'Avancement de la leçon',
          'aria-valuemin': 0,
          'aria-valuemax': queue.length,
          'aria-valuenow': position,
        },
        h('span', { style: `width: ${Math.round((position / queue.length) * 100)}%` }),
      ),
      h('p', { class: 'muted lesson-count' }, `${position + 1} / ${queue.length}`),
    );
  }

  function next() {
    position += 1;
    if (position < queue.length) showStep();
    else showEnd();
  }

  function showStep() {
    const step = queue[position];
    if (step.kind === 'intro') showIntro(step);
    else showQuestion(step);
    window.scrollTo(0, 0);
  }

  /** Fiche d'une nouveauté : elle entre dans les révisions, sans être notée. */
  function showIntro(step) {
    updateProgress((p) => markItemSeen(p, collection, step.id, Date.now()));
    replace(
      container,
      header(),
      h('h1', { class: 'lesson-title' }, title),
      h('p', { class: 'badge' }, 'Nouveau'),
      introCard(collection, step.id),
      h(
        'button',
        { class: 'btn btn-primary', type: 'button', onclick: next },
        'J’ai compris, continuer',
      ),
    );
  }

  /** Question : la réponse est notée, la correction s'affiche tout de suite. */
  function showQuestion(step) {
    const question = buildLessonQuestion(collection, step.id, getProgress(), CONTENT);
    const isLast = position + 1 >= queue.length;
    const parts = choiceQuestion({
      choices: question.choices.map((c) => ({
        id: c.id,
        content: c.arabic
          ? arabic('span', c.label, { class: 'choice-arabic' })
          : [h('span', null, c.label), c.detail && h('span', { class: 'translit' }, c.detail)],
      })),
      correctId: question.correctId,
      choicesClass: question.choices.length === 3 ? 'choices-3' : '',
      onAnswer: (_choice, isCorrect) => {
        updateProgress((p) => recordItemAnswer(p, collection, step.id, isCorrect, Date.now()));
        results.push({ id: step.id, isCorrect });
        // La correction s'insère avant le bouton « Suivant ».
        parts.at(-1).before(correctionCard(question, isCorrect));
      },
      feedback: (isCorrect) => (isCorrect ? '✓ Juste !' : '✗ Faux.'),
      nextLabel: isLast ? (retrying ? 'Terminer la révision' : 'Terminer la leçon') : 'Suivant',
      onNext: next,
    });
    replace(
      container,
      header(),
      h(
        'h1',
        { class: 'lesson-title' },
        retrying ? `Révision : ${itemNouns.many} ${itemNouns.missed}` : title,
      ),
      h('p', { class: 'instruction' }, question.instruction),
      h(
        'section',
        { class: 'card center', 'aria-label': 'Question' },
        arabic('p', question.subject.text, { class: 'question-letter vocalized' }),
        question.subject.transliteration &&
          h('p', { class: 'reading' }, question.subject.transliteration),
        question.subject.translation &&
          h('p', { class: 'translation' }, `« ${question.subject.translation} »`),
      ),
      parts,
    );
  }

  /** Liste d'éléments d'un groupe du bilan. */
  function group(status, label, ids) {
    return h(
      'section',
      { class: 'lesson-group', dataset: { status }, 'aria-label': `${label} : ${ids.length}` },
      h('h2', null, `${label} `, h('span', { class: 'lesson-group-count' }, `(${ids.length})`)),
      ids.length === 0
        ? h('p', { class: 'muted small' }, 'Aucun.')
        : h(
            'ul',
            { class: 'lesson-items' },
            ids.map((id) => {
              const item = describeItem(collection, id);
              return h(
                'li',
                null,
                item.arabic && arabic('span', item.arabic, { class: 'vocalized-inline' }),
                h('span', null, item.label),
                item.detail && h('span', { class: 'muted small' }, item.detail),
              );
            }),
          ),
    );
  }

  /** Mini-session : une question sur chaque élément raté, et rien d'autre. */
  function startRetry(ids) {
    retrying = true;
    // Les réponses de la mini-session remplacent celles de la leçon pour ces éléments.
    results = results.filter((r) => !ids.includes(r.id));
    queue = buildRetrySteps(ids);
    position = 0;
    showStep();
  }

  /** Fin de la leçon (ou de la mini-session) : acquis, en cours, ratés. */
  function showEnd() {
    const now = Date.now();
    // Une leçon menée jusqu'au bout compte pour la série de jours ; la mini-session, non.
    if (!counted) {
      counted = true;
      updateProgress((p) => recordLessonDone(p, now));
    }
    const progress = getProgress();
    const summary = summarizeLesson(progress, collection, lessonIds, results);
    const missed = missedIds(results);
    const streak = currentStreak(progress.activity, now);
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, retrying ? 'Révision terminée' : 'Leçon terminée'),
        h('p', { class: 'muted' }, title),
        h(
          'p',
          { class: 'streak-chip', role: 'status' },
          h('span', { 'aria-hidden': 'true' }, '🔥 '),
          `Série : ${formatStreak(streak.days)}`,
        ),
      ),
      h(
        'section',
        { class: 'card stack', 'aria-label': 'Bilan de la leçon' },
        group('mastered', 'Acquis', summary.acquired),
        group('learning', 'En cours', summary.learning),
        group('missed', 'Ratés', summary.missed),
        h(
          'p',
          { class: 'muted small' },
          collection === 'words'
            ? 'Un mot est acquis après 3 bonnes réponses sans erreur, sur au moins 2 jours différents.'
            : 'Un élément est acquis après 4 bonnes réponses de suite, espacées dans le temps.',
        ),
      ),
      h(
        'div',
        { class: 'stack' },
        missed.length > 0 &&
          h(
            'button',
            { class: 'btn', type: 'button', onclick: () => startRetry(missed) },
            `Réviser les ${itemNouns.many} ${itemNouns.missed} (${missed.length})`,
          ),
        h('a', { class: 'btn btn-primary', href: '#/' }, 'Continuer'),
      ),
    );
    window.scrollTo(0, 0);
  }

  showStep();
}
