// Leçon courte (v10) : ce que lance « Continuer » sur le parcours (`#/lecon`), ou une étape
// ouverte de la carte (`#/lecon/:stepId`).
//   - 5 à 8 éléments de l'étape, nouveautés et révisions mêlées (voir core/lesson.js) ;
//   - une nouveauté est présentée sur une fiche, puis interrogée en fin de leçon ;
//   - après chaque réponse : juste ou faux tout de suite, avec la bonne réponse et le texte
//     arabe vocalisé ;
//   - un seul fil du début à la fin : pas d'écran de choix, la barre du bas est masquée.
// Chaque réponse est enregistrée comme dans les exercices habituels (répétition espacée,
// éléments à revoir, historique des mots).

import { letters } from '../content/alphabet.js';
import { nouns, pronouns, rules } from '../content/grammar.js';
import { harakat } from '../content/harakat.js';
import { steps } from '../content/parcours.js';
import { words } from '../content/words.js';
import { choiceQuestion } from '../components/choiceQuestion.js';
import { arabic, h, replace } from '../components/dom.js';
import { correctionCard, introCard } from '../components/lessonCards.js';
import { buildLessonSteps, chooseLessonTarget, planLesson } from '../core/lesson.js';
import { buildLessonQuestion } from '../core/lessonQuestions.js';
import { notedWordIds } from '../core/notebook.js';
import { computeStepViews } from '../core/pathway.js';
import { markItemSeen, recordItemAnswer } from '../core/progress.js';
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
  const queue = buildLessonSteps(items);
  let position = 0;
  /** @type {import('../core/lesson.js').LessonResult[]} */
  const results = [];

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
      nextLabel: isLast ? 'Terminer la leçon' : 'Suivant',
      onNext: next,
    });
    replace(
      container,
      header(),
      h('h1', { class: 'lesson-title' }, title),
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

  /** Fin de la leçon. */
  function showEnd() {
    const correct = results.filter((r) => r.isCorrect).length;
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Leçon terminée'),
        h('p', null, `${title} : ${correct} bonne(s) réponse(s) sur ${results.length}.`),
        h('a', { class: 'btn btn-primary', href: '#/' }, 'Continuer'),
      ),
    );
    window.scrollTo(0, 0);
  }

  showStep();
}
