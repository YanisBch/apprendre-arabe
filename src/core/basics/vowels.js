// Voyelles (v6) : exemples des voyelles brèves sur chaque lettre, identification et lecture
// d'une voyelle, différence entre voyelle brève et voyelle longue.
// Les réponses sont enregistrées dans la collection « harakat », sur le signe concerné :
// la maîtrise des voyelles reste suivie au même endroit qu'en v2.
// Fonctions pures : le contenu et le hasard sont passés en paramètres.

import { applyHaraka, canCarryHaraka } from '../harakat.js';
import { shuffle } from '../random.js';

/** Les trois voyelles brèves. */
export const SHORT_VOWEL_IDS = ['fatha', 'damma', 'kasra'];

/** Voyelle brève → voyelle longue correspondante. */
export const LONG_OF = { fatha: 'long_a', damma: 'long_u', kasra: 'long_i' };

/** Voyelle longue → voyelle brève correspondante. */
export const SHORT_OF = Object.fromEntries(Object.entries(LONG_OF).map(([s, l]) => [l, s]));

/**
 * @typedef {import('../harakat.js').Haraka} Haraka
 * @typedef {{ id: string, char: string, transliteration: string, name: { fr: string } }} Letter
 */

/** @param {Haraka[]} harakat @param {string} id */
function find(harakat, id) {
  const haraka = harakat.find((x) => x.id === id);
  if (!haraka) throw new Error(`Signe inconnu : ${id}`);
  return haraka;
}

/**
 * Les trois voyelles brèves appliquées à chaque lettre qui peut les porter (l'alif est exclu).
 * @param {Letter[]} letters
 * @param {Haraka[]} harakat
 */
export function shortVowelTable(letters, harakat) {
  return letters.filter(canCarryHaraka).map((letter) => ({
    letterId: letter.id,
    char: letter.char,
    name: letter.name.fr,
    examples: SHORT_VOWEL_IDS.map((id) => ({
      harakaId: id,
      ...applyHaraka(find(harakat, id), letter),
    })),
  }));
}

/**
 * Paire brève / longue pour une lettre (ka / kā, ku / kū, ki / kī).
 * @param {Letter} letter
 * @param {Haraka[]} harakat
 */
export function shortLongPairs(letter, harakat) {
  return SHORT_VOWEL_IDS.map((id) => ({
    shortId: id,
    longId: LONG_OF[id],
    short: applyHaraka(find(harakat, id), letter),
    long: applyHaraka(find(harakat, LONG_OF[id]), letter),
  }));
}

/**
 * Question en deux temps : identifier la voyelle portée par une lettre, puis la lire.
 * Elle n'est réussie que si les deux réponses sont justes.
 * @param {Letter} letter
 * @param {Haraka[]} harakat
 * @param {() => number} [random]
 * @param {string} [vowelId] - voyelle imposée (sinon tirée au hasard)
 */
export function buildVowelQuestion(letter, harakat, random = Math.random, vowelId = null) {
  if (!canCarryHaraka(letter)) throw new Error(`La lettre ${letter.id} ne porte pas de voyelle`);
  const targetId = vowelId ?? shuffle(SHORT_VOWEL_IDS, random)[0];
  const target = find(harakat, targetId);
  const { text, transliteration } = applyHaraka(target, letter);
  const vowels = SHORT_VOWEL_IDS.map((id) => find(harakat, id));
  return {
    collection: 'harakat',
    itemId: targetId,
    text,
    identify: {
      instruction: `Quelle voyelle porte la lettre ${letter.name.fr} ?`,
      choices: vowels.map((v) => ({ id: v.id, label: v.name.fr })),
      correctId: targetId,
    },
    read: {
      instruction: `Comment se lit ${text} ?`,
      choices: shuffle(
        vowels.map((v) => {
          const reading = applyHaraka(v, letter).transliteration;
          return { id: reading, label: reading };
        }),
        random,
      ),
      correctId: transliteration,
    },
    explanation: `${text} : ${letter.name.fr} avec une ${target.name.fr}, on lit « ${transliteration} ».`,
  };
}

/**
 * Question sur la longueur : lire une syllabe brève ou longue (ka, kā, ku…).
 * Les propositions contiennent toujours la syllabe de même timbre et d'autre longueur.
 * @param {Letter} letter
 * @param {Haraka[]} harakat
 * @param {() => number} [random]
 * @param {string} [targetIdOrNull] - syllabe imposée (sinon tirée au hasard)
 */
export function buildLengthQuestion(letter, harakat, random = Math.random, targetIdOrNull = null) {
  if (!canCarryHaraka(letter)) throw new Error(`La lettre ${letter.id} ne porte pas de voyelle`);
  const all = [...SHORT_VOWEL_IDS, ...Object.values(LONG_OF)];
  const targetId = targetIdOrNull ?? shuffle(all, random)[0];
  const counterpartId = LONG_OF[targetId] ?? SHORT_OF[targetId];
  const others = shuffle(
    all.filter((id) => id !== targetId && id !== counterpartId),
    random,
  ).slice(0, 2);
  const target = find(harakat, targetId);
  const { text, transliteration } = applyHaraka(target, letter);
  const isLong = targetId in SHORT_OF;
  return {
    collection: 'harakat',
    itemId: targetId,
    text,
    instruction: `Comment se lit ${text} ?`,
    choices: shuffle([targetId, counterpartId, ...others], random).map((id) => ({
      id,
      label: applyHaraka(find(harakat, id), letter).transliteration,
    })),
    correctId: targetId,
    explanation: isLong
      ? `${text} se lit « ${transliteration} » : la voyelle est suivie de sa lettre de prolongation, on la tient deux temps.`
      : `${text} se lit « ${transliteration} » : voyelle brève, sans lettre de prolongation, un seul temps.`,
  };
}
