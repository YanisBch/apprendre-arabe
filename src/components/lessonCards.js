// Fiches d'une leçon courte (v10) : la présentation d'une nouveauté (lettre, signe, mot ou
// règle) sur un seul écran, et la correction affichée après une réponse.
// Les fiches complètes restent celles des écrans de découverte (Pratiquer → Tous les exercices).

import { FORM_LABELS, getLetter } from '../content/alphabet.js';
import { getRule } from '../content/grammar.js';
import { getHaraka } from '../content/harakat.js';
import { getWord } from '../content/words.js';
import { FORMS } from '../core/quiz.js';
import { joinSounds } from '../core/reading.js';
import { vocabularyKey, wordMasteryStatus } from '../core/wordMastery.js';
import { getProgress } from '../store.js';
import { audioButton } from './audioButton.js';
import { arabic, h } from './dom.js';
import { highlightedText } from './highlightedText.js';
import { masteryBadge } from './masteryControl.js';
import { richText } from './richText.js';
import { segmentedWord } from './segmentedWord.js';
import { verificationBadge } from './verificationBadge.js';

/** Élément de contenu d'une collection (pour l'audio et la mention « non vérifié »). */
const GETTERS = { letters: getLetter, harakat: getHaraka, words: getWord, grammar: getRule };

/**
 * @param {import('../core/progress.js').Collection} collection
 * @param {string} id
 */
export function getLessonEntry(collection, id) {
  return GETTERS[collection]?.(id);
}

/** Nom court d'un élément, pour les listes de fin de leçon. */
export const ITEM_NOUNS = {
  letters: { one: 'lettre', many: 'lettres', missed: 'ratées', title: 'Lettres' },
  harakat: { one: 'signe', many: 'signes', missed: 'ratés', title: 'Signes' },
  words: { one: 'mot', many: 'mots', missed: 'ratés', title: 'Mots' },
  grammar: { one: 'règle', many: 'règles', missed: 'ratées', title: 'Règles' },
};

/**
 * Libellé d'un élément dans une liste : texte arabe et nom en clair.
 * @param {import('../core/progress.js').Collection} collection
 * @param {string} id
 * @returns {{ arabic: string | null, label: string, detail: string }}
 */
export function describeItem(collection, id) {
  const entry = getLessonEntry(collection, id);
  switch (collection) {
    case 'letters':
      return { arabic: entry.char, label: entry.name.fr, detail: entry.transliteration };
    case 'harakat':
      return { arabic: entry.example.text, label: entry.name.fr, detail: entry.soundLabel };
    case 'words':
      return {
        arabic: entry.text,
        label: entry.transliteration,
        detail: `« ${entry.translation} »`,
      };
    default:
      return { arabic: null, label: entry.title, detail: '' };
  }
}

/** Fiche d'une lettre : la lettre, son nom, sa prononciation, ses 4 formes. */
function letterIntro(letter) {
  return [
    h(
      'section',
      { class: 'card letter-hero', 'aria-labelledby': 'intro-name' },
      arabic('span', letter.char, { class: 'big-letter', 'aria-hidden': 'true' }),
      h('h2', { id: 'intro-name', class: 'name-fr' }, letter.name.fr),
      verificationBadge(letter),
      h('p', null, 'Translittération : ', h('span', { class: 'translit' }, letter.transliteration)),
      h('p', null, letter.pronunciation),
      audioButton(letter),
    ),
    h(
      'section',
      { class: 'card', 'aria-label': 'Les 4 formes' },
      h('p', { class: 'muted' }, 'Ses 4 formes, selon sa place dans le mot :'),
      h(
        'ul',
        { class: 'forms', dir: 'rtl' },
        FORMS.map((form) =>
          h(
            'li',
            null,
            arabic('span', letter.forms[form], { 'aria-hidden': 'true' }),
            h('span', { class: 'label', dir: 'ltr' }, FORM_LABELS[form]),
          ),
        ),
      ),
    ),
  ];
}

