// Outils d'analyse du texte arabe vocalisé, communs aux règles de grammaire.

/** Signes de vocalisation (harakāt), sukūn, shadda et alif suscrit. */
export const MARKS = {
  fathatan: 'ً',
  dammatan: 'ٌ',
  kasratan: 'ٍ',
  fatha: 'َ',
  damma: 'ُ',
  kasra: 'ِ',
  shadda: 'ّ',
  sukun: 'ْ',
  daggerAlif: 'ٰ',
};

/** Tanwīn → voyelle brève correspondante. */
export const TANWIN_TO_SHORT = {
  [MARKS.fathatan]: MARKS.fatha,
  [MARKS.dammatan]: MARKS.damma,
  [MARKS.kasratan]: MARKS.kasra,
};

/** Voyelle brève → tanwīn correspondant. */
export const SHORT_TO_TANWIN = Object.fromEntries(
  Object.entries(TANWIN_TO_SHORT).map(([tanwin, short]) => [short, tanwin]),
);

const MARK_SET = new Set(Object.values(MARKS));
const TATWEEL = 'ـ';

/**
 * Découpe un texte en groupes « lettre + signes ».
 * @param {string} text
 * @returns {{ base: string, marks: string[] }[]}
 */
export function splitClusters(text) {
  const clusters = [];
  for (const char of text.normalize('NFC')) {
    if ((MARK_SET.has(char) || char === TATWEEL) && clusters.length > 0) {
      clusters.at(-1).marks.push(char);
    } else {
      clusters.push({ base: char, marks: [] });
    }
  }
  return clusters;
}

/**
 * Recompose un texte à partir de ses groupes (normalisé NFC).
 * @param {{ base: string, marks: string[] }[]} clusters
 */
export function joinClusters(clusters) {
  return clusters
    .map((c) => c.base + c.marks.join(''))
    .join('')
    .normalize('NFC');
}

/** @param {{ marks: string[] }} cluster */
export function tanwinOf(cluster) {
  return cluster.marks.find((m) => m in TANWIN_TO_SHORT) ?? null;
}

/** @param {{ marks: string[] }} cluster */
export function shortVowelOf(cluster) {
  return (
    cluster.marks.find((m) => m === MARKS.fatha || m === MARKS.damma || m === MARKS.kasra) ?? null
  );
}
