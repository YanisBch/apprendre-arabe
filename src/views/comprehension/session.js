// Séries d'exercices du module « Comprendre » (v12) : mots fréquents, morceaux collés et
// compréhension d'une sourate. Une nouveauté est présentée sur une fiche, puis interrogée en
// fin de série, comme dans la leçon courte (décision 77).

import { choiceQuestion } from '../../components/choiceQuestion.js';
import { arabic, h, replace } from '../../components/dom.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import {
  affixKeys,
  affixes,
  getSurah,
  lexicon,
  surahs,
  wordKeys,
} from '../../content/comprehension.js';
import {
  NEW_MEANINGS_PER_SESSION,
  affixKey,
  buildAffixQuestion,
  buildSurahQuiz,
  buildWordQuestion,
  sameRoot,
  splitAffix,
  wordKey,
} from '../../core/comprehension.js';
import { buildLessonSteps, planLessonItems } from '../../core/lesson.js';
import {
  MEANING_COLLECTION,
  getStates,
  markItemSeen,
  recordItemAnswer,
} from '../../core/progress.js';
import { recordLessonDone } from '../../core/streak.js';
import { navigate } from '../../router.js';
import { getProgress, updateProgress } from '../../store.js';

/** Texte arabe dont certaines parties sont en couleur. */
function coloredText(parts, className) {
  const el = arabic('p', '', { class: className });
  el.append(
    ...parts.map((p) => h('span', { class: p.on ? 'segment is-current' : 'segment' }, p.text)),
  );
  return el;
}

/** Ce que montre une question : un mot, un mot découpé, un verset ou un sens en français. */
function subjectCard({ text, parts, french, verse }) {
  const className = verse ? 'verse-text vocalized' : 'meaning-word vocalized';
  let content;
  if (french) content = h('p', { class: 'meaning-french' }, `« ${french} »`);
  else if (parts) content = coloredText(parts, className);
  else content = arabic('p', text, { class: className });
  return h('section', { class: 'card center', 'aria-label': 'Question' }, content);
}

/** Fiche d'un mot du lexique, avec sa famille (mots de même racine). */
function wordIntro(entry) {
  const family = sameRoot(entry, lexicon);
  return [
    h(
      'section',
      { class: 'card center' },
      arabic('p', entry.text, { class: 'meaning-word vocalized' }),
      h('p', { class: 'reading' }, entry.transliteration),
      h('p', { class: 'meaning-french' }, entry.meaning),
      h(
        'p',
        { class: 'muted small' },
        `Environ ${entry.count.toLocaleString('fr-FR')} fois dans le Coran`,
      ),
      verificationBadge(entry),
    ),
    family.length > 0 &&
      h(
        'section',
        { class: 'card' },
        h('h2', null, 'Même racine : ', arabic('span', entry.root, { class: 'ar-inline' })),
        h(
          'ul',
          { class: 'lesson-items' },
          family.map((e) =>
            h(
              'li',
              null,
              arabic('span', e.text, { class: 'vocalized-inline' }),
              h('span', { class: 'translit' }, e.transliteration),
              h('span', { class: 'muted small' }, e.meaning),
            ),
          ),
        ),
      ),
  ];
}

const POSITIONS = {
  devant: 'Se colle au début du mot.',
  fin: 'Se colle à la fin du mot.',
  autour: 'Entoure le mot : un morceau au début, un autre à la fin.',
};

/** Fiche d'un morceau collé, avec un mot du Coran où il apparaît. */
function affixIntro(affix) {
  const { example } = affix;
  return h(
    'section',
    { class: 'card center' },
    arabic('p', affix.text, { class: 'meaning-word vocalized' }),
    h('p', { class: 'reading' }, affix.transliteration),
    h('p', { class: 'meaning-french' }, affix.meaning),
    h('p', { class: 'muted' }, POSITIONS[affix.position]),
    h('h2', null, `Exemple (Coran ${example.reference})`),
    coloredText(splitAffix(example.text, example.parts, affix.position), 'meaning-word vocalized'),
    h('p', null, `${example.transliteration} : « ${example.meaning} »`),
    verificationBadge(affix),
  );
}

/**
 * Déroule une série : fiches et questions, puis résultat.
 * @param {HTMLElement} container
 * @param {object} options
 * @param {string} options.title
 * @param {Array<{ intro?: () => any, key?: string,
 *   question?: () => import('../../core/comprehension.js').MeaningQuestion }>} options.steps
 * @param {string} options.backHref
 * @param {string} options.backLabel
 * @param {() => void} options.restart
 */
