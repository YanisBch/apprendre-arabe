// Vocalisation d'un mot (v6) : dictée des voyelles et « erreurs fréquentes ».
//
//   - Dictée : on lit (ou on écoute) un mot, on voit ses lettres sans signes, et on choisit
//     le signe de chaque lettre pour reconstituer sa vocalisation.
//   - Erreurs fréquentes : un mot est affiché avec une erreur de vocalisation typique ;
//     on désigne la lettre fautive, puis on choisit le bon signe. La question n'est réussie
//     que si les deux réponses sont justes.
// Les erreurs proposées sont celles des débutants (décision pédagogique 56, à valider) :
// voyelle brève remplacée par une autre, sukūn remplacé par une voyelle, shadda oubliée,
// tanwīn oublié ou remplacé par un autre.
// Les mots viennent de words.json (segments lettre par lettre) ; les réponses sont
// enregistrées dans la collection « words ».
// Fonctions pures : le hasard est passé en paramètre.

import { MARKS, splitClusters } from '../grammar/arabic.js';
import { shuffle } from '../random.js';

/** Combinaisons de signes possibles sur une lettre, dans l'ordre des segments de words.json. */
export const MARK_OPTIONS = [
  ['fatha'],
  ['damma'],
  ['kasra'],
  ['sukun'],
  ['shadda', 'fatha'],
  ['shadda', 'damma'],
  ['shadda', 'kasra'],
  // v11 : shadda et tanwīn (šarrun, ḥaqqun).
  ['shadda', 'dammatan'],
  ['fathatan'],
  ['dammatan'],
  ['kasratan'],
];

/** Noms français des signes. */
export const MARK_LABELS = {
  fatha: 'fatḥa',
  damma: 'ḍamma',
  kasra: 'kasra',
  sukun: 'sukūn',
  shadda: 'shadda',
  fathatan: 'fatḥatān',
  dammatan: 'ḍammatān',
  kasratan: 'kasratān',
};

/** @param {string[]} marks */
export function marksKey(marks) {
  return marks.join('+');
}

/** @param {string} key */
export function keyMarks(key) {
  return key === '' ? [] : key.split('+');
}

/** Libellé français d'une combinaison (« shadda et kasra »). @param {string} key */
export function marksLabel(key) {
  const marks = keyMarks(key);
  return marks.length === 0 ? 'aucun signe' : marks.map((m) => MARK_LABELS[m]).join(' et ');
}

/**
 * Lettre portant des signes, en texte arabe normalisé.
 * @param {string} base
 * @param {string[]} marks
 */
export function renderCluster(base, marks) {
  return (base + marks.map((m) => MARKS[m]).join('')).normalize('NFC');
}

/**
 * @typedef {{ letterId: string, marks: string[], text: string, sound: string }} Segment
 * @typedef {{ id: string, text: string, transliteration: string, translation: string, segments: Segment[] }} Word
 */

/** Lettre de base d'un segment (sans ses signes). @param {Segment} segment */
export function segmentBase(segment) {
  return splitClusters(segment.text)[0].base;
}

/**
 * Un segment sans signe (lettre de prolongation, alif après un fatḥatān) ne se vocalise pas :
 * il est affiché tel quel.
 * @param {Segment} segment
 */
export function isFixedSegment(segment) {
  return segment.marks.length === 0;
}

/**
 * Combinaisons plausibles pour une lettre, de la même famille que la bonne
 * (voyelles et sukūn ; shadda ; tanwīn).
 * @param {string[]} marks
 * @returns {string[]} clés, la bonne comprise
 */
export function sameFamilyKeys(marks) {
  const key = marksKey(marks);
  if (marks.includes('shadda')) {
    const vowel = marks.find((m) => m !== 'shadda');
    return [...new Set([key, 'shadda+fatha', 'shadda+damma', 'shadda+kasra', vowel])];
  }
  if (['fathatan', 'dammatan', 'kasratan'].includes(key)) {
    return [...new Set([key, 'fathatan', 'dammatan', 'kasratan', key.replace('tan', '')])];
  }
  return [...new Set([key, 'fatha', 'damma', 'kasra', 'sukun'])];
}

/**
 * Erreurs typiques sur une lettre (jamais la bonne combinaison).
 * @param {string[]} marks
 * @returns {string[]} clés
 */
export function typicalErrors(marks) {
  const key = marksKey(marks);
  if (marks.length === 0) return [];
  if (marks.includes('shadda')) {
    const vowel = marks.find((m) => m !== 'shadda');
    // Shadda oubliée d'abord, puis voyelle changée sous la shadda.
    return [vowel, ...['shadda+fatha', 'shadda+damma', 'shadda+kasra'].filter((k) => k !== key)];
  }
  if (key.endsWith('tan')) {
    // Tanwīn oublié d'abord (la voyelle brève reste), puis un autre tanwīn.
    return [
      key.replace('tan', ''),
      ...['fathatan', 'dammatan', 'kasratan'].filter((k) => k !== key),
    ];
  }
  if (key === 'sukun') return ['fatha', 'kasra', 'damma'];
  return [...['fatha', 'damma', 'kasra'].filter((k) => k !== key), 'sukun'];
}

