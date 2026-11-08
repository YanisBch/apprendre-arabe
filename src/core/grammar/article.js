// Règle de l'article défini « al- » (ال) et des lettres solaires / lunaires.
//
// Devant une lettre lunaire, le lām de l'article se prononce et porte un sukūn :
//   كِتَابٌ (kitābun) → الْكِتَابُ (al-kitābu).
// Devant une lettre solaire, le lām ne se prononce pas : il s'assimile à la lettre
// suivante, qui est doublée et porte donc une shadda. C'est une règle de lecture :
//   شَمْسٌ (šamsun) → الشَّمْسُ (aš-šamsu).
// Dans tous les cas, l'article et le tanwīn s'excluent : le tanwīn est remplacé par la
// voyelle brève correspondante (et l'alif qui suit un fatḥatān disparaît).

import { MARKS, TANWIN_TO_SHORT, joinClusters, splitClusters, tanwinOf } from './arabic.js';

/** Les 14 lettres solaires (identifiants de alphabet.json). */
export const SUN_LETTER_IDS = [
  'ta',
  'tha',
  'dal',
  'dhal',
  'ra',
  'zay',
  'sin',
  'shin',
  'sad',
  'dad',
  'tta',
  'zza',
  'lam',
  'nun',
];

/** Les mêmes lettres, en caractères arabes. */
export const SUN_LETTERS = 'تثدذرزسشصضطظلن';

/** Préfixe de l'article, tel qu'écrit dans le texte « Simple » (sans signe sur l'alif). */
const ARTICLE = 'ال';

/**
 * Indique si un caractère est une lettre solaire.
 * Toutes les autres lettres, y compris l'alif et la hamza (أ إ), sont lunaires.
 * @param {string} char
 */
export function isSunLetter(char) {
  return SUN_LETTERS.includes(char);
}

/**
 * Retire le tanwīn d'un mot (remplacé par la voyelle brève correspondante).
 * L'alif qui suit un fatḥatān est supprimé.
 * @param {string} text
 * @returns {{ text: string, hadTanwin: boolean }}
 */
export function removeTanwin(text) {
  const clusters = splitClusters(text);
  const index = clusters.findLastIndex((c) => tanwinOf(c));
  if (index === -1) return { text: joinClusters(clusters), hadTanwin: false };
  const cluster = clusters[index];
  const tanwin = tanwinOf(cluster);
  cluster.marks = cluster.marks.map((m) => (m === tanwin ? TANWIN_TO_SHORT[m] : m));
  const next = clusters[index + 1];
  if (tanwin === MARKS.fathatan && next?.base === 'ا' && next.marks.length === 0) {
    clusters.splice(index + 1, 1);
  }
  return { text: joinClusters(clusters), hadTanwin: true };
}

/**
 * Ajoute l'article à un nom (forme écrite et translittération).
 * @param {{ text: string, transliteration: string }} noun - forme indéfinie
 * @returns {{ text: string, transliteration: string, sun: boolean }}
 */
export function addArticle(noun) {
  const { text, hadTanwin } = removeTanwin(noun.text);
  const transliteration = hadTanwin ? noun.transliteration.replace(/n$/, '') : noun.transliteration;
  const first = text[0];
  if (isSunLetter(first)) {
    const clusters = splitClusters(text);
    clusters[0].marks.push(MARKS.shadda);
    return {
      text: (ARTICLE + joinClusters(clusters)).normalize('NFC'),
      transliteration: `a${transliteration[0]}-${transliteration}`,
      sun: true,
    };
  }
  return {
    text: (ARTICLE + MARKS.sukun + text).normalize('NFC'),
    transliteration: `al-${transliteration}`,
    sun: false,
  };
}

/**
 * Indique si un mot commence par l'article.
 * @param {string} text
 */
export function hasArticle(text) {
  return text.normalize('NFC').startsWith(ARTICLE);
}

/**
 * Lettre qui suit l'article (celle qui détermine solaire / lunaire).
 * @param {string} definiteText
 */
export function letterAfterArticle(definiteText) {
  const clusters = splitClusters(definiteText);
  return clusters[2]?.base ?? null;
}
