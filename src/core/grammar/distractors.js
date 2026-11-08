// Propositions erronées des exercices de grammaire, construites à partir
// d'erreurs typiques des débutants (et non au hasard).

import { MARKS, joinClusters, splitClusters } from './arabic.js';
import { addArticle, isSunLetter, removeTanwin } from './article.js';
import { pauseReading } from './pause.js';
import { toIndefinite } from './tanwin.js';

const ARTICLE = 'ال';

/** Supprime les doublons et la bonne réponse, puis garde les `count` premières. */
function finalize(candidates, correct, count) {
  const unique = [...new Set(candidates.map((c) => c.normalize('NFC')))];
  return unique.filter((c) => c !== correct.normalize('NFC')).slice(0, count);
}

/**
 * Erreurs typiques en ajoutant l'article.
 * @param {{ text: string, transliteration: string }} indefinite
 * @returns {string[]} 3 formes arabes erronées
 */
export function articleDistractors(indefinite) {
  const correct = addArticle(indefinite).text;
  const { text: bare } = removeTanwin(indefinite.text);
  const sun = isSunLetter(bare[0]);
  const withShadda = (() => {
    const clusters = splitClusters(bare);
    clusters[0].marks.push(MARKS.shadda);
    return joinClusters(clusters);
  })();
  return finalize(
    [
      // Assimilation inversée : shadda devant une lunaire, sukūn devant une solaire.
      sun ? ARTICLE + MARKS.sukun + bare : ARTICLE + withShadda,
      // Tanwīn conservé avec l'article.
      sun
        ? ARTICLE +
          (() => {
            const clusters = splitClusters(indefinite.text);
            clusters[0].marks.push(MARKS.shadda);
            return joinClusters(clusters);
          })()
        : ARTICLE + MARKS.sukun + indefinite.text,
      // Ni sukūn ni shadda.
      ARTICLE + bare,
      // Sukūn et shadda à la fois.
      ARTICLE + MARKS.sukun + withShadda,
    ],
    correct,
    3,
  );
}

/**
 * Erreurs typiques en passant à l'indéfini.
 * @param {{ text: string, transliteration: string }} definite
 * @returns {string[]} 3 formes arabes erronées
 */
export function tanwinDistractors(definite) {
  const correct = toIndefinite(definite);
  const clusters = splitClusters(definite.text).slice(2);
  const sun = !splitClusters(definite.text)[1].marks.includes(MARKS.sukun);
  if (sun) clusters[0].marks = clusters[0].marks.filter((m) => m !== MARKS.shadda);
  const withoutArticle = joinClusters(clusters);
  const withSukun = (() => {
    const c = splitClusters(withoutArticle);
    c.at(-1).marks = [MARKS.sukun];
    return joinClusters(c);
  })();
  // Article conservé, mais tanwīn ajouté quand même (erreur fréquente).
  const keptArticle = (() => {
    const c = splitClusters(correct.text);
    if (sun) c[0].marks.push(MARKS.shadda);
    return ARTICLE + (sun ? '' : MARKS.sukun) + joinClusters(c);
  })();
  return finalize(
    [
      withoutArticle, // article retiré mais tanwīn oublié
      keptArticle,
      withSukun, // forme de pause écrite à la place du tanwīn
    ].map((t) => t.normalize('NFC')),
    correct.text,
    3,
  );
}

/**
 * Lectures erronées plausibles d'un mot, en liaison ou en pause.
 * @param {{ text: string, transliteration: string }} word - translittération en liaison
 * @param {'liaison' | 'pause'} mode - ce que l'on demande
 * @returns {string[]} 3 lectures erronées
 */
export function readingDistractors(word, mode) {
  const liaison = word.transliteration;
  const pause = pauseReading(word);
  const correct = mode === 'pause' ? pause : liaison;
  const stripN = liaison.replace(/n$/, '');
  const stripVowel = stripN.replace(/[aiuāīū]$/, '');
  const candidates = [
    mode === 'pause' ? liaison : pause,
    stripN,
    stripVowel,
    liaison.replace(/t([aiu]n?)$/, '$1'), // tā' marbūṭa oubliée
    stripVowel.replace(/t$/, 'h') + 'a',
    `${stripVowel}ā`,
    `${stripVowel}a`,
    `${stripVowel}i`,
  ].filter((c) => c && c !== correct);
  return finalize(candidates, correct, 3);
}
