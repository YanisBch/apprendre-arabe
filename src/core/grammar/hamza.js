// La hamza : ses 5 formes et la règle de base de son support.
//
//   - En début de mot : toujours sur un alif, au-dessus (أ) sauf avec une kasra (إ).
//   - En milieu de mot : on compare la voyelle de la hamza et celle de la lettre
//     précédente ; la plus « forte » choisit le support : i (ئ) > u (ؤ) > a (أ).
//   - En fin de mot : après un sukūn ou une voyelle longue, la hamza est seule (ء) ;
//     sinon, la voyelle précédente choisit le support.
// Simplification : les cas particuliers (hamza après ā en milieu de mot avec fatḥa,
// orthographe coranique…) ne sont pas traités.

import { MARKS, shortVowelOf, splitClusters } from './arabic.js';

/** Les 5 formes, avec leur description. */
export const HAMZA_FORMS = {
  ء: 'hamza seule (sur la ligne)',
  أ: 'hamza sur alif (au-dessus)',
  إ: 'hamza sous alif',
  ؤ: 'hamza sur wāw',
  ئ: 'hamza sur yā’ (sans points)',
};

const LONG_VOWEL_LETTERS = ['ا', 'و', 'ي'];
const STRENGTH = { [MARKS.kasra]: 3, [MARKS.damma]: 2, [MARKS.fatha]: 1 };
const SEAT = { [MARKS.kasra]: 'ئ', [MARKS.damma]: 'ؤ', [MARKS.fatha]: 'أ' };

/**
 * Trouve la (première) hamza d'un mot.
 * @param {string} text
 * @returns {{ form: string, position: 'initial' | 'medial' | 'final', index: number } | null}
 */
export function findHamza(text) {
  const clusters = splitClusters(text);
  const index = clusters.findIndex((c) => c.base in HAMZA_FORMS);
  if (index === -1) return null;
  const position = index === 0 ? 'initial' : index === clusters.length - 1 ? 'final' : 'medial';
  return { form: clusters[index].base, position, index };
}

/**
 * Indique si une lettre est une voyelle longue (lettre de prolongation sans signe,
 * précédée de la voyelle brève correspondante).
 */
function isLongVowel(cluster) {
  return LONG_VOWEL_LETTERS.includes(cluster.base) && cluster.marks.length === 0;
}

/**
 * Support attendu de la hamza selon la règle de base.
 * @param {string} text - mot contenant une hamza
 * @returns {string | null} forme attendue (ء أ إ ؤ ئ)
 */
export function expectedHamzaForm(text) {
  const found = findHamza(text);
  if (!found) return null;
  const clusters = splitClusters(text);
  const own = shortVowelOf(clusters[found.index]);
  if (found.position === 'initial') return own === MARKS.kasra ? 'إ' : 'أ';

  const previous = clusters[found.index - 1];
  const previousVowel = isLongVowel(previous) ? null : shortVowelOf(previous);
  if (found.position === 'final') {
    return previousVowel ? SEAT[previousVowel] : 'ء';
  }
  const strongest = [own, previousVowel]
    .filter(Boolean)
    .sort((a, b) => STRENGTH[b] - STRENGTH[a])[0];
  return strongest ? SEAT[strongest] : 'ء';
}