function runSession(container, { title, steps, backHref, backLabel, restart }) {
  const questionCount = steps.filter((s) => s.question).length;
  const missed = [];
  let position = 0;
  let score = 0;

  const next = () => {
    position += 1;
    if (position < steps.length) show();
    else finish();
    window.scrollTo(0, 0);
  };

  function show() {
    const step = steps[position];
    const head = h(
      'div',
      { class: 'exercise-head' },
      h('h1', null, title),
      h('p', { class: 'muted' }, `${position + 1} / ${steps.length}`),
    );
    if (step.intro) {
      updateProgress((p) => markItemSeen(p, MEANING_COLLECTION, step.key, Date.now()));
      replace(
        container,
        head,
        h('p', { class: 'badge' }, 'Nouveau'),
        step.intro(),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: next }, 'J’ai compris'),
      );
      return;
    }
    const question = step.question();
    replace(
      container,
      head,
      h('p', { class: 'instruction' }, question.instruction),
      subjectCard(question.subject),
      choiceQuestion({
        choices: question.choices.map((c) => ({
          id: c.id,
          content: c.arabic
            ? arabic('span', c.label, { class: 'choice-arabic' })
            : h('span', null, c.label),
        })),
        correctId: question.correctId,
        choicesClass: question.subject.verse ? 'choices-3' : '',
        onAnswer: (_id, isCorrect) => {
          if (isCorrect) score += 1;
          else if (!missed.includes(question.explanation)) missed.push(question.explanation);
          if (question.key) {
            updateProgress((p) =>
              recordItemAnswer(p, MEANING_COLLECTION, question.key, isCorrect, Date.now()),
            );
          }
        },
        feedback: (isCorrect) => `${isCorrect ? 'Juste !' : 'Faux.'} ${question.explanation}`,
        nextLabel: position + 1 >= steps.length ? 'Voir le résultat' : 'Suivant',
        onNext: next,
      }),
    );
  }

  function finish() {
    // Une série menée au bout compte pour la série de jours, comme une leçon du parcours.
    updateProgress((p) => recordLessonDone(p, Date.now()));
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        h('p', { class: 'mastery-percent' }, `${score} / ${questionCount}`),
        missed.length > 0 && [
          h('h2', null, 'À retenir'),
          h(
            'ul',
            { class: 'results-list' },
            missed.map((text) => h('li', { dir: 'auto' }, text)),
          ),
        ],
        h('button', { class: 'btn btn-primary', type: 'button', onclick: restart }, 'Continuer'),
        h('a', { class: 'btn', href: backHref }, backLabel),
      ),
    );
  }

  show();
}

/** Série mêlant nouveautés et révisions, sur le lexique ou les morceaux collés. */
function spacedSession(container, { title, keys, introOf, questionOf }) {
  const start = () => {
    const states = getStates(getProgress(), MEANING_COLLECTION);
    const items = planLessonItems(states, keys, Date.now(), { maxNew: NEW_MEANINGS_PER_SESSION });
    runSession(container, {
      title,
      steps: buildLessonSteps(items).map((step) =>
        step.kind === 'intro'
          ? { key: step.id, intro: () => introOf(step.id) }
          : { question: () => questionOf(step.id) },
      ),
      backHref: '#/comprendre',
      backLabel: 'Retour à Comprendre',
      restart: start,
    });
  };
  start();
}

/** @type {import('../../router.js').View} */
export function wordSessionView(container) {
  const byKey = new Map(lexicon.map((e) => [wordKey(e.id), e]));
  spacedSession(container, {
    title: 'Mots fréquents',
    keys: wordKeys,
    introOf: (key) => wordIntro(byKey.get(key)),
    questionOf: (key) => {
      const level = getStates(getProgress(), MEANING_COLLECTION)[key]?.level ?? 0;
      return buildWordQuestion(byKey.get(key), lexicon, level);
    },
  });
}

/** @type {import('../../router.js').View} */
export function affixSessionView(container) {
  const byKey = new Map(affixes.map((a) => [affixKey(a.id), a]));
  spacedSession(container, {
    title: 'Morceaux collés',
    keys: affixKeys,
    introOf: (key) => affixIntro(byKey.get(key)),
    questionOf: (key) => buildAffixQuestion(byKey.get(key), affixes),
  });
}

/** @type {import('../../router.js').View} */
export function surahQuizView(container, { number }) {
  const surah = getSurah(number);
  if (!surah) {
    navigate('/comprendre');
    return;
  }
  const start = () =>
    runSession(container, {
      title: surah.name.transliteration,
      steps: buildSurahQuiz(surah, surahs).map((question) => ({ question: () => question })),
      backHref: `#/comprendre/sourate/${surah.number}`,
      backLabel: 'Relire la sourate',
      restart: () => navigate('/comprendre'),
    });
  start();
}
