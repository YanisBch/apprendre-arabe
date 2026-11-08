// Exercices de grammaire à choix multiple : Application et Identification.
// Les règles sont tirées par répétition espacée parmi celles déjà expliquées ;
// chaque réponse est enregistrée sur la règle de la question.

import { getRule, nouns, pronouns, rulesForMode } from '../../content/grammar.js';
import { arabic, h, replace } from '../../components/dom.js';
import { choiceQuestion } from '../../components/choiceQuestion.js';
import {
  buildApplicationQuestion,
  buildIdentificationQuestion,
} from '../../core/grammar/questions.js';
import { getStates, recordItemAnswer } from '../../core/progress.js';
import { pickLetters } from '../../core/spacedRepetition.js';
import { canPracticeRules } from '../../core/unlocks.js';
import { getProgress, updateProgress } from '../../store.js';
import { renderLocked } from '../locked.js';

/** Nombre de questions par série. */
export const GRAMMAR_QUESTIONS_PER_SESSION = 10;

const MODES = {
  application: {
    title: 'Application',
    build: (ruleId) => buildApplicationQuestion(ruleId, nouns),
  },
  identification: {
    title: 'Identification',
    build: (ruleId) => buildIdentificationQuestion(ruleId, { nouns, pronouns }),
  },
};

/**
 * Règles déjà expliquées et travaillées par le mode.
 * @param {'application' | 'identification' | 'pause'} mode
 */
export function seenRuleStates(mode) {
  const states = getStates(getProgress(), 'grammar');
  return Object.fromEntries(
    rulesForMode(mode)
      .filter((id) => states[id])
      .map((id) => [id, states[id]]),
  );
}

/** Le mot ou le pronom sur lequel porte la question. */
export function subjectCard(subject) {
  return h(
    'section',
    { class: 'card center', 'aria-label': 'Mot' },
    arabic('p', subject.text, { class: 'example-text vocalized' }),
    subject.transliteration && h('p', { class: 'reading' }, subject.transliteration),
    subject.translation && h('p', { class: 'translation' }, `« ${subject.translation} »`),
  );
}

/**
 * Fabrique la vue d'un mode.
 * @param {'application' | 'identification'} mode
 * @returns {import('../../router.js').View}
 */
export function practiceView(mode) {
  const { title, build } = MODES[mode];
  return (container) => {
    if (!canPracticeRules(getProgress(), rulesForMode(mode))) {
      renderLocked(container, title, {
        message: 'Lisez d’abord l’explication d’une règle travaillée dans cet exercice.',
        href: '#/grammaire/regle',
        linkLabel: 'Explications',
      });
      return;
    }

    const session = { index: 0, score: 0, mistakes: new Set(), previousRule: null };

    function showQuestion() {
      const states = seenRuleStates(mode);
      const exclude =
        Object.keys(states).length > 1 && session.previousRule ? [session.previousRule] : [];
      const [ruleId] = pickLetters(states, 1, Date.now(), { exclude });
      session.previousRule = ruleId;
      const question = build(ruleId);
      const isLast = session.index + 1 >= GRAMMAR_QUESTIONS_PER_SESSION;

      replace(
        container,
        h(
          'div',
          { class: 'exercise-head' },
          h('h1', null, title),
          h('p', { class: 'muted' }, `${session.index + 1} / ${GRAMMAR_QUESTIONS_PER_SESSION}`),
        ),
        // La règle n'est pas affichée : son titre donnerait parfois la réponse
        // (« lettres solaires » pour une question solaire / lunaire).
        h('p', { class: 'instruction' }, question.instruction),
        question.subject && subjectCard(question.subject),
        choiceQuestion({
          choices: question.choices.map((c) => ({
            id: c.id,
            content: c.arabic ? arabic('span', c.label, { class: 'choice-arabic' }) : c.label,
          })),
          correctId: question.correctId,
          choicesClass: question.choices.length === 3 ? 'choices-3' : '',
          onAnswer: (_id, isCorrect) => {
            updateProgress((p) => recordItemAnswer(p, 'grammar', ruleId, isCorrect, Date.now()));
            if (isCorrect) session.score += 1;
            else session.mistakes.add(ruleId);
          },
          feedback: (isCorrect) => `${isCorrect ? 'Bravo ! ' : ''}${question.explanation}`,
          nextLabel: isLast ? 'Voir le résultat' : 'Question suivante',
          onNext: () => {
            session.index += 1;
            if (session.index < GRAMMAR_QUESTIONS_PER_SESSION) showQuestion();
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
          h(
            'p',
            { class: 'mastery-percent' },
            `${session.score} / ${GRAMMAR_QUESTIONS_PER_SESSION}`,
          ),
          session.mistakes.size > 0 && [
            h('p', null, 'Règles à revoir (elles reviendront plus souvent) :'),
            h(
              'ul',
              { class: 'results-list' },
              [...session.mistakes].map((id) =>
                h('li', null, h('a', { href: `#/grammaire/regle/${id}` }, getRule(id).title)),
              ),
            ),
          ],
          h(
            'button',
            {
              class: 'btn btn-primary',
              type: 'button',
              onclick: () => {
                Object.assign(session, {
                  index: 0,
                  score: 0,
                  mistakes: new Set(),
                  previousRule: null,
                });
                showQuestion();
              },
            },
            'Nouvelle série',
          ),
          h('a', { class: 'btn', href: '#/grammaire' }, 'Retour à la grammaire'),
        ),
      );
    }

    showQuestion();
  };
}
