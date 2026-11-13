// Mode mémorisation (v8) : les mots d'un verset sont masqués progressivement, un de plus à
// chaque tour, pour tester la mémorisation. Ordre par défaut : de la fin vers le début
// (décision 72, à valider). Fonctions pures.

/** Ordres possibles. */
export const MASK_ORDERS = {
  end: 'de la fin vers le début',
  start: 'du début vers la fin',
};

/**
 * Nombre de tours : du tour 0 (aucun mot masqué) au tour où tout est masqué.
 * @param {number} wordCount
 */
export function roundCount(wordCount) {
  return wordCount + 1;
}

/**
 * Mots masqués à un tour donné.
 * @param {number} wordCount
 * @param {number} round - 0 : aucun mot masqué
 * @param {keyof typeof MASK_ORDERS} [order]
 * @returns {Set<number>}
 */
export function maskedIndices(wordCount, round, order = 'end') {
  const n = Math.min(Math.max(0, Math.floor(round)), wordCount);
  const indices = Array.from({ length: n }, (_, i) => (order === 'end' ? wordCount - 1 - i : i));
  return new Set(indices);
}

/**
 * Le dernier tour masque tout le verset : c'est là qu'on demande « récité sans aide ? ».
 * @param {number} wordCount
 * @param {number} round
 */
export function isFinalRound(wordCount, round) {
  return round >= wordCount;
}
