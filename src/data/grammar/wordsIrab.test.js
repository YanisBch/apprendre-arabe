// Iʿrāb des mots des exemples de grammaire (v7) : chaque analyse désigne un mot qui existe,
// sa désinence se lit bien à la fin du mot, et elle reste « à valider ».
import { describe, expect, it } from 'vitest';
import rulesData from './rules.json';
import { MARKS, splitClusters } from '../../core/grammar/arabic.js';
import { IRAB_STATUS, isValidIrab } from '../../core/irab.js';
import { splitQuranWords } from '../../core/quranText.js';

/** Signe qui doit se lire sur la dernière lettre vocalisée du mot. */
const MARK_OF = {
  damma: MARKS.damma,
  fatha: MARKS.fatha,
  kasra: MARKS.kasra,
  sukun: MARKS.sukun,
  tanwin_damm: MARKS.dammatan,
  tanwin_fath: MARKS.fathatan,
  tanwin_kasr: MARKS.kasratan,
};

const annotated = rulesData.rules.flatMap((r) =>
  r.examples
    .filter((e) => e.wordsIrab)
    .flatMap((e) => e.wordsIrab.map((w) => [`${e.quran.references[0]}#${w.index + 1}`, e, w])),
);

describe('iʿrāb des exemples', () => {
  it('au moins un mot annoté par exemple concerné, uniquement sur des versets', () => {
    expect(annotated.length).toBeGreaterThanOrEqual(8);
    expect(annotated.every(([, e]) => e.kind === 'verse')).toBe(true);
  });

  it.each(annotated)('%s : analyse valide, désinence visible, à valider', (_id, example, w) => {
    expect(isValidIrab(w.irab)).toBe(true);
    expect(w.irab.statut).toBe(IRAB_STATUS.PENDING);
    const word = splitQuranWords(example.text)[w.index];
    expect(word).toBeDefined();
    expect(splitQuranWords(example.textUthmani)).toHaveLength(splitQuranWords(example.text).length);
    const lastVocalized = splitClusters(word).findLast((c) => c.marks.length > 0);
    expect(lastVocalized.marks).toContain(MARK_OF[w.irab.desinence]);
  });
});
