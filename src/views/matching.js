// Mode Association : relier chaque lettre à sa translittération.
// On touche un élément d'une colonne, puis son correspondant dans l'autre.
// Une lettre associée du premier coup compte comme une bonne réponse ;
// une lettre qui a provoqué au moins une erreur compte comme une mauvaise réponse
// (une seule fois par manche, pour ne pas pénaliser plusieurs fois).

import { getLetter } from '../content/alphabet.js';
import { h } from '../components/dom.js';
import { canPractice, recordAnswer } from '../core/progress.js';
import { buildMatchingRound } from '../core/quiz.js';
import { pickLetters } from '../core/spacedRepetition.js';
import { getProgress, updateProgress } from '../store.js';
import { renderLocked } from './locked.js';

/** Nombre de paires par manche. */
export const PAIRS_PER_ROUND = 4;

/** Nombre de manches par série. */
export const ROUNDS_PER_SESSION = 3;

/** Durée d'affichage d'une erreur avant de libérer la sélection (ms). */
const ERROR_DELAY_MS = 700;

/** @type {import('../router.js').View} */
export function matchingView(container) {
  if (!canPractice(getProgress())) {
    renderLocked(container, 'Association');
    return;
  }

  const session = { round: 0, firstTry: 0, total: 0 };
  let timer = null;

  function showRound() {
    const progress = getProgress();
    const ids = pickLetters(progress.letters, PAIRS_PER_ROUND, Date.now());
    const round = buildMatchingRound(ids.map(getLetter));
    const failed = new Set(); // lettres ayant déjà provoqué une erreur dans cette manche
    let matched = 0;
    /** @type {{ left: HTMLButtonElement | null, right: HTMLButtonElement | null }} */
    const selection = { left: null, right: null };

    const status = h('p', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    const nextButton = h(
      'button',
      { class: 'btn btn-primary', type: 'button', hidden: true, onclick: nextStep },
      session.round + 1 < ROUNDS_PER_SESSION ? 'Manche suivante' : 'Voir le résultat',
    );

    const makeButton = (item, side) =>
      h(
        'button',
        {
          class: side === 'left' ? 'btn pair ar' : 'btn pair',
          type: 'button',
          lang: side === 'left' ? 'ar' : null,
          'aria-label': side === 'left' ? `Lettre ${item.text}` : `Translittération ${item.text}`,
          'aria-pressed': 'false',
          dataset: { id: item.id, side },
          onclick: (event) => select(event.currentTarget, side),
        },
        item.text,
      );

    const leftButtons = round.left.map((item) => makeButton(item, 'left'));
    const rightButtons = round.right.map((item) => makeButton(item, 'right'));

    function select(button, side) {
      if (timer) return; // une erreur est en cours d'affichage
      const current = selection[side];
      if (current) current.setAttribute('aria-pressed', 'false');
      selection[side] = current === button ? null : button;
      if (selection[side]) button.setAttribute('aria-pressed', 'true');
      if (selection.left && selection.right) check();
    }

    function check() {
      const { left, right } = selection;
      const letterId = left.dataset.id;
      if (letterId === right.dataset.id) {
        for (const button of [left, right]) {
          button.disabled = true;
          button.dataset.result = 'correct';
          button.setAttribute('aria-pressed', 'false');
        }
        if (!failed.has(letterId)) {
          updateProgress((p) => recordAnswer(p, letterId, true, Date.now()));
          session.firstTry += 1;
        }
        session.total += 1;
        matched += 1;
        status.dataset.result = 'correct';
        status.textContent = `✓ ${getLetter(letterId).name.fr} = ${right.textContent}`;
        selection.left = selection.right = null;
        if (matched === leftButtons.length) {
          status.textContent = '✓ Manche terminée !';
          nextButton.hidden = false;
          nextButton.focus();
        }
      } else {
        // L'erreur est imputée à la lettre sélectionnée.
        if (!failed.has(letterId)) {
          failed.add(letterId);
          updateProgress((p) => recordAnswer(p, letterId, false, Date.now()));
        }
        status.dataset.result = 'wrong';
        status.textContent = '✗ Ce n’est pas la bonne paire, réessayez.';
        left.dataset.result = right.dataset.result = 'wrong';
        timer = setTimeout(() => {
          timer = null;
          for (const button of [left, right]) {
            delete button.dataset.result;
            button.setAttribute('aria-pressed', 'false');
          }
          selection.left = selection.right = null;
        }, ERROR_DELAY_MS);
      }
    }

    container.replaceChildren(
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Association'),
        h('p', { class: 'muted' }, `${session.round + 1} / ${ROUNDS_PER_SESSION}`),
      ),
      h('p', { class: 'muted' }, 'Touchez une lettre, puis sa translittération.'),
      h(
        'div',
        { class: 'matching' },
        h('div', { class: 'column', role: 'group', 'aria-label': 'Lettres' }, leftButtons),
        h(
          'div',
          { class: 'column', role: 'group', 'aria-label': 'Translittérations' },
          rightButtons,
        ),
      ),
      status,
      nextButton,
    );
  }

  function nextStep() {
    session.round += 1;
    if (session.round < ROUNDS_PER_SESSION) showRound();
    else showResults();
  }

  function showResults() {
    container.replaceChildren(
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        h('p', { class: 'mastery-percent' }, `${session.firstTry} / ${session.total}`),
        h('p', null, 'paires trouvées du premier coup.'),
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: () => {
              Object.assign(session, { round: 0, firstTry: 0, total: 0 });
              showRound();
            },
          },
          'Nouvelle série',
        ),
        h('a', { class: 'btn', href: '#/' }, 'Retour à l’accueil'),
      ),
    );
  }

  showRound();

  // Nettoyage en quittant l'écran : on annule un éventuel minuteur en cours.
  return () => clearTimeout(timer);
}
