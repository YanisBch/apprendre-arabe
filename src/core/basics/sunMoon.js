// Lettres solaires et lunaires (v6) : classement d'une lettre ou d'un mot, transformation
// d'un nom avec l'article ال et sa prononciation.
//
// Règle (décision pédagogique 52, à valider) :
//   - 14 lettres solaires : ت ث د ذ ر ز س ش ص ض ط ظ ل ن. Devant elles, le lām de l'article
//     ne se prononce pas et la lettre suivante prend une shadda (الشَّمْسُ, aš-šamsu) ;
//   - 14 lettres lunaires : ا ب ج ح خ ع غ ف ق ك م ه و ي, et la hamza sous toutes ses formes.
//     Devant elles, le lām se prononce et porte un sukūn (الْقَمَرُ, al-qamaru).
// La liste des lettres solaires et la transformation viennent de grammar/article.js (v3) :
// une seule source pour la règle.
// Fonctions pures : le hasard est passé en paramètre.

import { splitClusters } from '../grammar/arabic.js';
import { SUN_LETTERS, addArticle, isSunLetter, removeTanwin } from '../grammar/article.js';
import { articleDistractors } from '../grammar/distractors.js';
import { shuffle } from '../random.js';

/** Les 14 lettres lunaires, en caractères arabes (l'alif compris). */
export const MOON_LETTERS = 'ابجحخعغفقكمهوي';

/** Formes de la hamza (toutes lunaires). L'alif madda (آ) porte aussi une hamza. */
export const HAMZA_CHARS = 'ءأإؤئآ';

/** Libellés des deux catégories. */
export const SUN_MOON_LABELS = { sun: 'Lettre solaire', moon: 'Lettre lunaire' };

export { SUN_LETTERS };

/**
 * Catégorie d'une lettre arabe.
 * @param {string} char
 * @returns {'sun' | 'moon' | null} null si ce n'est pas une lettre de l'alphabet
 */
export function classifyChar(char) {
  if (isSunLetter(char)) return 'sun';
  if (MOON_LETTERS.includes(char) || HAMZA_CHARS.includes(char)) return 'moon';
  return null;
}

/**
 * Catégorie d'un mot sans article, d'après sa première lettre (les signes sont ignorés).
 * @param {string} text
 */
export function classifyWord(text) {
  const [first] = splitClusters(text);
  return first ? classifyChar(first.base) : null;
}

/**
 * Identifiant (alphabet.json) de la lettre qui commence un mot. Une hamza initiale
 * (أ إ آ) compte comme un alif.
 * @param {string} text
 * @param {Array<{ id: string, char: string }>} letters
 */
export function firstLetterId(text, letters) {
  const [first] = splitClusters(text);
  if (!first) return null;
  const char = 'أإآ'.includes(first.base) ? 'ا' : first.base;
  return letters.find((l) => l.char === char)?.id ?? null;
}

/**
 * @typedef {object} SunMoonWord
 * @property {string} letterId - lettre qui commence le mot (et qui décide de la catégorie)
 * @property {'sun' | 'moon'} type
 * @property {{ text: string, transliteration: string }} indefinite
 * @property {string} translation
 * @property {string} source - « sunMoon » (exemple de la leçon) ou « nouns » (grammaire)
 */

/**
 * Réunit les mots utilisables dans les exercices : l'exemple de chaque lettre
 * (sunMoon.json) et les noms annotés de la grammaire (nouns.json, v3).
 * @param {any[]} sunMoonEntries
 * @param {any[]} nouns
 * @param {Array<{ id: string, char: string }>} letters
 * @returns {SunMoonWord[]}
 */
export function buildSunMoonPool(sunMoonEntries, nouns, letters) {
  const fromLessons = sunMoonEntries.map((e) => ({
    letterId: e.letterId,
    type: e.type,
    indefinite: e.example.indefinite,
    translation: e.example.translation,
    source: 'sunMoon',
  }));
  const fromNouns = nouns.map((n) => ({
    letterId: firstLetterId(n.indefinite.text, letters),
    type: n.articleType,
    indefinite: n.indefinite,
    translation: n.translation,
    source: 'nouns',
  }));
  return [...fromLessons, ...fromNouns];
}

/**
 * Mots de la réserve qui commencent par une lettre donnée.
 * @param {SunMoonWord[]} pool
 * @param {string} letterId
 */
export function wordsForLetter(pool, letterId) {
  return pool.filter((w) => w.letterId === letterId);
}

/**
 * Translittération sans tanwīn (la voyelle brève reste) : celle du nom défini sans « al- ».
 * @param {{ text: string, transliteration: string }} indefinite
 */
