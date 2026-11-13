// Lecture guidée.
//   - Mot nouveau : décomposition lettre par lettre (lecture cumulée), puis lecture
//     du mot entier ; le mot entre alors dans les révisions.
//   - Mot déjà lu : « Comment se lit ce mot ? » parmi 4 propositions (réponse suivie
//     par la répétition espacée), puis la décomposition est proposée.
//   - v9 : l'état de maîtrise du mot (pas encore vu, en cours, maîtrisé) s'affiche après la
//     découverte et après chaque réponse, avec « Je le connais » / « Je ne le connais pas
//     encore » ; l'écran de résultat en fait le récapitulatif (voir core/wordMastery.js).

import { getLetter } from '../../content/alphabet.js';
import { getHaraka } from '../../content/harakat.js';
import { getWord, wordIds, words } from '../../content/words.js';
import { audioButton } from '../../components/audioButton.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import { noteEditor } from '../../components/noteEditor.js';
import { arabic, h, replace } from '../../components/dom.js';
import { choiceQuestion } from '../../components/choiceQuestion.js';
import { masteryControl, masterySummary } from '../../components/masteryControl.js';
import { segmentedWord } from '../../components/segmentedWord.js';
import { getStates, markItemSeen, recordItemAnswer } from '../../core/progress.js';
import { notedWordIds } from '../../core/notebook.js';
import { buildGuidedSteps, buildReadingChoices, describeSegment } from '../../core/reading.js';
import { planSession } from '../../core/spacedRepetition.js';
import { canReadWords } from '../../core/unlocks.js';
import {
  MASTERY_CORRECT_ANSWERS,
  MASTERY_MIN_DAYS,
  summarizeWordMastery,
  vocabularyKey,
} from '../../core/wordMastery.js';
import { getProgress, updateProgress } from '../../store.js';
import { renderLocked } from '../locked.js';

/** Nombre de mots par série. */
export const WORDS_PER_SESSION = 5;