/**
 * Dictée des voyelles : pour chaque lettre, 4 propositions de signes (la bonne comprise).
 * @param {Word} word
 * @param {() => number} [random]
 */
export function buildVocalizationDictation(word, random = Math.random) {
  return {
    collection: 'words',
    itemId: word.id,
    transliteration: word.transliteration,
    translation: word.translation,
    slots: word.segments.map((segment, index) => {
      const base = segmentBase(segment);
      if (isFixedSegment(segment)) {
        return { index, base, fixed: true, correctKey: '', options: [] };
      }
      const correctKey = marksKey(segment.marks);
      const keys = [
        correctKey,
        ...shuffle(
          sameFamilyKeys(segment.marks).filter((k) => k !== correctKey),
          random,
        ).slice(0, 3),
      ];
      return {
        index,
        base,
        fixed: false,
        correctKey,
        options: shuffle(keys, random).map((key) => ({
          key,
          text: renderCluster(base, keyMarks(key)),
          label: marksLabel(key),
        })),
      };
    }),
  };
}

/**
 * Corrige une dictée.
 * @param {ReturnType<typeof buildVocalizationDictation>} dictation
 * @param {Record<number, string>} answers - clé choisie pour chaque lettre (par position)
 * @returns {{ correct: boolean, wrong: number[] }} positions des lettres mal vocalisées
 */
export function checkVocalization(dictation, answers) {
  const wrong = dictation.slots
    .filter((slot) => !slot.fixed && answers[slot.index] !== slot.correctKey)
    .map((slot) => slot.index);
  return { correct: wrong.length === 0, wrong };
}

/**
 * Texte obtenu avec les réponses données (les lettres sans réponse restent sans signe).
 * @param {ReturnType<typeof buildVocalizationDictation>} dictation
 * @param {Record<number, string>} answers
 */
export function assembleVocalization(dictation, answers) {
  return dictation.slots
    .map((slot) => renderCluster(slot.base, slot.fixed ? [] : keyMarks(answers[slot.index] ?? '')))
    .join('')
    .normalize('NFC');
}

/**
 * Question « erreurs fréquentes ».
 * @param {Word} word
 * @param {() => number} [random]
 */
export function buildCorrectionQuestion(word, random = Math.random) {
  const candidates = word.segments
    .map((segment, index) => ({ segment, index }))
    .filter(({ segment }) => !isFixedSegment(segment));
  if (candidates.length === 0) throw new Error(`Aucune lettre à vocaliser dans ${word.id}`);
  const [{ segment, index: wrongIndex }] = shuffle(candidates, random);
  const correctKey = marksKey(segment.marks);
  const errors = typicalErrors(segment.marks);
  // L'erreur la plus typique sort plus souvent : une chance sur deux.
  const wrongKey = random() < 0.5 ? errors[0] : shuffle(errors, random)[0];

  const clusters = word.segments.map((s, i) =>
    i === wrongIndex ? renderCluster(segmentBase(s), keyMarks(wrongKey)) : s.text.normalize('NFC'),
  );
  const base = segmentBase(segment);
  const fixKeys = [
    correctKey,
    wrongKey,
    ...shuffle(
      sameFamilyKeys(segment.marks).filter((k) => k !== correctKey && k !== wrongKey),
      random,
    ),
  ].slice(0, 4);

  return {
    collection: 'words',
    itemId: word.id,
    wrongText: clusters.join('').normalize('NFC'),
    transliteration: word.transliteration,
    translation: word.translation,
    wrongIndex,
    wrongKey,
    locate: {
      instruction: `Ce mot se lit « ${word.transliteration} », mais une lettre est mal vocalisée. Laquelle ?`,
      choices: candidates.map(({ index }) => ({
        id: String(index),
        label: clusters[index],
        arabic: true,
      })),
      correctId: String(wrongIndex),
    },
    fix: {
      instruction: 'Quelle vocalisation est juste pour cette lettre ?',
      choices: shuffle(fixKeys, random).map((key) => ({
        id: key,
        label: renderCluster(base, keyMarks(key)),
        detail: marksLabel(key),
        arabic: true,
      })),
      correctId: correctKey,
    },
    explanation: `On écrit ${word.text} (${word.transliteration}) : la lettre ${base} porte ${marksLabel(correctKey)}, et non ${marksLabel(wrongKey)}.`,
  };
}

/**
 * Résultat d'une question « erreurs fréquentes ».
 * @param {ReturnType<typeof buildCorrectionQuestion>} question
 * @param {string} locateAnswer
 * @param {string} fixAnswer
 */
export function isCorrectionCorrect(question, locateAnswer, fixAnswer) {
  return locateAnswer === question.locate.correctId && fixAnswer === question.fix.correctId;
}
