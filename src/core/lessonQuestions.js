// Questions d'une leçon courte (v10) : une question à choix multiple par élément, fabriquée
// avec les générateurs des exercices existants (reconnaissance d'une lettre, d'un signe,
// lecture d'un mot, question de grammaire dans un des modes de la règle).
// Chaque question porte aussi sa correction : la bonne réponse et le texte arabe vocalisé,
// affichés tout de suite après la réponse.
// Fonctions pures : le contenu et le hasard sont passés en paramètres.

import {
  buildApplicationQuestion,
  buildIdentificationQuestion,
  buildPauseQuestion,
} from './grammar/questions.js';
import { buildHarakaQuestion } from './harakat.js';
import { getStates } from './progress.js';
import { buildRecognitionQuestion } from './quiz.js';
import { shuffle } from './random.js';
import { buildReadingChoices } from './reading.js';

/** Nombre minimal de lettres découvertes pour servir de support à un signe. */
const MIN_KNOWN_CARRIERS = 4;

/**
 * @typedef {object} LessonContent
 * @property {any[]} letters
 * @property {any[]} harakat
 * @property {any[]} words
 * @property {any[]} rules
 * @property {any[]} nouns
 * @property {any[]} pronouns
 *
 * @typedef {object} LessonQuestion
 * @property {import('./progress.js').Collection} collection
 * @property {string} id - élément sur lequel la réponse est enregistrée
 * @property {string} instruction - consigne
 * @property {{ text: string, transliteration?: string, translation?: string }} subject
 *   ce qui est montré : lettre, lettre portant un signe, mot
 * @property {Array<{ id: string, label: string, detail?: string, arabic?: boolean }>} choices
 * @property {string} correctId
 * @property {{ text: string, label: string, translation?: string, explanation?: string }} answer
 *   correction : texte arabe vocalisé, bonne réponse en clair, sens et explication éventuels
 */

/**
 * Question sur un élément.
 * @param {import('./progress.js').Collection} collection
 * @param {string} id
 * @param {import('./progress.js').Progress} progress
 * @param {LessonContent} content
 * @param {() => number} [random]
 * @returns {LessonQuestion}
 */
export function buildLessonQuestion(collection, id, progress, content, random = Math.random) {
  switch (collection) {
    case 'letters': {
      const target = content.letters.find((l) => l.id === id);
      const level = getStates(progress, 'letters')[id]?.level ?? 0;
      const q = buildRecognitionQuestion(target, content.letters, level, random);
      return {
        collection,
        id,
        instruction: 'Quelle est cette lettre ?',
        subject: { text: q.displayed },
        choices: q.choices.map((c) => ({ id: c.id, label: c.name.fr, detail: c.transliteration })),
        correctId: target.id,
        answer: { text: target.char, label: `${target.name.fr} (${target.transliteration})` },
      };
    }
    case 'harakat': {
      const target = content.harakat.find((x) => x.id === id);
      const seen = getStates(progress, 'letters');
      const known = content.letters.filter((l) => seen[l.id]);
      const carriers = known.length >= MIN_KNOWN_CARRIERS ? known : content.letters;
      const q = buildHarakaQuestion(target, content.harakat, carriers, random);
      return {
        collection,
        id,
        instruction: `Quel signe porte la lettre ${q.letter.name.fr} ?`,
        subject: { text: q.text },
        choices: q.choices.map((c) => ({ id: c.id, label: c.name.fr, detail: c.soundLabel })),
        correctId: target.id,
        answer: { text: q.text, label: `${target.name.fr} : on lit « ${q.transliteration} »` },
      };
    }
    case 'words': {
      const word = content.words.find((w) => w.id === id);
      const sameLevel = content.words.filter((w) => w.level === word.level);
      return {
        collection,
        id,
        instruction: 'Comment se lit ce mot ?',
        subject: { text: word.text },
        choices: buildReadingChoices(word, sameLevel, 4, random).map((r) => ({ id: r, label: r })),
        correctId: word.transliteration,
        answer: { text: word.text, label: word.transliteration, translation: word.translation },
      };
    }
    case 'grammar':
      return grammarQuestion(id, content, random);
    default:
      throw new Error(`Pas de question de leçon pour la collection ${collection}`);
  }
}

/**
 * Question sur une règle, dans un de ses modes tiré au hasard (comme au test de positionnement).
 * @param {string} ruleId
 * @param {LessonContent} content
 * @param {() => number} random
 * @returns {LessonQuestion}
 */
function grammarQuestion(ruleId, content, random) {
  const rule = content.rules.find((r) => r.id === ruleId);
  const [mode] = shuffle(rule.modes, random);
  if (mode === 'pause') {
    const { word, pause } = buildPauseQuestion(ruleId, content.nouns, random);
    return {
      collection: 'grammar',
      id: ruleId,
      instruction: 'Comment se lit ce mot en pause, quand on s’arrête dessus ?',
      subject: { text: word.text, translation: word.translation },
      choices: pause.choices,
      correctId: pause.correctId,
      answer: { text: word.text, label: pause.correctId, translation: word.translation },
    };
  }
  const q =
    mode === 'application'
      ? buildApplicationQuestion(ruleId, content.nouns, random)
      : buildIdentificationQuestion(ruleId, content, random);
  const correct = q.choices.find((c) => c.id === q.correctId);
  return {
    collection: 'grammar',
    id: ruleId,
    instruction: q.instruction,
    subject: q.subject,
    choices: q.choices,
    correctId: q.correctId,
    answer: {
      // La bonne réponse est un mot arabe (application), ou une catégorie (identification).
      text: correct.arabic ? correct.label : q.subject.text,
      label: correct.arabic ? '' : correct.label,
      explanation: q.explanation,
    },
  };
}
