// Question à choix multiple réutilisable : boutons de réponse, correction
// immédiate (couleur ET symbole) et bouton pour continuer.

import { h } from './dom.js';
import { richText } from './richText.js';

/**
 * @param {object} options
 * @param {Array<{ id: string, content: any, lang?: string }>} options.choices
 * @param {string} options.correctId
 * @param {(choiceId: string, isCorrect: boolean) => void} options.onAnswer
 *   appelée une seule fois, à la première réponse
 * @param {(isCorrect: boolean) => string} options.feedback - texte affiché après la réponse
 * @param {string} options.nextLabel
 * @param {() => void} options.onNext
 * @param {string} [options.choicesClass] - classe CSS supplémentaire de la grille
 * @returns {HTMLElement[]} éléments à insérer dans la page
 */
export function choiceQuestion({
  choices,
  correctId,
  onAnswer,
  feedback,
  nextLabel,
  onNext,
  choicesClass = '',
}) {
  const feedbackEl = h('p', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
  const nextButton = h(
    'button',
    { class: 'btn btn-primary', type: 'button', hidden: true, onclick: onNext },
    nextLabel,
  );

  const buttons = choices.map((choice) =>
    h(
      'button',
      {
        class: 'btn choice',
        type: 'button',
        lang: choice.lang ?? null,
        dataset: { id: choice.id },
        onclick: () => answer(choice.id),
      },
      choice.content,
    ),
  );

  function answer(choiceId) {
    const isCorrect = choiceId === correctId;
    for (const button of buttons) {
      button.disabled = true;
      if (button.dataset.id === correctId) {
        button.dataset.result = 'correct';
        button.prepend('✓ ');
      } else if (button.dataset.id === choiceId) {
        button.dataset.result = 'wrong';
        button.prepend('✗ ');
      }
    }
    feedbackEl.dataset.result = isCorrect ? 'correct' : 'wrong';
    // Les passages arabes de la correction sont isolés pour s'afficher dans le bon ordre.
    feedbackEl.replaceChildren(...richText(feedback(isCorrect)));
    onAnswer(choiceId, isCorrect);
    nextButton.hidden = false;
    nextButton.focus();
  }

  return [h('div', { class: `choices ${choicesClass}`.trim() }, buttons), feedbackEl, nextButton];
}
