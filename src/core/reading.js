// Logique de lecture des mots vocalisés : lecture guidée lettre par lettre,
// propositions de lecture et dictée visuelle.
//
// Un mot est découpé en segments, un par lettre : la lettre, ses signes et le son
// produit. Deux rôles particuliers :
//   - « madd »   : lettre de prolongation (ا و ي) qui allonge la voyelle précédente ;
//   - « silent » : lettre muette (ex. l'alif qui suit un fatḥatān).

import { shuffle } from './random.js';

/**
 * @typedef {object} Segment
 * @property {string} letterId
 * @property {string[]} marks - identifiants des harakāt portés par la lettre
 * @property {string} text - la lettre et ses signes (normalisé NFC)
 * @property {string} sound - son produit par ce segment (« ki », « n », « ā »…)
 * @property {'madd' | 'silent'} [role]
 *
 * @typedef {object} Word
 * @property {string} id
 * @property {1 | 2} level
 * @property {string} text
 * @property {string} transliteration
 * @property {string} translation
 * @property {Segment[]} segments
 */

const SHORT_TO_LONG = { a: 'ā', u: 'ū', i: 'ī' };
const SHORT_VOWELS = ['a', 'i', 'u'];
const LONG_VOWELS = ['ā', 'ī', 'ū'];
const VOWEL_MARKS = {
  fatha: 'َ',
  damma: 'ُ',
  kasra: 'ِ',
  fathatan: 'ً',
  dammatan: 'ٌ',
  kasratan: 'ٍ',
};

/**
 * Assemble la lecture d'une suite de segments. Une lettre de prolongation
 * remplace la voyelle brève qui la précède par la voyelle longue (ta + ā → tā) ;
 * une lettre muette n'ajoute rien.
 * @param {Pick<Segment, 'sound' | 'role'>[]} segments
 * @returns {string}
 */
export function joinSounds(segments) {
  let result = '';
  for (const segment of segments) {
    if (segment.role === 'silent') continue;
    if (segment.role === 'madd') result = result.slice(0, -1) + segment.sound;
    else result += segment.sound;
  }
  return result;
}

/**
 * Vérifie qu'une lettre de prolongation suit bien la voyelle brève correspondante
 * (a avant ā, u avant ū, i avant ī).
 * @param {Segment[]} segments
 * @returns {boolean}
 */
export function hasConsistentMadd(segments) {
  return segments.every((segment, i) => {
    if (segment.role !== 'madd') return true;
    const previous = segments[i - 1];
    return Boolean(previous) && SHORT_TO_LONG[previous.sound.slice(-1)] === segment.sound;
  });
}

/**
 * Étapes de la lecture guidée : à chaque étape, une lettre de plus est lue.
 * @param {Word} word
 * @returns {Array<{ index: number, segment: Segment, reading: string }>}
 *   `reading` est la lecture cumulée jusqu'à cette lettre incluse.
 */
export function buildGuidedSteps(word) {
  return word.segments.map((segment, index) => ({
    index,
    segment,
    reading: joinSounds(word.segments.slice(0, index + 1)),
  }));
}

/**
 * Explication en français du rôle d'un segment, pour la lecture guidée.
 * @param {Segment} segment
 * @param {(id: string) => { name: { fr: string } } | undefined} getLetter
 * @param {(id: string) => { name: { fr: string } } | undefined} getHaraka
 * @returns {string}
 */
export function describeSegment(segment, getLetter, getHaraka) {
  const letterName = getLetter(segment.letterId)?.name.fr ?? segment.letterId;
  if (segment.role === 'silent') return `${letterName} : ne se prononce pas.`;
  if (segment.role === 'madd') return `${letterName} : prolonge la voyelle (${segment.sound}).`;
  if (segment.marks.length === 0) return `${letterName} sans signe : « ${segment.sound} ».`;
  const marks = segment.marks.map((id) => getHaraka(id)?.name.fr ?? id).join(' + ');
  return `${letterName} + ${marks} : « ${segment.sound} ».`;
}

/**
 * Variantes de son d'un segment, obtenues en changeant sa voyelle.
 * @param {Segment} segment
 * @returns {string[]}
 */
function soundVariants(segment) {
  const { sound, role } = segment;
  if (role === 'silent') return [];
  if (role === 'madd') return LONG_VOWELS.filter((v) => v !== sound);
  const tanwin = sound.match(/^(.*)([aiu])n$/);
  if (tanwin && segment.marks.some((m) => m.endsWith('tan'))) {
    return SHORT_VOWELS.filter((v) => v !== tanwin[2]).map((v) => `${tanwin[1]}${v}n`);
  }
  const short = sound.match(/^(.*)([aiu])$/);
  if (short) return SHORT_VOWELS.filter((v) => v !== short[2]).map((v) => `${short[1]}${v}`);
  // Consonne sans voyelle (sukūn) : variante où l'on ajoute à tort une voyelle.
  return [`${sound}a`];
}

