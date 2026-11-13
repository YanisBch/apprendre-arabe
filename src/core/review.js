// « Revoir les erreurs » (v5) : une série de questions sur les éléments mal réussis
// (voir mistakes.js), les plus prioritaires d'abord. Chaque question reprend l'exercice
// habituel de l'élément : reconnaître une lettre, reconnaître un signe, lire un mot.
// v6 : classer un mot (lettre solaire ou lunaire) et lire un mot d'une paire de sons proches.
// Fonctions pures : le contenu et le hasard sont passés en paramètres.

import { buildClassificationQuestion, wordsForLetter } from './basics/sunMoon.js';
import { buildAccordQuestion } from './grammar/accord.js';
import { buildMoodQuestion } from './grammar/verbMoods.js';
import { DESINENCES } from './irab.js';
import { buildHarakaQuestion } from './harakat.js';
import { listMistakes } from './mistakes.js';
import { getStates } from './progress.js';
import { buildRecognitionQuestion } from './quiz.js';
import { shuffle } from './random.js';
import { buildReadingChoices } from './reading.js';

/** Nombre maximal de questions par série. */
export const REVIEW_SESSION_SIZE = 10;

/** Nombre minimal de lettres découvertes pour servir de support à un signe. */
const MIN_KNOWN_CARRIERS = 4;

/**
 * @typedef {object} ReviewContent
 * @property {any[]} letters
 * @property {any[]} harakat
 * @property {any[]} words
 * @property {import('./basics/sunMoon.js').SunMoonWord[]} [sunMoonPool] - v6
 * @property {any[]} [soundPairs] - v6
 * @property {{ functions: any[], cases: any, nouns: any[], moods: any[],
 *   lookup: (ref: string) => any }} [irab] - v7 : accord et modes du verbe
 */

/**
 * @typedef {object} ReviewQuestion
 * @property {'letters' | 'harakat' | 'words' | 'sunMoon' | 'soundPairs' | 'irab'} collection
 * @property {string} id
 * @property {string} prompt - consigne
 * @property {string} text - texte arabe affiché
 * @property {Array<{ id: string, label: string, detail?: string }>} choices
 * @property {string} correctId
 * @property {string} answer - bonne réponse, en clair (pour la correction)
 */

/**
 * Indique si un élément existe dans le contenu.
 * @param {ReviewContent} content
 */
export function contentExists(content) {
  const ids = {
    letters: new Set(content.letters.map((x) => x.id)),
    harakat: new Set(content.harakat.map((x) => x.id)),
    words: new Set(content.words.map((x) => x.id)),
    sunMoon: new Set((content.sunMoonPool ?? []).map((w) => w.letterId)),
    soundPairs: new Set((content.soundPairs ?? []).map((p) => p.id)),
    irab: new Set([
      ...(content.irab?.functions ?? []).map((f) => `accord:${f.id}`),
      ...(content.irab?.moods ?? []).map((m) => `mode:${m.id}`),
    ]),
  };
  return (collection, id) => ids[collection]?.has(id) ?? false;
}

/**
 * Éléments de la prochaine série, dans l'ordre de priorité.
 * @param {import('./progress.js').Progress} progress
 * @param {ReviewContent} content
 * @param {number} [size]
 */
export function planReview(progress, content, size = REVIEW_SESSION_SIZE) {
  return listMistakes(progress, contentExists(content)).slice(0, size);
}

/**
 * Question sur un élément à revoir.
 * @param {{ collection: string, id: string }} item
 * @param {import('./progress.js').Progress} progress
 * @param {ReviewContent} content
 * @param {() => number} [random]
 * @returns {ReviewQuestion}
 */