/** Fiche d'un signe : le signe, sa position, son son, un exemple. */
function harakaIntro(haraka) {
  const letter = getLetter(haraka.example.letterId);
  return [
    h(
      'section',
      { class: 'card letter-hero', 'aria-labelledby': 'intro-name' },
      arabic('span', haraka.symbol, { class: 'big-letter vocalized', 'aria-hidden': 'true' }),
      h('h2', { id: 'intro-name', class: 'name-fr' }, haraka.name.fr),
      verificationBadge(haraka),
      h('p', null, 'Position : ', haraka.position),
      h('p', null, haraka.sound),
      audioButton(haraka),
    ),
    h(
      'section',
      { class: 'card example', 'aria-label': 'Exemple' },
      arabic('span', haraka.example.text, { class: 'example-text vocalized' }),
      h(
        'p',
        null,
        `${letter.name.fr} + ${haraka.name.fr} = `,
        h('span', { class: 'translit' }, haraka.example.transliteration),
      ),
    ),
  ];
}

/** Fiche d'un mot : le mot, sa lecture lettre par lettre, puis en entier, et son sens. */
function wordIntro(word) {
  return [
    h(
      'section',
      { class: 'card center', 'aria-labelledby': 'intro-name' },
      segmentedWord(word),
      h('h2', { id: 'intro-name', class: 'translit reading' }, word.transliteration),
      h('p', { class: 'translation' }, `« ${word.translation} »`),
      verificationBadge(word),
      audioButton(word),
    ),
    h(
      'section',
      { class: 'card', 'aria-label': 'Lecture lettre par lettre' },
      h('p', { class: 'muted' }, 'Lettre par lettre, de droite à gauche :'),
      h(
        'ol',
        { class: 'lesson-segments' },
        word.segments.map((segment, i) =>
          h(
            'li',
            null,
            arabic('span', segment.text, { class: 'vocalized-inline' }),
            h('span', { class: 'translit' }, joinSounds(word.segments.slice(0, i + 1))),
          ),
        ),
      ),
    ),
  ];
}

/** Fiche d'une règle : la règle, son explication et ses exemples. */
function ruleIntro(rule) {
  return [
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'intro-name' },
      h(
        'div',
        { class: 'exercise-head' },
        h('h2', { id: 'intro-name' }, rule.title),
        verificationBadge(rule),
      ),
      h('p', { class: 'rule-summary' }, richText(rule.summary)),
      rule.explanation.map((paragraph) => h('p', null, richText(paragraph))),
    ),
    rule.examples.map((example, i) =>
      h(
        'section',
        { class: 'card example-card', 'aria-label': `Exemple ${i + 1}` },
        example.kind === 'verse'
          ? highlightedText(example.textUthmani ?? example.text, example.focus)
          : arabic('p', example.text, { class: 'example-text vocalized' }),
        h('p', { class: 'reading center' }, example.transliteration),
        h('p', { class: 'translation center' }, `« ${example.translation} »`),
        h('p', null, richText(example.note)),
      ),
    ),
  ];
}

const INTROS = { letters: letterIntro, harakat: harakaIntro, words: wordIntro, grammar: ruleIntro };

/**
 * Présentation d'une nouveauté.
 * @param {import('../core/progress.js').Collection} collection
 * @param {string} id
 * @returns {Array<HTMLElement | HTMLElement[]>}
 */
export function introCard(collection, id) {
  return INTROS[collection](getLessonEntry(collection, id));
}

/**
 * Correction affichée après une réponse : la bonne réponse, avec le texte arabe vocalisé.
 * @param {import('../core/lessonQuestions.js').LessonQuestion} question
 * @param {boolean} isCorrect
 * @returns {HTMLElement}
 */
export function correctionCard(question, isCorrect) {
  const { answer, collection, id } = question;
  const entry = getLessonEntry(collection, id);
  return h(
    'section',
    {
      class: 'card center lesson-correction',
      dataset: { result: isCorrect ? 'correct' : 'wrong' },
      'aria-label': 'Correction',
    },
    h('p', { class: 'muted' }, isCorrect ? 'C’est bien :' : 'La bonne réponse :'),
    arabic('p', answer.text, { class: 'lesson-answer vocalized' }),
    answer.label &&
      h(
        'p',
        null,
        h('span', { class: 'translit reading' }, answer.label),
        answer.translation ? ` — « ${answer.translation} »` : null,
      ),
    answer.explanation && h('p', null, richText(answer.explanation)),
    collection === 'words' && masteryBadge(wordMasteryStatus(getProgress(), vocabularyKey(id))),
    collection !== 'grammar' && entry?.audio ? audioButton(entry) : null,
  );
}
