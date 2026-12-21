// Module « Comprendre » (v12) : le sens des mots et des versets, et non plus leur lecture.
//
// Tout est suivi par la répétition espacée existante, dans la collection `meaning`, sous trois
// sortes de clés : « mot:<id> » (lexique), « morceau:<id> » (particules et terminaisons
// collées) et « verset:<sourate>-<verset> ».
// Un élément est « compris » à partir du niveau 2 : deux bonnes réponses sans erreur depuis ;
// une erreur le fait redescendre (décision 82).
// Fonctions pures : l'heure, le hasard et le contenu sont passés en paramètres.

import { MEANING_COLLECTION, getStates } from './progress.js';
import { shuffle } from './random.js';

/** Niveau à partir duquel un sens est considéré comme compris. */
export const UNDERSTOOD_LEVEL = 2;

/** Nouveautés au plus par série, une fois les débuts passés. */
export const NEW_MEANINGS_PER_SESSION = 3;

export const wordKey = (id) => `mot:${id}`;
export const affixKey = (id) => `morceau:${id}`;
export const verseKey = (id) => `verset:${id}`;

/**
 * @typedef {object} MeaningQuestion
 * @property {string | null} key - élément noté, ou null (question non notée)
 * @property {string} instruction
 * @property {{ text?: string, french?: string, parts?: Array<{ text: string, on: boolean }>,
 *   verse?: boolean }} subject
 * @property {Array<{ id: string, label: string, arabic?: boolean }>} choices
 * @property {string} correctId
 * @property {string} explanation
 */

/**
 * @param {import('./progress.js').Progress} progress
 * @param {string} key
 * @returns {'new' | 'learning' | 'mastered'}
 */
export function meaningStatus(progress, key) {
  const state = getStates(progress, MEANING_COLLECTION)[key];
  if (!state) return 'new';
  return state.level >= UNDERSTOOD_LEVEL ? 'mastered' : 'learning';
}

/**
 * Nombre d'éléments compris parmi des clés.
 * @param {import('./progress.js').Progress} progress
 * @param {string[]} keys
 */
export function countUnderstood(progress, keys) {
  return keys.filter((key) => meaningStatus(progress, key) === 'mastered').length;
}

/**
 * Part des mots du Coran dont le mot principal est compris, en pourcentage, arrondie au dixième
 * inférieur. Chaque mot du Coran est rattaché à une seule entrée du lexique : rien n'est
 * compté deux fois.
 * @param {import('./progress.js').Progress} progress
 * @param {Array<{ id: string, count: number }>} lexicon
 * @param {number} totalWords
 */
export function quranCoverage(progress, lexicon, totalWords) {
  const known = lexicon
    .filter((e) => meaningStatus(progress, wordKey(e.id)) === 'mastered')
    .reduce((sum, e) => sum + e.count, 0);
  return Math.floor((known / totalWords) * 1000) / 10;
}

/** @param {number} percent */
export function formatPercent(percent) {
  return `${String(percent).replace('.', ',')} %`;
}

/**
 * Mots de la même racine (la « famille » d'un mot).
 * @param {{ id: string, root: string | null }} entry
 * @param {any[]} lexicon
 */
export function sameRoot(entry, lexicon) {
  return entry.root ? lexicon.filter((e) => e.root === entry.root && e.id !== entry.id) : [];
}

/** Deux éléments dont les sens sont trop proches pour être proposés ensemble. */
const tooClose = (a, b) => a.near.some((group) => b.near.includes(group));

/**
 * Trois mauvaises réponses : de préférence du même genre, jamais d'un sens trop proche.
 * @param {any} target
 * @param {any[]} pool
 * @param {(item: any) => boolean} sameKind
 * @param {() => number} random
 */
function pickDistractors(target, pool, sameKind, random) {
  const others = pool.filter((e) => e.id !== target.id && !tooClose(e, target));
  return [
    ...shuffle(others.filter(sameKind), random),
    ...shuffle(
      others.filter((e) => !sameKind(e)),
      random,
    ),
  ].slice(0, 3);
}

/**
 * Question sur un mot du lexique : de l'arabe vers le français ; une fois le mot un peu connu,
 * une fois sur deux dans l'autre sens.
 * @param {any} entry
 * @param {any[]} lexicon
 * @param {number} level
 * @param {() => number} [random]
 * @returns {MeaningQuestion}
 */
export function buildWordQuestion(entry, lexicon, level, random = Math.random) {
  const reversed = level >= 1 && random() < 0.5;
  const options = [entry, ...pickDistractors(entry, lexicon, (e) => e.type === entry.type, random)];
  return {
    key: wordKey(entry.id),
    instruction: reversed ? 'Quel mot arabe a ce sens ?' : 'Que veut dire ce mot ?',
    subject: reversed ? { french: entry.meaning } : { text: entry.text },
    choices: shuffle(options, random).map((e) => ({
      id: e.id,
      label: reversed ? e.text : e.meaning,
      arabic: reversed,
    })),
    correctId: entry.id,
    explanation: `${entry.text} (${entry.transliteration}) : ${entry.meaning}.`,
  };
}

/**
 * Découpe un mot autour des morceaux à mettre en évidence, sans changer le texte.
 * @param {string} text
 * @param {string[]} parts
 * @param {string} position - « devant », « fin » ou « autour »
 * @returns {Array<{ text: string, on: boolean }>}
 */
