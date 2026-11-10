// I'rāb (v5) : fonction grammaticale et désinence d'un mot, dans la lecture mot par mot
// d'un verset (`words[].irab` dans fatiha.json).
//
//   "irab": {
//     "fonction": "Sujet de la phrase nominale (mubtadaʾ)…",   texte libre, en français
//     "desinence": "damma",                                    une valeur de DESINENCES
//     "statut": "a_valider",                                   « a_valider » ou « valide »
//     "note": "…"                                              facultatif
//   }
//
// Toute analyse est « a_valider » tant qu'un enseignant ne l'a pas relue : l'écran l'indique
// et `npm run check:content` la signale. Logique pure.

/** Désinences possibles, avec leur libellé affiché. */
export const DESINENCES = Object.freeze({
  damma: 'ḍamma',
  fatha: 'fatḥa',
  kasra: 'kasra',
  sukun: 'sukūn',
  tanwin_damm: 'tanwīn ḍamm (-un)',
  tanwin_fath: 'tanwīn fatḥ (-an)',
  tanwin_kasr: 'tanwīn kasr (-in)',
  mabni: 'mabnī (indéclinable)',
});

/** Statuts d'une analyse. */
export const IRAB_STATUS = Object.freeze({ PENDING: 'a_valider', VALIDATED: 'valide' });

/**
 * @typedef {{ fonction: string, desinence: keyof typeof DESINENCES,
 *   statut: 'a_valider' | 'valide', note?: string }} Irab
 */

/**
 * Indique si une analyse a la forme attendue.
 * @param {unknown} irab
 */
export function isValidIrab(irab) {
  if (typeof irab !== 'object' || irab === null || Array.isArray(irab)) return false;
  const { fonction, desinence, statut, note, ...rest } = /** @type {any} */ (irab);
  return (
    Object.keys(rest).length === 0 &&
    typeof fonction === 'string' &&
    fonction.trim() !== '' &&
    Object.hasOwn(DESINENCES, desinence) &&
    Object.values(IRAB_STATUS).includes(statut) &&
    (note === undefined || (typeof note === 'string' && note.trim() !== ''))
  );
}

/**
 * Ce qu'il faut afficher sous un mot, ou `null` s'il n'a pas d'analyse.
 * @param {{ irab?: Irab }} word
 */
export function describeIrab(word) {
  const { irab } = word;
  if (!irab) return null;
  return {
    fonction: irab.fonction,
    desinence: DESINENCES[irab.desinence],
    pending: irab.statut !== IRAB_STATUS.VALIDATED,
    note: irab.note ?? null,
  };
}

/**
 * Analyses encore à valider, sous la forme « verset#mot » (ex. « 1-2#1 »).
 * @param {Array<{ id: string, words: Array<{ irab?: Irab }> }>} verses
 * @returns {string[]}
 */
export function pendingIrab(verses) {
  return verses.flatMap((verse) =>
    verse.words
      .map((word, i) => [word, `${verse.id}#${i + 1}`])
      .filter(([word]) => word.irab && word.irab.statut !== IRAB_STATUS.VALIDATED)
      .map(([, id]) => id),
  );
}
