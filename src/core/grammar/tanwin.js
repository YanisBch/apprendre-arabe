// Tanwīn et indéfini : passage de la forme définie (avec article) à la forme
// indéfinie (avec tanwīn), pour les noms qui prennent le tanwīn.

import { MARKS, SHORT_TO_TANWIN, joinClusters, shortVowelOf, splitClusters } from './arabic.js';
import { hasArticle } from './article.js';

/** Lettres finales après lesquelles le fatḥatān s'écrit sans alif. */
const NO_ALIF_AFTER_FATHATAN = ['ة', 'ء'];

/**
 * Forme indéfinie d'un nom défini : retire l'article (et l'assimilation), puis
 * remplace la voyelle finale par le tanwīn correspondant.
 * @param {{ text: string, transliteration: string }} definite
 * @returns {{ text: string, transliteration: string }}
 */
export function toIndefinite(definite) {
  if (!hasArticle(definite.text)) throw new Error('Le mot ne porte pas l’article');
  const clusters = splitClusters(definite.text).slice(1); // sans l'alif de l'article
  const lam = clusters.shift(); // le lām de l'article (avec ou sans sukūn)
  const sun = !lam.marks.includes(MARKS.sukun);
  if (sun) clusters[0].marks = clusters[0].marks.filter((m) => m !== MARKS.shadda);

  const last = clusters.at(-1);
  const vowel = shortVowelOf(last);
  if (!vowel) throw new Error('Pas de voyelle finale à transformer en tanwīn');
  last.marks = last.marks.map((m) => (m === vowel ? SHORT_TO_TANWIN[m] : m));
  if (vowel === MARKS.fatha && !NO_ALIF_AFTER_FATHATAN.includes(last.base)) {
    clusters.push({ base: 'ا', marks: [] });
  }

  const withoutArticle = definite.transliteration.replace(/^a(l|.)-/, '');
  return { text: joinClusters(clusters), transliteration: `${withoutArticle}n` };
}