export function buildReviewQuestion(item, progress, content, random = Math.random) {
  const { collection, id } = item;

  if (collection === 'letters') {
    const target = content.letters.find((l) => l.id === id);
    const level = getStates(progress, 'letters')[id]?.level ?? 0;
    const q = buildRecognitionQuestion(target, content.letters, level, random);
    return {
      collection,
      id,
      prompt: 'Quelle est cette lettre ?',
      text: q.displayed,
      choices: q.choices.map((c) => ({ id: c.id, label: c.name.fr, detail: c.transliteration })),
      correctId: target.id,
      answer: `${target.name.fr} (${target.transliteration})`,
    };
  }

  if (collection === 'harakat') {
    const target = content.harakat.find((x) => x.id === id);
    const seen = getStates(progress, 'letters');
    const known = content.letters.filter((l) => seen[l.id]);
    const carriers = known.length >= MIN_KNOWN_CARRIERS ? known : content.letters;
    const q = buildHarakaQuestion(target, content.harakat, carriers, random);
    return {
      collection,
      id,
      prompt: `Quel signe porte la lettre ${q.letter.name.fr} ?`,
      text: q.text,
      choices: q.choices.map((c) => ({ id: c.id, label: c.name.fr, detail: c.soundLabel })),
      correctId: target.id,
      answer: `${target.name.fr} (ici « ${q.transliteration} »)`,
    };
  }

  if (collection === 'words') {
    const word = content.words.find((w) => w.id === id);
    const sameLevel = content.words.filter((w) => w.level === word.level);
    const readings = buildReadingChoices(word, sameLevel, 4, random);
    return {
      collection,
      id,
      prompt: 'Comment se lit ce mot ?',
      text: word.text,
      choices: readings.map((r) => ({ id: r, label: r })),
      correctId: word.transliteration,
      answer: `${word.transliteration} (« ${word.translation} »)`,
    };
  }

  if (collection === 'sunMoon') {
    const [word] = shuffle(wordsForLetter(content.sunMoonPool ?? [], id), random);
    const q = buildClassificationQuestion(word);
    return {
      collection,
      id,
      prompt: 'Ce mot commence-t-il par une lettre solaire ou lunaire ?',
      text: word.indefinite.text,
      choices: q.choices.map((c) => ({ id: c.id, label: c.label })),
      correctId: q.correctId,
      answer: `une ${q.choices.find((c) => c.id === q.correctId).label.toLowerCase()}. ${q.explanation}`,
    };
  }

  if (collection === 'soundPairs') {
    // Sans audio : on lit un mot de la paire minimale et on choisit sa translittération.
    const pair = (content.soundPairs ?? []).find((p) => p.id === id);
    const [target] = shuffle(pair.minimalPair, random);
    return {
      collection,
      id,
      prompt: 'Comment se lit ce mot ?',
      text: target.text,
      choices: shuffle(
        pair.minimalPair.map((w) => ({
          id: w.transliteration,
          label: w.transliteration,
          detail: w.translation,
        })),
        random,
      ),
      correctId: target.transliteration,
      answer: `${target.transliteration} (« ${target.translation} »). ${pair.tip}`,
    };
  }

  if (collection === 'irab' && id.startsWith('accord:')) {
    const { functions, cases, nouns } = content.irab;
    const fn = functions.find((f) => `accord:${f.id}` === id);
    const q = buildAccordQuestion(fn, nouns, cases, random);
    return {
      collection,
      id,
      prompt: q.instruction,
      text: q.subject.text,
      choices: q.choices.map((c) => ({
        id: c.id,
        label: DESINENCES[c.id],
        detail: c.detail.split(' · ')[1],
      })),
      correctId: q.correctId,
      answer: q.explanation,
    };
  }

  if (collection === 'irab' && id.startsWith('mode:')) {
    const { moods, lookup } = content.irab;
    const item = moods.find((m) => `mode:${m.id}` === id);
    const q = buildMoodQuestion(item, lookup);
    // Le verbe, précédé de sa particule s'il en a une (« lam yalid »).
    const from = q.markerIndex ?? q.focus;
    return {
      collection,
      id,
      prompt: `À quel mode est ce verbe (Coran ${q.ref}) ?`,
      text: q.words.slice(Math.min(from, q.focus), q.focus + 1).join(' '),
      choices: q.choices.map((c) => ({ id: c.id, label: c.label, detail: c.detail })),
      correctId: q.correctId,
      answer: q.explanation,
    };
  }

  throw new Error(`Collection inconnue : ${collection}`);
}
