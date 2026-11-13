// Dictée visuelle : à partir de la translittération et de la traduction,
// l'apprenant reconstitue le mot en touchant les lettres vocalisées dans l'ordre
// (de droite à gauche). Chaque tuile est vérifiée immédiatement ; un mot
// reconstitué sans erreur compte comme une bonne réponse.

import { getLetter } from '../../content/alphabet.js';
import { getWord, wordIds, words } from '../../content/words.js';
import { audioButton } from '../../components/audioButton.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import { noteEditor } from '../../components/noteEditor.js';
import { append, arabic, h, replace } from '../../components/dom.js';
import { getStates, recordItemAnswer } from '../../core/progress.js';
import { buildDictationTiles, isExpectedTile } from '../../core/reading.js';
import { notedWordIds } from '../../core/notebook.js';
import { pickWithPriority } from '../../core/spacedRepetition.js';
import { MIN_WORDS_FOR_DICTATION, canDictate } from '../../core/unlocks.js';
import { getProgress, updateProgress } from '../../store.js';
import { renderLocked } from '../locked.js';

/** Nombre de mots par série. */
export const DICTATION_WORDS_PER_SESSION = 5;

/** Durée d'affichage d'une erreur (ms). */
const ERROR_DELAY_MS = 600;

/** @type {import('../../router.js').View} */
export function dictationView(container) {
  if (!canDictate(getProgress())) {
    renderLocked(container, 'Dictée visuelle', {
      message: `La dictée se débloque quand vous avez lu au moins ${MIN_WORDS_FOR_DICTATION} mots en lecture guidée.`,
      href: '#/lecture/guidee',
      linkLabel: 'Lecture guidée',
    });
    return;
  }

  let queue = [];
  let position = 0;
  let firstTry = 0;
  let timer = null;

  function start() {
    const known = Object.fromEntries(
      Object.entries(getStates(getProgress(), 'words')).filter(([id]) => wordIds.includes(id)),
    );
    // v8 : les mots qui portent une note de prononciation (ou une lettre notée) d'abord.
    queue = pickWithPriority(
      known,
      DICTATION_WORDS_PER_SESSION,
      Date.now(),
      notedWordIds(getProgress(), words),
    );
    position = 0;
    firstTry = 0;
    showWord();
  }

  function showWord() {
    const word = getWord(queue[position]);
    const tiles = buildDictationTiles(word, getLetter);
    let placed = 0;
    let hadMistake = false;

    const answer = arabic('p', '', { class: 'answer-zone vocalized', 'aria-live': 'polite' });
    const status = h('p', { class: 'feedback', role: 'status' });
    const nextButton = h(
      'button',
      { class: 'btn btn-primary', type: 'button', hidden: true, onclick: next },
      position + 1 < queue.length ? 'Mot suivant' : 'Voir le résultat',
    );
    const details = h('div', { class: 'stack', hidden: true });

    const buttons = tiles.map((tile) =>
      h(
        'button',
        {
          class: 'btn tile ar',
          type: 'button',
          lang: 'ar',
          onclick: (event) => choose(event.currentTarget, tile),
        },
        tile.text,
      ),
    );

    function choose(button, tile) {
      if (timer) return;
      if (isExpectedTile(word, placed, tile.text)) {
        placed += 1;
        button.disabled = true;
        button.dataset.result = 'correct';
        answer.textContent += tile.text;
        status.textContent = '';
        delete status.dataset.result;
        if (placed === word.segments.length) finish();
      } else {
        hadMistake = true;
        button.dataset.result = 'wrong';
        status.dataset.result = 'wrong';
        status.textContent = '✗ Ce n’est pas la lettre suivante. Réessayez.';
        timer = setTimeout(() => {
          timer = null;
          delete button.dataset.result;
        }, ERROR_DELAY_MS);
      }
    }

    function finish() {
      const isCorrect = !hadMistake;
      if (isCorrect) firstTry += 1;
      updateProgress((p) => recordItemAnswer(p, 'words', word.id, isCorrect, Date.now()));
      buttons.forEach((b) => (b.disabled = true));
      status.dataset.result = isCorrect ? 'correct' : 'wrong';
      status.textContent = isCorrect
        ? '✓ Bravo, sans erreur !'
        : 'Mot reconstitué, avec des erreurs : il reviendra plus souvent.';
      details.hidden = false;
      nextButton.hidden = false;
      nextButton.focus();
    }

    append(details, verificationBadge(word), audioButton(word), noteEditor('words', word.id));

    replace(
      container,
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Dictée visuelle'),
        h('p', { class: 'muted' }, `${position + 1} / ${queue.length}`),
      ),
      h(
        'section',
        { class: 'card center' },
        h('p', { class: 'muted' }, 'Écrivez ce mot, de droite à gauche :'),
        h('p', { class: 'translit reading' }, word.transliteration),
        h('p', { class: 'translation' }, `« ${word.translation} »`),
      ),
      answer,
      status,
      h('div', { class: 'tiles', dir: 'rtl' }, buttons),
      details,
      nextButton,
    );
  }

  function next() {
    position += 1;
    if (position < queue.length) showWord();
    else showResults();
  }

  function showResults() {
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        h('p', { class: 'mastery-percent' }, `${firstTry} / ${queue.length}`),
        h('p', null, 'mots écrits sans erreur.'),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: start }, 'Nouvelle série'),
        h('a', { class: 'btn', href: '#/lecture' }, 'Retour à la lecture'),
      ),
    );
  }

  start();
  return () => clearTimeout(timer);
}
