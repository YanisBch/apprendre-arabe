// Modes du verbe à l'inaccompli (v7) : indicatif (marfūʿ), subjonctif (manṣūb) et jussif
// (majzūm), reconnus sur des formes tirées du Coran.
//
// Chaque exercice (verbMoods.json) désigne un verset par sa référence et un mot par sa
// position. Le texte des versets n'est jamais saisi : il vient de fatiha.json, des exemples de
// rules.json ou de verses.json (importé depuis Tanzil). Pour se protéger d'une erreur de
// position, chaque exercice donne aussi le squelette du mot (ses lettres, sans signes) et le
// signe attendu à la fin : `checkMoodItem` les compare au texte importé (décision 67).
// Fonctions pures : le hasard est passé en paramètre.

import { splitQuranWords } from '../quranText.js';
import { MARKS, splitClusters } from './arabic.js';

/** Les trois modes, dans l'ordre d'affichage. */
export const MOODS = {
  indicatif: { label: 'Indicatif', term: 'marfūʿ' },
  subjonctif: { label: 'Subjonctif', term: 'manṣūb' },
  jussif: { label: 'Jussif', term: 'majzūm' },
};

/** Signe de fin attendu, et sa description. */
export const MOOD_SIGNS = {
  damma: 'ḍamma finale',
  fatha: 'fatḥa finale',
  sukun: 'sukūn final',
  nun: 'nūn final conservé (-ūna, -īna, -āni)',
  nun_dropped: 'nūn final supprimé (-ū, suivi d’un alif muet)',
};

/** Signes coraniques et voyelles retirés pour obtenir le squelette d'un mot. */
const NON_LETTERS = /[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED]|\u0640|\u0670/gu;

/**
 * Lettres d'un mot, sans voyelles ni signes.
 * @param {string} word
 */
export function skeleton(word) {
  return word.replace(NON_LETTERS, '');
}

/**
 * Indique si la fin d'un mot porte le signe attendu.
 * @param {string} word - texte « Simple » (signes complets)
 * @param {keyof typeof MOOD_SIGNS} sign
 */
export function hasSign(word, sign) {
  const clusters = splitClusters(word).filter((c) => c.base !== 'ـ');
  const last = clusters.at(-1);
  const before = clusters.at(-2);
  if (!last) return false;
  if (sign === 'damma') return last.marks.includes(MARKS.damma);
  if (sign === 'fatha') return last.marks.includes(MARKS.fatha);
  if (sign === 'sukun') return last.marks.includes(MARKS.sukun);
  if (sign === 'nun') return last.base === 'ن' && ['و', 'ي', 'ا'].includes(before?.base);
  if (sign === 'nun_dropped') return last.base === 'ا' && before?.base === 'و';
  return false;
}

/**
 * Cherche le texte d'un verset dans les contenus déjà présents.
 * @param {{ fatiha: any[], ruleExamples: any[], verses: any[] }} sources
 * @returns {(ref: string) => { text: string, textUthmani: string | null } | null}
 */
export function verseLookup({ fatiha, ruleExamples, verses }) {
  const map = new Map();
  for (const v of fatiha) map.set(`${v.surah}:${v.ayah}`, v);
  for (const e of ruleExamples) {
    if (e.kind === 'verse' && e.quran?.references?.length === 1) map.set(e.quran.references[0], e);
  }
  for (const v of verses) if (typeof v.text === 'string') map.set(v.ref, v);
  return (ref) => {
    const found = map.get(ref);
    return found ? { text: found.text, textUthmani: found.textUthmani ?? null } : null;
  };
}

/**
 * Contrôle un exercice sur le texte du verset.
 * @param {any} item
 * @param {string} text - texte « Simple » du verset
 * @returns {string[]} erreurs (vide si l'exercice est cohérent avec le texte)
 */
export function checkMoodItem(item, text) {
  const errors = [];
  const words = splitQuranWords(text);
  const word = words[item.wordIndex];
  if (!word) return [`${item.id} : pas de mot n° ${item.wordIndex + 1} dans ${item.ref}`];
  if (skeleton(word) !== item.skeleton) {
    errors.push(
      `${item.id} : le mot n° ${item.wordIndex + 1} est « ${skeleton(word)} », et non « ${item.skeleton} »`,
    );
  }
  if (!hasSign(word, item.sign))
    errors.push(`${item.id} : signe attendu absent (${MOOD_SIGNS[item.sign]})`);
  if (item.marker) {
    const marker = words[item.marker.wordIndex];
    if (!marker || skeleton(marker) !== item.marker.skeleton) {
      errors.push(
        `${item.id} : la particule attendue n'est pas au mot n° ${item.marker.wordIndex + 1}`,
      );
    }
  }
  return errors;
}

/**
 * Exercices utilisables : verset disponible et cohérent avec l'exercice.
 * @param {any[]} items
 * @param {ReturnType<typeof verseLookup>} lookup
 */
export function availableMoodItems(items, lookup) {
  return items.filter((item) => {
    const verse = lookup(item.ref);
    return verse !== null && checkMoodItem(item, verse.text).length === 0;
  });
}

/**
 * Les trois modes sont-ils représentés ? (sinon l'exercice n'a pas de sens)
 * @param {any[]} available
 */
export function coversAllMoods(available) {
  return Object.keys(MOODS).every((mood) => available.some((item) => item.mood === mood));
}

/**
 * Explication d'un exercice, construite à partir de ses champs.
 * @param {any} item
 */
export function explainMood(item) {
  const mood = MOODS[item.mood];
  const at = item.mood === 'indicatif' ? 'à l’indicatif' : `au ${mood.label.toLowerCase()}`;
  const cause = item.marker
    ? `après ${item.marker.label}, le verbe est ${at} (${mood.term})`
    : `sans particule qui le change, le verbe est ${at} (${mood.term})`;
  return `${cause[0].toUpperCase()}${cause.slice(1)} : ${MOOD_SIGNS[item.sign]}.`;
}

/**
 * Question : à quel mode est le verbe en surbrillance ?
 * @param {any} item
 * @param {ReturnType<typeof verseLookup>} lookup
 */
export function buildMoodQuestion(item, lookup) {
  const verse = lookup(item.ref);
  if (!verse) throw new Error(`Verset ${item.ref} non disponible`);
  const simpleWords = splitQuranWords(verse.text);
  const uthmaniWords = verse.textUthmani ? splitQuranWords(verse.textUthmani) : null;
  // La graphie ʿUthmānī n'est utilisée que si elle se découpe en autant de mots.
  const useUthmani = uthmaniWords !== null && uthmaniWords.length === simpleWords.length;
  return {
    collection: 'irab',
    itemId: `mode:${item.id}`,
    ref: item.ref,
    words: useUthmani ? uthmaniWords : simpleWords,
    focus: item.wordIndex,
    markerIndex: item.marker?.wordIndex ?? null,
    instruction: 'À quel mode est le verbe en surbrillance ?',
    choices: Object.entries(MOODS).map(([id, m]) => ({ id, label: m.label, detail: m.term })),
    correctId: item.mood,
    explanation: explainMood(item),
  };
}
