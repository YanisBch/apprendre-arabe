// Mode Reconnaissance : une lettre s'affiche (sous l'une de ses formes),
// l'apprenant choisit son nom parmi quatre propositions.
// Les lettres sont tirées selon la répétition espacée : celles qui ont été
// mal reconnues reviennent plus souvent.

import { FORM_LABELS, getLetter, letters } from '../content/alphabet.js';
import { arabic, h } from '../components/dom.js';
import { canPractice, recordAnswer } from '../core/progress.js';
import { buildRecognitionQuestion } from '../core/quiz.js';
import { pickLetters } from '../core/spacedRepetition.js';
import { getProgress, updateProgress } from '../store.js';
import { renderLocked } from './locked.js';

/** Nombre de questions par série. */
export const QUESTIONS_PER_SESSION = 10;

/** @type {import('../router.js').View} */
export function recognitionView(container) {
  if (!canPractice(getProgress())) {
    renderLocked(container, 'Reconnaissance');
    return;
  }

  const session = { index: 0, score: 0, mistakes: [], previousId: null };

  function showQuestion() {
    const now = Date.now();
    const progress = getProgress();
    const [letterId] = pickLetters(progress.letters, 1, now, {
      exclude: session.previousId ? [session.previousId] : [],
    });
    const target = getLetter(letterId);
    const question = buildRecognitionQuestion(target, letters, progress.letters[letterId].level);
    session.previousId = letterId;

    const feedback = h('p', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    const nextButton = h(
      'button',
      { class: 'btn btn-primary', type: 'button', hidden: true, onclick: nextStep },
      session.index + 1 < QUESTIONS_PER_SESSION ? 'Question suivante' : 'Voir le résultat',
    );

    const choiceButtons = question.choices.map((choice) =>
      h(
        'button',
        {
          class: 'btn choice',
          type: 'button',
          dataset: { id: choice.id },
          onclick: () => answer(choice),
        },
        h('span', null, choice.name.fr),
        h('span', { class: 'translit' }, choice.transliteration),
      ),
    );

    function answer(choice) {
      const isCorrect = choice.id === target.id;
      updateProgress((p) => recordAnswer(p, target.id, isCorrect, Date.now()));
      if (isCorrect) session.score += 1;
      else session.mistakes.push(target);

      // Le résultat est signalé par la couleur ET par un symbole, pour rester lisible
      // par les personnes qui distinguent mal les couleurs.
      for (const button of choiceButtons) {
        button.disabled = true;
        if (button.dataset.id === target.id) {
          button.dataset.result = 'correct';
          button.prepend('✓ ');
        } else if (button.dataset.id === choice.id) {
          button.dataset.result = 'wrong';
          button.prepend('✗ ');
        }
      }
      feedback.dataset.result = isCorrect ? 'correct' : 'wrong';
      feedback.textContent = isCorrect
        ? 'Bravo !'
        : `C’était ${target.name.fr} (${target.transliteration}).`;
      nextButton.hidden = false;
      nextButton.focus();
    }

    container.replaceChildren(
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Reconnaissance'),
        h('p', { class: 'muted' }, `${session.index + 1} / ${QUESTIONS_PER_SESSION}`),
      ),
      h(
        'section',
        { class: 'card', 'aria-label': 'Question' },
        h(
          'p',
          { class: 'muted' },
          `Quelle est cette lettre ? (forme ${FORM_LABELS[question.form].toLowerCase()})`,
        ),
        arabic('p', question.displayed, { class: 'question-letter' }),
      ),
      h('div', { class: 'choices' }, choiceButtons),
      feedback,
      nextButton,
    );
  }

  function nextStep() {
    session.index += 1;
    if (session.index < QUESTIONS_PER_SESSION) showQuestion();
    else showResults();
  }

  function showResults() {
    const uniqueMistakes = [...new Map(session.mistakes.map((l) => [l.id, l])).values()];
    container.replaceChildren(
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        h('p', { class: 'mastery-percent' }, `${session.score} / ${QUESTIONS_PER_SESSION}`),
        uniqueMistakes.length > 0
          ? [
              h('p', null, 'Lettres à revoir (elles reviendront plus souvent) :'),
              h(
                'ul',
                { class: 'results-list' },
                uniqueMistakes.map((l) =>
                  h(
                    'li',
                    null,
                    arabic('span', l.char),
                    ` — ${l.name.fr} (${l.transliteration}) `,
                    h('a', { href: `#/decouverte/${l.id}` }, 'revoir la fiche'),
                  ),
                ),
              ),
            ]
          : h('p', null, 'Aucune erreur, excellent !'),
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: () => {
              Object.assign(session, { index: 0, score: 0, mistakes: [], previousId: null });
              showQuestion();
            },
          },
          'Nouvelle série',
        ),
        h('a', { class: 'btn', href: '#/' }, 'Retour à l’accueil'),
      ),
    );
  }

  showQuestion();
}
