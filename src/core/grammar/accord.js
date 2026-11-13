// Accord de la désinence selon la fonction (v7) : un nom singulier défini, une fonction
// (sujet, complément d'objet, après une préposition…), et l'apprenant choisit la bonne
// désinence (ḍamma, fatḥa ou kasra).
//
// Règle (décision 66, à valider) : marfūʿ → ḍamma, manṣūb → fatḥa, majrūr → kasra, pour les
// noms singuliers défini à déclinaison complète (triptotes). Les formes ne sont pas saisies :
// elles sont calculées à partir de la forme définie de nouns.json (qui finit par une ḍamma).
// Fonctions pures : le hasard est passé en paramètre.

import { DESINENCES } from '../irab.js';
import { shuffle } from '../random.js';
import { MARKS, joinClusters, splitClusters } from './arabic.js';

/** Voyelles finales possibles d'un nom défini, dans l'ordre d'affichage. */
export const CASE_VOWELS = ['damma', 'fatha', 'kasra'];

/** Translittération de chaque voyelle finale. */
const VOWEL_SOUND = { damma: 'u', fatha: 'a', kasra: 'i' };

/**
 * Noms utilisables : singuliers à déclinaison complète (ils prennent le tanwīn), dont la
 * forme définie finit par une ḍamma.
 * @param {any[]} nouns
 */
export function accordNouns(nouns) {
  return nouns.filter(
    (n) =>
      n.number === 'singular' &&
      n.takesTanwin &&
      splitClusters(n.definite.text).at(-1)?.marks.includes(MARKS.damma) &&
      n.definite.transliteration.endsWith('u'),
  );
}

/**
 * Forme définie d'un nom avec la voyelle finale demandée.
 * @param {{ text: string, transliteration: string }} definite - forme au cas sujet (ḍamma)
 * @param {'damma' | 'fatha' | 'kasra'} vowel
 */
export function withCaseVowel(definite, vowel) {
  const clusters = splitClusters(definite.text);
  const last = clusters.at(-1);
  last.marks = last.marks.map((m) => (m === MARKS.damma ? MARKS[vowel] : m));
  return {
    text: joinClusters(clusters),
    transliteration: definite.transliteration.replace(/u$/, VOWEL_SOUND[vowel]),
  };
}

/**
 * Question d'accord.
 * @param {any} fn - fonction (irabAccord.json → functions[])
 * @param {any[]} nouns - noms utilisables (accordNouns)
 * @param {Record<string, { label: string, term: string, desinence: string }>} cases
 * @param {() => number} [random]
 */
export function buildAccordQuestion(fn, nouns, cases, random = Math.random) {
  const [noun] = shuffle(nouns, random);
  const expected = cases[fn.case];
  const forms = CASE_VOWELS.map((vowel) => ({ vowel, ...withCaseVowel(noun.definite, vowel) }));
  const correct = forms.find((f) => f.vowel === expected.desinence);
  return {
    collection: 'irab',
    itemId: `accord:${fn.id}`,
    instruction: `Ce nom est ${fn.label.toLowerCase()} (${fn.term}). Quelle désinence porte-t-il ?`,
    subject: {
      text: noun.definite.text.replace(/[\u064B-\u0652]$/u, ''),
      translation: noun.translation,
    },
    choices: shuffle(forms, random).map((f) => ({
      id: f.vowel,
      label: f.text,
      detail: `${DESINENCES[f.vowel]} · ${f.transliteration}`,
      arabic: true,
    })),
    correctId: expected.desinence,
    explanation: `${fn.label} (${fn.term}) : ${expected.label} (${expected.term}), donc ${DESINENCES[expected.desinence]} — ${correct.text} (${correct.transliteration}).`,
  };
}
