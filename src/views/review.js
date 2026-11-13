// « Revoir les erreurs » (v5) : une série de questions sur les lettres, signes et mots
// mal réussis, les plus prioritaires d'abord (voir core/review.js). Chaque réponse est
// enregistrée comme dans les exercices habituels : un élément sort de la liste après
// deux bonnes réponses d'affilée.

import { letters } from '../content/alphabet.js';
import { harakat } from '../content/harakat.js';
import { words } from '../content/words.js';
import { soundPairs, sunMoonPool } from '../content/basics.js';
import {
  accordCases,
  accordFunctions,
  accordItemNouns,
  availableMoods,
  lookupVerse,
} from '../content/irab.js';
import { choiceQuestion } from '../components/choiceQuestion.js';
import { arabic, h, replace } from '../components/dom.js';
import { noteEditor } from '../components/noteEditor.js';
import { NOTE_COLLECTIONS, getNote } from '../core/notes.js';
import { recordItemAnswer } from '../core/progress.js';
import { buildReviewQuestion, planReview } from '../core/review.js';
import { getProgress, updateProgress } from '../store.js';

// v6 : s'y ajoutent les mots du classement solaire / lunaire et les paires de sons proches.
// v7 : et l'iʿrāb (accord selon la fonction, modes du verbe).
const CONTENT = {
  letters,
  harakat,
  words,
  sunMoonPool,
  soundPairs,
  irab: {
    functions: accordFunctions,
    cases: accordCases,
    nouns: accordItemNouns,
    moods: availableMoods,
    lookup: lookupVerse,
  },
};

/** Libellé de chaque type d'élément. */
const KIND_LABELS = {
  letters: 'Lettre',
  harakat: 'Signe',
  words: 'Mot',
  sunMoon: 'Solaire ou lunaire',
  soundPairs: 'Sons proches',
  irab: 'Iʿrāb',
};

/**
 * Nombre d'éléments à revoir (pour le bouton de l'accueil).
 * @param {import('../core/progress.js').Progress} progress
 */
export function countToReview(progress) {
  return planReview(progress, CONTENT, Infinity).length;
}

/** @type {import('../router.js').View} */
export function reviewView(container) {
  const plan = planReview(getProgress(), CONTENT);
  const session = { index: 0, score: 0 };

  if (plan.length === 0) {
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Revoir les erreurs'),
        h(
          'p',
          null,
          'Rien à revoir pour l’instant : aucune lettre, aucun signe ni aucun mot raté récemment.',
        ),
        h(
          'p',
          { class: 'muted' },
          'Un élément raté dans un exercice apparaît ici, et en sort après deux bonnes réponses d’affilée.',
        ),
        h('a', { class: 'btn btn-primary', href: '#/' }, 'Retour à l’accueil'),
      ),
    );
    return;
  }

  function showQuestion() {
    const item = plan[session.index];
    const question = buildReviewQuestion(item, getProgress(), CONTENT);
    const isLast = session.index + 1 >= plan.length;
    const note = getNote(getProgress(), item.collection, item.id);
    const after = h('div', { class: 'stack', hidden: true });

    replace(
      container,
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Revoir les erreurs'),
        h('p', { class: 'muted' }, `${session.index + 1} / ${plan.length}`),
      ),
      h(
        'section',
        { class: 'card', 'aria-label': 'Question' },
        h('p', { class: 'muted' }, `${KIND_LABELS[item.collection]} · ${question.prompt}`),
        arabic('p', question.text, { class: 'question-letter vocalized' }),
        note && h('p', { class: 'note-reminder' }, `📝 Ma note : ${note}`),
      ),
      ...choiceQuestion({
        choices: question.choices.map((c) => ({
          id: c.id,
          content: [
            h('span', null, c.label),
            c.detail && h('span', { class: 'translit' }, c.detail),
          ],
        })),
        correctId: question.correctId,
        onAnswer: (_choice, isCorrect) => {
          updateProgress((p) =>
            recordItemAnswer(p, item.collection, item.id, isCorrect, Date.now()),
          );
          if (isCorrect) session.score += 1;
          after.hidden = false;
        },
        feedback: (isCorrect) => (isCorrect ? 'Bravo !' : `C’était ${question.answer}.`),
        nextLabel: isLast ? 'Voir le résultat' : 'Question suivante',
        onNext: () => {
          session.index += 1;
          if (session.index < plan.length) showQuestion();
          else showResult();
        },
      }),
      NOTE_COLLECTIONS.includes(item.collection) &&
        (after.append(noteEditor(item.collection, item.id)), after),
    );
  }

  function showResult() {
    const remaining = planReview(getProgress(), CONTENT, Infinity).length;
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        h('p', { class: 'mastery-percent' }, `${session.score} / ${plan.length}`),
        h(
          'p',
          null,
          remaining === 0
            ? 'Plus rien à revoir : bravo !'
            : `Encore ${remaining} élément${remaining > 1 ? 's' : ''} à revoir (deux bonnes réponses d’affilée pour en sortir).`,
        ),
        remaining > 0 &&
          h(
            'button',
            { class: 'btn btn-primary', type: 'button', onclick: () => reviewView(container) },
            'Nouvelle série',
          ),
        h(
          'a',
          { class: remaining > 0 ? 'btn' : 'btn btn-primary', href: '#/' },
          'Retour à l’accueil',
        ),
      ),
    );
  }

  showQuestion();
}