/** @type {import('../../router.js').View} */
export function guidedReadingView(container) {
  if (!canReadWords(getProgress())) {
    renderLocked(container, 'Lecture guidée', {
      message:
        'La lecture se débloque quand vous avez découvert la fatḥa, la ḍamma, la kasra et le sukūn.',
      href: '#/harakat/decouverte',
      linkLabel: 'Découvrir les harakāt',
    });
    return;
  }

  let plan = [];
  let position = 0;
  let results = [];

  function start() {
    // v8 : les mots qui portent une note de prononciation (ou une lettre notée) d'abord.
    const progress = getProgress();
    plan = planSession(getStates(progress, 'words'), wordIds, WORDS_PER_SESSION, Date.now(), {
      priorityIds: notedWordIds(progress, words),
    });
    position = 0;
    results = [];
    showWord();
  }

  function header() {
    return h(
      'div',
      { class: 'exercise-head' },
      h('h1', null, 'Lecture guidée'),
      h('p', { class: 'muted' }, `${position + 1} / ${plan.length}`),
    );
  }

  function next() {
    position += 1;
    if (position < plan.length) showWord();
    else showResults();
  }

  function showWord() {
    const { id, isNew } = plan[position];
    const word = getWord(id);
    if (isNew) showStep(word, 0, { isNew: true });
    else showQuestion(word);
  }

  /** Une étape de décomposition : la lettre courante mise en évidence. */
  function showStep(word, index, { isNew }) {
    const steps = buildGuidedSteps(word);
    const step = steps[index];
    const isLastStep = index === steps.length - 1;
    replace(
      container,
      header(),
      isNew && h('p', { class: 'badge' }, 'Nouveau mot'),
      h(
        'section',
        { class: 'card', 'aria-label': 'Mot à lire' },
        segmentedWord(word, index),
        h('p', { class: 'muted center' }, `Lettre ${index + 1} sur ${steps.length}`),
      ),
      h(
        'section',
        { class: 'card step-card', 'aria-live': 'polite' },
        arabic('p', step.segment.text, { class: 'segment-big vocalized' }),
        h('p', null, describeSegment(step.segment, getLetter, getHaraka)),
        h('p', null, 'On lit : ', h('span', { class: 'translit reading' }, step.reading)),
      ),
      h(
        'div',
        { class: index > 0 ? 'pager' : 'stack' },
        index > 0
          ? h(
              'button',
              { class: 'btn', type: 'button', onclick: () => showStep(word, index - 1, { isNew }) },
              '← Précédente',
            )
          : null,
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: () =>
              isLastStep ? showWhole(word, { isNew }) : showStep(word, index + 1, { isNew }),
          },
          isLastStep ? 'Lire le mot entier' : 'Lettre suivante →',
        ),
      ),
    );
  }

  /** Le mot entier, avec sa lecture et sa traduction. */
  function showWhole(word, { isNew }) {
    if (isNew) {
      updateProgress((p) => markItemSeen(p, 'words', word.id, Date.now()));
      results.push({ word, isNew: true, isCorrect: null });
    }
    replace(
      container,
      header(),
      h(
        'section',
        { class: 'card center' },
        segmentedWord(word),
        h('p', { class: 'translit reading' }, word.transliteration),
        h('p', { class: 'translation' }, `« ${word.translation} »`),
        verificationBadge(word),
        audioButton(word),
        masteryControl(vocabularyKey(word.id), { label: word.transliteration }),
        noteEditor('words', word.id),
      ),
      h(
        'button',
        { class: 'btn btn-primary', type: 'button', onclick: next },
        position + 1 < plan.length ? 'Mot suivant' : 'Voir le résultat',
      ),
    );
  }

  /** Révision : choisir la bonne lecture parmi 4. */
  function showQuestion(word) {
    const choices = buildReadingChoices(
      word,
      words.filter((w) => w.level === word.level),
    );
    const isLast = position + 1 >= plan.length;
    const parts = choiceQuestion({
      choices: choices.map((c) => ({ id: c, content: h('span', { class: 'reading' }, c) })),
      correctId: word.transliteration,
      onAnswer: (_choice, isCorrect) => {
        updateProgress((p) => recordItemAnswer(p, 'words', word.id, isCorrect, Date.now()));
        results.push({ word, isNew: false, isCorrect });
        // Traduction et décomposition, insérées avant le bouton « Mot suivant ».
        parts.at(-1).before(
          h(
            'section',
            { class: 'card center' },
            h('p', { class: 'translation' }, `« ${word.translation} »`),
            verificationBadge(word),
            audioButton(word),
            masteryControl(vocabularyKey(word.id), { label: word.transliteration }),
            noteEditor('words', word.id),
            h(
              'button',
              {
                class: 'btn',
                type: 'button',
                onclick: () => showStep(word, 0, { isNew: false }),
              },
              'Voir la décomposition',
            ),
          ),
        );
      },
      feedback: (isCorrect) =>
        isCorrect ? 'Bravo !' : `Ce mot se lit « ${word.transliteration} ».`,
      nextLabel: isLast ? 'Voir le résultat' : 'Mot suivant',
      onNext: next,
    });
    replace(
      container,
      header(),
      h(
        'section',
        { class: 'card', 'aria-label': 'Question' },
        h('p', { class: 'muted' }, 'Comment se lit ce mot ?'),
        segmentedWord(word),
      ),
      parts,
    );
  }

  function showResults() {
    const reviews = results.filter((r) => !r.isNew);
    const discovered = results.filter((r) => r.isNew);
    const mistakes = reviews.filter((r) => !r.isCorrect);
    // v9 : récapitulatif de la maîtrise sur tous les mots, mis à jour après une auto-évaluation.
    const summarySlot = h('div');
    const showSummary = () =>
      summarySlot.replaceChildren(masterySummary(summarizeWordMastery(getProgress(), wordIds)));
    showSummary();
    const sessionWords = [...new Map(results.map((r) => [r.word.id, r.word])).values()];
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        discovered.length > 0 &&
          h('p', null, `${discovered.length} nouveau(x) mot(s) découvert(s).`),
        reviews.length > 0 &&
          h(
            'p',
            null,
            `Révisions : ${reviews.length - mistakes.length} / ${reviews.length} bien lus.`,
          ),
        mistakes.length > 0 && [
          h('p', null, 'Mots à revoir (ils reviendront plus souvent) :'),
          h(
            'ul',
            { class: 'results-list' },
            mistakes.map((r) =>
              h(
                'li',
                null,
                arabic('span', r.word.text),
                ` — ${r.word.transliteration} (« ${r.word.translation} »)`,
              ),
            ),
          ),
        ],
        h('button', { class: 'btn btn-primary', type: 'button', onclick: start }, 'Nouvelle série'),
        h('a', { class: 'btn', href: '#/lecture' }, 'Retour à la lecture'),
      ),
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'mastery-title' },
        h('h2', { id: 'mastery-title' }, 'Maîtrise des mots'),
        h(
          'p',
          { class: 'muted small' },
          `Sur les ${wordIds.length} mots. Un mot est maîtrisé après ${MASTERY_CORRECT_ANSWERS} bonnes réponses sans erreur, sur au moins ${MASTERY_MIN_DAYS} jours différents.`,
        ),
        summarySlot,
        sessionWords.length > 0 && [
          h('h3', null, 'Les mots de cette série'),
          h(
            'ul',
            { class: 'mastery-list' },
            sessionWords.map((word) =>
              h(
                'li',
                null,
                arabic('span', word.text, { class: 'vocalized-inline' }),
                ` — ${word.transliteration} (« ${word.translation} »)`,
                masteryControl(vocabularyKey(word.id), {
                  label: word.transliteration,
                  compact: true,
                  onChange: showSummary,
                }),
              ),
            ),
          ),
        ],
      ),
    );
  }

  start();
}