export function splitAffix(text, parts, position) {
  const start = position === 'fin' ? '' : parts[0];
  const end = position === 'devant' ? '' : parts.at(-1);
  if (!text.startsWith(start) || !text.endsWith(end)) {
    throw new Error(`Morceau introuvable dans ${text}`);
  }
  return [
    { text: start, on: true },
    { text: text.slice(start.length, text.length - end.length), on: false },
    { text: end, on: true },
  ].filter((segment) => segment.text !== '');
}

/**
 * Question sur un morceau collé, montré en couleur dans un mot du Coran.
 * @param {any} affix
 * @param {any[]} affixes
 * @param {() => number} [random]
 * @returns {MeaningQuestion}
 */
export function buildAffixQuestion(affix, affixes, random = Math.random) {
  const options = [
    affix,
    ...pickDistractors(affix, affixes, (a) => a.position === affix.position, random),
  ];
  const { example } = affix;
  return {
    key: affixKey(affix.id),
    instruction: 'Que veut dire la partie en couleur ?',
    subject: { parts: splitAffix(example.text, example.parts, affix.position) },
    choices: shuffle(options, random).map((a) => ({ id: a.id, label: a.meaning })),
    correctId: affix.id,
    explanation: `${affix.transliteration} : ${affix.meaning}. Le mot entier, ${example.transliteration}, veut dire « ${example.meaning} ».`,
  };
}

/**
 * Question sur le sens d'un verset. Les mauvaises réponses viennent d'abord de la même
 * sourate ; un verset de même texte ou de même sens n'est jamais proposé.
 * @param {any} verse
 * @param {any} surah
 * @param {any[]} surahs
 * @param {() => number} [random]
 * @returns {MeaningQuestion}
 */
export function buildVerseQuestion(verse, surah, surahs, random = Math.random) {
  const elsewhere = surahs.filter((s) => s.number !== surah.number).flatMap((s) => s.verses);
  const seen = new Set([verse.meaning]);
  const options = [verse];
  for (const v of [...shuffle(surah.verses, random), ...shuffle(elsewhere, random)]) {
    if (options.length === 4) break;
    if (v.textUthmani === verse.textUthmani || seen.has(v.meaning)) continue;
    seen.add(v.meaning);
    options.push(v);
  }
  return {
    key: verseKey(verse.id),
    instruction: 'Que veut dire ce verset ?',
    subject: { text: verse.textUthmani, verse: true },
    choices: shuffle(options, random).map((v) => ({ id: v.id, label: v.meaning })),
    correctId: verse.id,
    explanation: `Mot à mot : ${verse.words.map((w) => w.meaning).join(' · ')}.`,
  };
}

/** Sens réduit à l'essentiel, pour ne pas opposer « ne… pas » et « et ne… pas ». */
const core = (meaning) =>
  meaning
    .replace(/\([^)]*\)/g, '')
    .replace(/^et /, '')
    .trim();

/**
 * Question sur un mot d'un verset, le mot étant montré dans son verset. Elle n'est pas notée :
 * elle prépare la question sur le verset entier.
 * @param {any} verse
 * @param {any} surah
 * @param {any[]} surahs
 * @param {() => number} [random]
 * @returns {MeaningQuestion}
 */
export function buildContextQuestion(verse, surah, surahs, random = Math.random) {
  const [index] = shuffle([...verse.words.keys()], random);
  const word = verse.words[index];
  const here = surah.verses.flatMap((v) => v.words);
  const elsewhere = surahs.filter((s) => s.number !== surah.number).flatMap((s) => s.verses);
  const pool = [
    ...shuffle(here, random),
    ...shuffle(
      elsewhere.flatMap((v) => v.words),
      random,
    ),
  ];
  const options = [word];
  for (const w of pool) {
    if (options.length === 4) break;
    const sameWord = w.lexiconId && w.lexiconId === word.lexiconId;
    const closeMeaning = options.some(
      (o) => core(o.meaning).includes(core(w.meaning)) || core(w.meaning).includes(core(o.meaning)),
    );
    if (!sameWord && !closeMeaning) options.push(w);
  }
  return {
    key: null,
    instruction: 'Dans ce verset, que veut dire le mot en couleur ?',
    subject: {
      parts: verse.words.flatMap((w, i) => [
        ...(i > 0 ? [{ text: ' ', on: false }] : []),
        { text: w.text, on: i === index },
      ]),
      verse: true,
    },
    choices: shuffle(
      options.map((o) => ({ id: o.meaning, label: o.meaning })),
      random,
    ),
    correctId: word.meaning,
    explanation: `${word.transliteration} : « ${word.meaning} ».`,
  };
}

/**
 * Exercice d'une sourate : pour chaque verset, un mot puis le verset entier. Un verset d'un
 * seul mot n'a que la question sur le verset.
 * @param {any} surah
 * @param {any[]} surahs
 * @param {() => number} [random]
 * @returns {MeaningQuestion[]}
 */
export function buildSurahQuiz(surah, surahs, random = Math.random) {
  return surah.verses.flatMap((verse) => [
    ...(verse.words.length > 1 ? [buildContextQuestion(verse, surah, surahs, random)] : []),
    buildVerseQuestion(verse, surah, surahs, random),
  ]);
}
