// Sons proches (v6) : paires de lettres souvent confondues à l'oreille, et exercice de
// discrimination.
//
// Deux modes (décision pédagogique 54, à valider) :
//   - « audio » : on entend une lettre et on la retrouve parmi 2 ou 3 propositions. Ce mode
//     n'est proposé que si le fichier audio de la lettre existe (aucun audio n'est fourni
//     pour l'instant, sauf les fichiers provisoires de l'alphabet en développement) ;
//   - « lecture » : sans audio, on lit une translittération (ṣayfun) et on retrouve le mot
//     arabe parmi la paire minimale (صَيْفٌ / سَيْفٌ). Le repère d'articulation est donné
//     dans la correction.
// Fonctions pures : le contenu et le hasard sont passés en paramètres.

import { shuffle } from '../random.js';

/**
 * @typedef {object} SoundPair
 * @property {string} id - ex. « sad-sin »
 * @property {[string, string]} letters - identifiants (alphabet.json, ou « hamza »)
 * @property {string} tip - repère d'articulation
 * @property {Array<{ letterId: string, text: string, transliteration: string, translation: string }>} minimalPair
 */

/**
 * @typedef {{ id: string, char: string, name: { fr: string }, transliteration: string }} PairLetter
 */

/**
 * Lettres qui forment une autre paire avec l'une des deux lettres de la paire
 * (ex. pour ص / س : ث, confondue avec س). Elles servent de troisième proposition.
 * @param {SoundPair} pair
 * @param {SoundPair[]} allPairs
 * @returns {string[]}
 */
export function relatedLetterIds(pair, allPairs) {
  const related = new Set();
  for (const other of allPairs) {
    if (other.id === pair.id) continue;
    if (other.letters.some((id) => pair.letters.includes(id))) {
      for (const id of other.letters) if (!pair.letters.includes(id)) related.add(id);
    }
  }
  return [...related];
}

/**
 * Lettres proposées pour une paire : les deux lettres, et une troisième lettre confondue
 * avec l'une d'elles quand il y en a une.
 * @param {SoundPair} pair
 * @param {SoundPair[]} allPairs
 * @param {() => number} [random]
 */
export function pairChoiceIds(pair, allPairs, random = Math.random) {
  const [third] = shuffle(relatedLetterIds(pair, allPairs), random);
  return shuffle(third ? [...pair.letters, third] : [...pair.letters], random);
}

/**
 * Question de discrimination.
 * @param {SoundPair} pair
 * @param {object} options
 * @param {SoundPair[]} options.allPairs
 * @param {(id: string) => PairLetter} options.getLetter
 * @param {'audio' | 'reading'} options.mode
 * @param {() => number} [options.random]
 */
export function buildPairQuestion(pair, { allPairs, getLetter, mode, random = Math.random }) {
  if (mode === 'audio') {
    const [targetId] = shuffle(pair.letters, random);
    const target = getLetter(targetId);
    return {
      collection: 'soundPairs',
      itemId: pair.id,
      mode,
      instruction: 'Écoutez : quelle lettre entendez-vous ?',
      audioOf: target,
      subject: null,
      choices: pairChoiceIds(pair, allPairs, random).map((id) => {
        const letter = getLetter(id);
        return { id, label: `${letter.char} · ${letter.name.fr}` };
      }),
      correctId: targetId,
      explanation: `C’était ${target.char} (${target.name.fr}). ${pair.tip}`,
    };
  }

  const [target] = shuffle(pair.minimalPair, random);
  const letter = getLetter(target.letterId);
  return {
    collection: 'soundPairs',
    itemId: pair.id,
    mode,
    instruction: `Lequel de ces mots se lit « ${target.transliteration} » ?`,
    audioOf: null,
    subject: {
      text: null,
      transliteration: target.transliteration,
      translation: target.translation,
    },
    choices: shuffle(
      pair.minimalPair.map((w) => ({ id: w.letterId, label: w.text, arabic: true })),
      random,
    ),
    correctId: target.letterId,
    explanation: `${target.text} (${target.transliteration}, « ${target.translation} ») s’écrit avec ${letter.char} (${letter.name.fr}). ${pair.tip}`,
  };
}
