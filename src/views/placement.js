// Test de positionnement (v4) : 2 questions par étape disponible, 10 au plus.
// Il s'arrête à la première erreur. Les étapes réussies sont marquées comme acquises,
// sans rien enregistrer dans la répétition espacée.

import { letters } from '../content/alphabet.js';
import { harakat } from '../content/harakat.js';
import { words } from '../content/words.js';
import { nouns, pronouns, rules } from '../content/grammar.js';
import { steps as allSteps } from '../content/parcours.js';
import { append, arabic, h, replace } from '../components/dom.js';
import { choiceQuestion } from '../components/choiceQuestion.js';
import { applyPlacement, skipPlacement } from '../core/pathway.js';
import {
  PLACEMENT_QUESTIONS_PER_STEP,
  buildPlacementQuestions,
  evaluatePlacement,
  placementSteps,
  shouldContinuePlacement,
} from '../core/placement.js';
import { navigate } from '../router.js';
import { updateProgress } from '../store.js';
import { subjectCard } from './grammar/practice.js';

const CONTENT = { letters, harakat, words, rules, nouns, pronouns };

/** @type {import('../router.js').View} */
export function placementView(container) {
  const steps = placementSteps(allSteps);
  const maxQuestions = steps.length * PLACEMENT_QUESTIONS_PER_STEP;
  /** @type {Record<string, boolean[]>} */
  const answers = {};
  let stepIndex = 0;
  let questions = [];
  let questionIndex = 0;
  let asked = 0;

  function showIntro() {
    append(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Test de positionnement'),
        h(
          'p',
          null,
          `Vous connaissez déjà un peu l’arabe ? Répondez à ${maxQuestions} questions au plus. Les étapes que vous maîtrisez seront marquées comme acquises.`,
        ),
        h(
          'p',
          { class: 'muted' },
          'Le test suit l’ordre du parcours et s’arrête à la première erreur. Vos réponses ne comptent pas dans vos révisions.',
        ),
        h(
          'button',
          { class: 'btn btn-primary', type: 'button', onclick: startStep },
          'Commencer le test',
        ),
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onclick: () => {
              updateProgress((p) => skipPlacement(p, Date.now()));
              navigate('/');
            },
          },
          'Passer et commencer depuis le début',
        ),
      ),
    );
  }

  function startStep() {
    const step = steps[stepIndex];
    questions = buildPlacementQuestions(step, CONTENT);
    questionIndex = 0;
    answers[step.id] = [];
    showQuestion();
  }

  function showQuestion() {
    const step = steps[stepIndex];
    const question = questions[questionIndex];
    const correct = question.choices.find((c) => c.id === question.correctId);

    replace(
      container,
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Test de positionnement'),
        h('p', { class: 'muted' }, `Question ${asked + 1} sur ${maxQuestions} au plus`),
      ),
      h('p', { class: 'muted' }, `Étape : ${step.title}`),
      h('p', { class: 'instruction' }, question.instruction),
      subjectCard(question.subject),
      choiceQuestion({
        choices: question.choices.map((c) => ({
          id: c.id,
          content: c.arabic ? arabic('span', c.label, { class: 'choice-arabic' }) : c.label,
        })),
        correctId: question.correctId,
        choicesClass: question.choices.length === 3 ? 'choices-3' : '',
        onAnswer: (_id, isCorrect) => answers[step.id].push(isCorrect),
        feedback: (isCorrect) =>
          isCorrect ? 'Bonne réponse.' : `La bonne réponse était : ${correct.label}.`,
        nextLabel: 'Continuer',
        onNext,
      }),
    );
  }

  function onNext() {
    asked += 1;
    const results = answers[steps[stepIndex].id];
    if (!shouldContinuePlacement(results)) return finish();
    questionIndex += 1;
    if (questionIndex < questions.length) return showQuestion();
    stepIndex += 1;
    if (stepIndex < steps.length) return startStep();
    return finish();
  }

  function finish() {
    const validated = evaluatePlacement(steps, answers);
    updateProgress((p) => applyPlacement(p, validated, Date.now()));
    const titles = steps.filter((s) => validated.includes(s.id)).map((s) => s.title);
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        titles.length > 0
          ? [
              h('p', null, 'Étapes validées, marquées comme acquises :'),
              h(
                'ul',
                { class: 'results-list' },
                titles.map((t) => h('li', null, `✓ ${t}`)),
              ),
            ]
          : h('p', null, 'Aucune étape validée : vous commencez le parcours depuis le début.'),
        h('a', { class: 'btn btn-primary', href: '#/' }, 'Voir mon parcours'),
      ),
    );
  }

  showIntro();
}
