// Import de versets depuis Tanzil (v7). Les « fichiers » ci-dessous sont factices : aucun
// texte coranique n'est saisi dans les tests, seulement des phrases inventées.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import versesData from '../data/verses.json';
import {
  TANZIL_TITLES,
  TANZIL_VERSE_COUNT,
  checkTanzilFile,
  hasAddedBasmala,
  importVerses,
  isImported,
} from './verseImport.js';
import { parseTanzilText } from './quranText.js';

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

/** Fichier Tanzil factice complet (6236 lignes), avec un texte inventé par verset. */
function fakeTanzil(kind, override = {}) {
  const lines = [];
  for (let s = 1; lines.length < TANZIL_VERSE_COUNT; s += 1) {
    for (let a = 1; a <= 60 && lines.length < TANZIL_VERSE_COUNT; a += 1) {
      lines.push(`${s}|${a}|${override[`${s}:${a}`] ?? `نَصٌّ ${kind} ${s}-${a}`}`);
    }
  }
  const raw = [
    ...lines,
    '',
    '#  PLEASE DO NOT REMOVE',
    `#  ${TANZIL_TITLES[kind]}`,
    '#  License: CC BY 3.0',
    '',
  ].join('\n');
  return parseTanzilText(raw);
}

const META = { retrievedAt: '2026-11-13', sha256, fileSha256: { simple: 'aaa', uthmani: 'bbb' } };
const sample = {
  version: 1,
  source: null,
  sourceUthmani: null,
  verses: [
    {
      ref: '2:3',
      text: null,
      textUthmani: null,
      quran: { references: ['2:3'], verbatim: true, sha256: null, sha256Uthmani: null },
      extra: 'gardé',
    },
  ],
};

describe('contrôle des fichiers Tanzil', () => {
  it('accepte les deux fichiers attendus', () => {
    expect(checkTanzilFile(fakeTanzil('simple'), 'simple')).toBeNull();
    expect(checkTanzilFile(fakeTanzil('uthmani'), 'uthmani')).toBeNull();
  });

  it('refuse un fichier inversé ou incomplet', () => {
    expect(checkTanzilFile(fakeTanzil('uthmani'), 'simple')).toMatch(/titre inattendu/);
    const partial = fakeTanzil('simple');
    partial.verses.delete('1:1');
    expect(checkTanzilFile(partial, 'simple')).toMatch(/6235 versets/);
  });

  it('écarte les premiers versets de sourate (basmala ajoutée), sauf 1:1 et 9:1', () => {
    expect(hasAddedBasmala('94:1')).toBe(true);
    expect(hasAddedBasmala('1:1')).toBe(false);
    expect(hasAddedBasmala('9:1')).toBe(false);
    expect(hasAddedBasmala('2:3')).toBe(false);
  });
});

describe('import', () => {
  it('copie le texte tel quel, avec ses empreintes, la source et la date', () => {
    const files = {
      simple: fakeTanzil('simple', { '2:3': 'جُمْلَةٌ مُخْتَرَعَةٌ' }),
      uthmani: fakeTanzil('uthmani', { '2:3': 'جُمْلَةٌ مُخْتَرَعَةٌ ۚ' }),
    };
    const { data, imported, errors } = importVerses(sample, files, META);
    expect(errors).toEqual([]);
    expect(imported).toEqual(['2:3']);
    const [verse] = data.verses;
    expect(verse).toMatchObject({
      text: 'جُمْلَةٌ مُخْتَرَعَةٌ',
      textUthmani: 'جُمْلَةٌ مُخْتَرَعَةٌ ۚ',
      extra: 'gardé',
    });
    expect(verse.quran.sha256).toBe(sha256(verse.text));
    expect(verse.quran.sha256Uthmani).toBe(sha256(verse.textUthmani));
    expect(data.source).toMatchObject({
      name: 'Tanzil Project',
      text: 'Simple',
      retrievedAt: '2026-11-13',
      fileSha256: 'aaa',
    });
    expect(data.sourceUthmani).toMatchObject({ text: 'Uthmani', fileSha256: 'bbb' });
    expect(data.source.notice[0]).toContain('PLEASE DO NOT REMOVE');
    expect(isImported(verse)).toBe(true);
    expect(sample.verses[0].text).toBeNull(); // l'original n'est pas modifié
  });

  it('en cas d’erreur, rien n’est importé', () => {
    const bad = { ...sample, verses: [...sample.verses, { ...sample.verses[0], ref: '94:1' }] };
    const result = importVerses(
      bad,
      { simple: fakeTanzil('simple'), uthmani: fakeTanzil('uthmani') },
      META,
    );
    expect(result.errors).toEqual([
      '94:1 : premier verset de sourate (Tanzil y ajoute la basmala)',
    ]);
    expect(result.data).toBe(bad);
    expect(result.imported).toEqual([]);
  });

  it('signale un verset introuvable et un mauvais fichier', () => {
    const missing = { ...sample, verses: [{ ...sample.verses[0], ref: '200:5' }] };
    const r = importVerses(
      missing,
      { simple: fakeTanzil('uthmani'), uthmani: fakeTanzil('uthmani') },
      META,
    );
    expect(r.errors).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/titre inattendu/),
        '200:5 : verset introuvable',
      ]),
    );
  });
});

describe('verses.json', () => {
  it('liste des références sans premier verset de sourate, sans doublon', () => {
    const refs = versesData.verses.map((v) => v.ref);
    expect(new Set(refs).size).toBe(refs.length);
    refs.forEach((ref) => expect(hasAddedBasmala(ref), ref).toBe(false));
  });

  it.each(versesData.verses.map((v) => [v.ref, v]))(
    '%s : pas de texte saisi à la main',
    (_ref, v) => {
      expect(v.validation.status).toBe('à valider');
      if (!isImported(v)) {
        expect(v.text).toBeNull();
        expect(v.textUthmani).toBeNull();
        return;
      }
      // Importé : le texte n'a pas été retouché depuis l'import.
      expect(sha256(v.text)).toBe(v.quran.sha256);
      expect(sha256(v.textUthmani)).toBe(v.quran.sha256Uthmani);
      expect(versesData.source?.retrievedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    },
  );
});
