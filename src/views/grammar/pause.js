// Lecture en pause : pour chaque mot, choisir d'abord sa lecture en liaison,
// puis sa lecture en pause. Le mot n'est réussi que si les deux réponses sont justes.

import { nouns, rulesForMode } from '../../content/grammar.js';
import { h, replace } from '../../components/dom.js';
import { choiceQuestion } from '../../components/choiceQuestion.js';
import { buildPauseQuestion } from '../../core/grammar/questions.js';
import { recordItemAnswer } from '../../core/progress.js';
import { pickLetters } from '../../core/spacedRepetition.js';
import { canPracticeRules } from '../../core/unlocks.js';
import { getProgress, updateProgress } from '../../store.js';
import { renderLocked } from '../locked.js';
import { seenRuleStates, subjectCard } from './practice.js';

/** Nombre de mots par série. */
export const PAUSE_WORDS_PER_SESSION = 6;

/** @type {import('../../router.js').View} */
export function pauseView(container) {
  if (!canPracticeRules(getProgress(), rulesForMode('pause'))) {
    renderLocked(container, 'Lecture en pause', {
      message: 'Lisez d’abord l’explication de la règle de pause ou de la tā’ marbūṭa.',
      href: '#/grammaire/regle/pause',
      linkLabel: 'Règle de la pause',
    });
    return;
  }

  const session = { index: 0, score: 0 };

  function header() {
    return h(
      'div',
      { class: 'exercise-head' },
      h('h1', null, 'Lecture en pause'),
      h('p', { class: 'muted' }, `${session.index + 1} / ${PAUSE_WORDS_PER_SESSION}`),
    );
  }

  function showWord() {
    const [ruleId] = pickLetters(seenRuleStates('pause'), 1, Date.now());
    const question = buildPauseQuestion(ruleId, nouns);
    let liaisonCorrect = false;

    replace(
      container,
      header(),
      h(
        'p',
        { class: 'muted' },
        'Étape 1 : en liaison (on enchaîne avec le mot suivant), ce mot se lit…',
      ),
      subjectCard({ text: question.word.text, translation: question.word.translation }),
      choiceQuestion({
        choices: question.liaison.choices.map((c) => ({ id: c.id, content: c.label })),
        correctId: question.liaison.correctId,
        onAnswer: (_id, isCorrect) => (liaisonCorrect = isCorrect),
        feedback: (isCorrect) =>
          `${isCorrect ? 'Bravo ! ' : ''}En liaison : ${question.liaison.correctId}.`,
        nextLabel: 'Étape 2 : en pause',
        onNext: () => showPauseStep(question, ruleId, liaisonCorrect),
      }),
    );
  }

  function showPauseStep(question, ruleId, liaisonCorrect) {
    const isLast = session.index + 1 >= PAUSE_WORDS_PER_SESSION;
    replace(
      container,
      header(),
      h('p', { class: 'muted' }, 'Étape 2 : en pause (on s’arrête à la fin du mot), il se lit…'),
      subjectCard({ text: question.word.text, translation: question.word.translation }),
      choiceQuestion({
        choices: question.pause.choices.map((c) => ({ id: c.id, content: c.label })),
        correctId: question.pause.correctId,
        onAnswer: (_id, isCorrect) => {
          const success = liaisonCorrect && isCorrect;
          updateProgress((p) => recordItemAnswer(p, 'grammar', ruleId, success, Date.now()));
          if (success) session.score += 1;
        },
        feedback: (isCorrect) =>
          `${isCorrect ? 'Bravo ! ' : ''}En pause : ${question.pause.correctId} (en liaison : ${question.liaison.correctId}).`,
        nextLabel: isLast ? 'Voir le résultat' : 'Mot suivant',
        onNext: () => {
          session.index += 1;
          if (session.index < PAUSE_WORDS_PER_SESSION) showWord();
          else showResults();
        },
      }),
    );
  }

  function showResults() {
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        h('p', { class: 'mastery-percent' }, `${session.score} / ${PAUSE_WORDS_PER_SESSION}`),
        h('p', null, 'mots lus correctement en liaison et en pause.'),
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: () => {
              Object.assign(session, { index: 0, score: 0 });
              showWord();
            },
          },
          'Nouvelle série',
        ),
        h('a', { class: 'btn', href: '#/grammaire' }, 'Retour à la grammaire'),
      ),
    );
  }

  showWord();
}