/**
 * Lectures erronées plausibles d'un mot : une voyelle changée (puis deux si besoin).
 * @param {Word} word
 * @returns {string[]} variantes distinctes, sans la bonne lecture
 */
export function readingVariants(word) {
  const variants = new Set();
  const { segments } = word;
  const withSound = (changes) =>
    joinSounds(segments.map((s, i) => (i in changes ? { ...s, sound: changes[i] } : s)));

  segments.forEach((segment, i) => {
    soundVariants(segment).forEach((sound) => variants.add(withSound({ [i]: sound })));
  });
  // Mots très courts : on combine deux changements pour avoir assez de propositions.
  // (v11 : la bonne lecture, qui peut réapparaître après une prolongation, n'est pas comptée.)
  variants.delete(word.transliteration);
  if (variants.size < 3) {
    segments.forEach((a, i) => {
      segments.forEach((b, j) => {
        if (j <= i) return;
        soundVariants(a).forEach((sa) => {
          soundVariants(b).forEach((sb) => variants.add(withSound({ [i]: sa, [j]: sb })));
        });
      });
    });
    // v11 : mots de deux lettres terminés par une prolongation (mā, fī) : on ajoute la
    // lecture où la prolongation est oubliée (ma, fi).
    segments.forEach((segment, i) => {
      if (segment.role !== 'madd') return;
      variants.add(joinSounds(segments.map((s, j) => (j === i ? { ...s, role: 'silent' } : s))));
    });
  }
  variants.delete(word.transliteration);
  return [...variants];
}

/**
 * Propositions de lecture d'un mot : la bonne et des variantes plausibles,
 * complétées si nécessaire par la lecture d'autres mots.
 * @param {Word} word
 * @param {Word[]} otherWords
 * @param {number} [count]
 * @param {() => number} [random]
 * @returns {string[]}
 */
export function buildReadingChoices(word, otherWords, count = 4, random = Math.random) {
  const wrong = shuffle(readingVariants(word), random).slice(0, count - 1);
  const fillers = shuffle(
    otherWords
      .map((w) => w.transliteration)
      .filter((t) => t !== word.transliteration && !wrong.includes(t)),
    random,
  );
  while (wrong.length < count - 1 && fillers.length > 0) wrong.push(fillers.pop());
  return shuffle([word.transliteration, ...wrong], random);
}

/**
 * Tuiles de la dictée visuelle : un segment par tuile, plus des tuiles pièges
 * (même lettre, autre voyelle), le tout mélangé.
 * @param {Word} word
 * @param {(id: string) => { char: string } | undefined} getLetter
 * @param {number} [distractorCount]
 * @param {() => number} [random]
 * @returns {Array<{ id: string, text: string }>}
 */
export function buildDictationTiles(word, getLetter, distractorCount = 2, random = Math.random) {
  const tiles = word.segments.map((s, i) => ({ id: `segment-${i}`, text: s.text }));
  const used = new Set(tiles.map((t) => t.text));
  const candidates = [];
  for (const segment of word.segments) {
    const vowel = segment.marks.find((m) => m in VOWEL_MARKS);
    const letter = getLetter(segment.letterId);
    if (!vowel || !letter) continue;
    const family = vowel.endsWith('tan')
      ? ['fathatan', 'dammatan', 'kasratan']
      : ['fatha', 'damma', 'kasra'];
    // On conserve la shadda éventuelle pour que le piège reste crédible.
    const shadda = segment.marks.includes('shadda') ? '\u0651' : '';
    for (const alternative of family.filter((m) => m !== vowel)) {
      const text = (letter.char + shadda + VOWEL_MARKS[alternative]).normalize('NFC');
      if (!used.has(text)) {
        used.add(text);
        candidates.push(text);
      }
    }
  }
  const distractors = shuffle(candidates, random)
    .slice(0, distractorCount)
    .map((text, i) => ({ id: `piege-${i}`, text }));
  return shuffle([...tiles, ...distractors], random);
}

/**
 * Indique si une tuile est la bonne à la position donnée de la dictée.
 * @param {Word} word
 * @param {number} position - nombre de tuiles déjà placées
 * @param {string} tileText
 */
export function isExpectedTile(word, position, tileText) {
  const expected = word.segments[position];
  return Boolean(expected) && expected.text.normalize('NFC') === tileText.normalize('NFC');
}