function bareTransliteration(indefinite) {
  const { hadTanwin } = removeTanwin(indefinite.text);
  return hadTanwin ? indefinite.transliteration.replace(/n$/, '') : indefinite.transliteration;
}

/**
 * Prononciations erronées typiques d'un nom avec l'article.
 * @param {{ text: string, transliteration: string }} indefinite
 * @returns {string[]} 3 lectures erronées au plus, toutes différentes de la bonne
 */
export function pronunciationDistractors(indefinite) {
  const correct = addArticle(indefinite);
  const { hadTanwin } = removeTanwin(indefinite.text);
  const bare = bareTransliteration(indefinite);
  const startsWithVowel = /^[aiuāīū]/.test(bare);
  const candidates = correct.sun
    ? [
        `al-${bare}`, // lām prononcé devant une solaire
        hadTanwin && `${correct.transliteration}n`, // tanwīn conservé
        `a-${bare}`, // lām effacé, mais lettre non doublée
        `al-${bare[0]}${bare}`, // lām prononcé et lettre doublée
      ]
    : [
        startsWithVowel ? `a-${bare}` : `a${bare[0]}-${bare}`, // assimilation devant une lunaire
        hadTanwin && `${correct.transliteration}n`, // tanwīn conservé
        `a-${bare}`, // lām oublié
        bare, // article oublié
      ];
  return [...new Set(candidates.filter(Boolean))]
    .filter((c) => c !== correct.transliteration)
    .slice(0, 3);
}

/**
 * Explication de la transformation d'un nom.
 * @param {SunMoonWord} word
 */
export function explainTransformation(word) {
  const result = addArticle(word.indefinite);
  const [first] = splitClusters(word.indefinite.text);
  return result.sun
    ? `${first.base} est une lettre solaire : le lām de ال ne se prononce pas et ${first.base} prend une shadda. On lit ${result.text} (${result.transliteration}).`
    : `${first.base} est une lettre lunaire : le lām de ال se prononce (sukūn). On lit ${result.text} (${result.transliteration}).`;
}

/**
 * @typedef {object} ChoiceStep
 * @property {string} instruction
 * @property {Array<{ id: string, label: string, arabic?: boolean }>} choices
 * @property {string} correctId
 */

/**
 * Exercice de classement : placer un mot dans la bonne catégorie.
 * @param {SunMoonWord} word
 * @returns {ChoiceStep & { collection: 'sunMoon', itemId: string, subject: object, explanation: string }}
 */
export function buildClassificationQuestion(word) {
  return {
    collection: 'sunMoon',
    itemId: word.letterId,
    instruction: 'Dans quelle catégorie placer ce mot ?',
    subject: { ...word.indefinite, translation: word.translation },
    // Toujours dans le même ordre : l'apprenant classe, il ne cherche pas le bouton.
    choices: [
      { id: 'sun', label: SUN_MOON_LABELS.sun },
      { id: 'moon', label: SUN_MOON_LABELS.moon },
    ],
    correctId: word.type,
    explanation: explainTransformation(word),
  };
}

/**
 * Exercice de transformation, en deux temps : écrire le nom avec ال, puis le prononcer.
 * Il n'est réussi que si les deux réponses sont justes.
 * @param {SunMoonWord} word
 * @param {() => number} [random]
 */
export function buildTransformationQuestion(word, random = Math.random) {
  const result = addArticle(word.indefinite);
  return {
    collection: 'sunMoon',
    itemId: word.letterId,
    subject: { ...word.indefinite, translation: word.translation },
    writing: {
      instruction: 'Ajoutez l’article ال à ce nom :',
      choices: shuffle(
        [result.text, ...articleDistractors(word.indefinite)].map((t) => ({
          id: t,
          label: t,
          arabic: true,
        })),
        random,
      ),
      correctId: result.text,
    },
    reading: {
      instruction: `Comment se prononce ${result.text} ?`,
      choices: shuffle(
        [result.transliteration, ...pronunciationDistractors(word.indefinite)].map((t) => ({
          id: t,
          label: t,
        })),
        random,
      ),
      correctId: result.transliteration,
    },
    result,
    explanation: explainTransformation(word),
  };
}

/**
 * Résultat d'une question en deux temps.
 * @param {{ writing: ChoiceStep, reading: ChoiceStep }} question
 * @param {string} writingAnswer
 * @param {string} readingAnswer
 */
export function isTransformationCorrect(question, writingAnswer, readingAnswer) {
  return (
    writingAnswer === question.writing.correctId && readingAnswer === question.reading.correctId
  );
}
