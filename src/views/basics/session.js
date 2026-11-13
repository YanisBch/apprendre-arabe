// Série d'exercices à choix multiple (v6), commune aux nouveaux exercices des bases :
// classement solaire / lunaire, transformation avec ال, sons proches, voyelles,
// erreurs fréquentes. Une question peut avoir plusieurs étapes ; elle n'est réussie que si
// toutes les étapes le sont, et la réponse n'est enregistrée qu'une fois, à la dernière.

import { audioButton } from '../../components/audioButton.js';
import { choiceQuestion } from '../../components/choiceQuestion.js';
import { arabic, h, replace } from '../../components/dom.js';

/**
 * @typedef {object} Choice
 * @property {string} id
 * @property {string} label
 * @property {boolean} [arabic] - le libellé est du texte arabe
 * @property {string} [detail] - précision affichée sous le libellé
 *
 * @typedef {object} Step
 * @property {string} instruction
 * @property {Choice[]} choices
 * @property {string} correctId
 * @property {string} [answerText] - bonne réponse en clair (correction d'une étape intermédiaire)
 *
 * @typedef {object} Exercise
 * @property {{ text?: string | null, transliteration?: string, translation?: string } | null} [subject]
 * @property {{ audio: string } | null} [audio] - élément dont on fait écouter le son
 * @property {HTMLElement | null} [subjectNode] - v7 : sujet déjà construit (verset surligné…)
 * @property {Step[]} steps
 * @property {string} explanation - correction affichée après la dernière étape
 */

/**
 * Le mot sur lequel porte la question.
 * @param {NonNullable<Exercise['subject']>} subject
 */
export function subjectCard(subject) {
  return h(
    'section',
    { class: 'card center', 'aria-label': 'Mot' },
    subject.text && arabic('p', subject.text, { class: 'example-text vocalized' }),
    subject.transliteration && h('p', { class: 'reading' }, subject.transliteration),
    subject.translation && h('p', { class: 'translation' }, `« ${subject.translation} »`),
  );
}

/** @param {Choice} c */
function choiceContent(c) {
  if (c.arabic) {
    return [
      arabic('span', c.label, { class: 'choice-arabic' }),
      c.detail && h('span', { class: 'translit' }, c.detail),
    ];
  }
  return [h('span', null, c.label), c.detail && h('span', { class: 'translit' }, c.detail)];
}

/**
 * Lance une série.
 * @template T
 * @param {HTMLElement} container
 * @param {object} options
 * @param {string} options.title
 * @param {() => T[]} options.plan - éléments de la série (appelée à chaque nouvelle série)
 * @param {(item: T) => Exercise} options.build
 * @param {(item: T, success: boolean) => void} options.record
 * @param {(item: T) => string} options.describe - libellé d'un élément raté (résultat)
 * @param {{ href: string, label: string }} options.back
 * @param {string | null} [options.notice] - précision affichée sous le titre
 * @param {HTMLElement | null} [options.intro] - v7 : élément affiché sous le titre à chaque question
 */
export function runSession(
  container,
  { title, plan, build, record, describe, back, notice = null, intro = null },
) {
  let items = plan();
  const session = { index: 0, score: 0, missed: [] };

  function header() {
    return [
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, title),
        h('p', { class: 'muted' }, `${session.index + 1} / ${items.length}`),
      ),
      notice && h('p', { class: 'notice' }, notice),
      intro,
    ];
  }

  function showItem() {
    const item = items[session.index];
    const exercise = build(item);
    let allCorrect = true;

    function showStep(stepIndex) {
      const step = exercise.steps[stepIndex];
      const isLastStep = stepIndex === exercise.steps.length - 1;
      const isLastItem = session.index + 1 >= items.length;
      replace(
        container,
        ...header(),
        exercise.steps.length > 1 &&
          h('p', { class: 'muted' }, `Étape ${stepIndex + 1} sur ${exercise.steps.length}`),
        h('p', { class: 'instruction' }, step.instruction),
        exercise.subjectNode ?? (exercise.subject && subjectCard(exercise.subject)),
        exercise.audio && h('div', { class: 'center' }, audioButton(exercise.audio)),
        choiceQuestion({
          choices: step.choices.map((c) => ({ id: c.id, content: choiceContent(c) })),
          correctId: step.correctId,
          choicesClass:
            step.choices.length === 2 ? 'choices-2' : step.choices.length === 3 ? 'choices-3' : '',
          onAnswer: (_id, isCorrect) => {
            allCorrect = allCorrect && isCorrect;
            if (!isLastStep) return;
            record(item, allCorrect);
            if (allCorrect) session.score += 1;
            else session.missed.push(item);
          },
          feedback: (isCorrect) => {
            if (!isLastStep) {
              return isCorrect
                ? 'Bonne réponse.'
                : `La bonne réponse était : ${step.answerText ?? step.correctId}.`;
            }
            return `${isCorrect && allCorrect ? 'Bravo ! ' : ''}${exercise.explanation}`;
          },
          nextLabel: !isLastStep
            ? `Étape ${stepIndex + 2}`
            : isLastItem
              ? 'Voir le résultat'
              : 'Question suivante',
          onNext: () => {
            if (!isLastStep) {
              showStep(stepIndex + 1);
              return;
            }
            session.index += 1;
            if (session.index < items.length) showItem();
            else showResults();
          },
        }),
      );
    }

    showStep(0);
  }

  function showResults() {
    const missed = [...new Set(session.missed.map(describe))];
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        h('p', { class: 'mastery-percent' }, `${session.score} / ${items.length}`),
        missed.length > 0 && [
          h('p', null, 'À revoir (ces éléments reviendront plus souvent) :'),
          h(
            'ul',
            { class: 'results-list' },
            missed.map((label) => h('li', null, label)),
          ),
        ],
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: () => {
              items = plan();
              Object.assign(session, { index: 0, score: 0, missed: [] });
              showItem();
            },
          },
          'Nouvelle série',
        ),
        h('a', { class: 'btn', href: back.href }, back.label),
      ),
    );
  }

  if (items.length === 0) {
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, title),
        h('p', null, 'Rien à proposer pour l’instant.'),
        h('a', { class: 'btn btn-primary', href: back.href }, back.label),
      ),
    );
    return;
  }
  showItem();
}
