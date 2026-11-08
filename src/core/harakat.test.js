import { describe, expect, it } from 'vitest';
import { applyHaraka, buildHarakaQuestion, canCarryHaraka } from './harakat.js';
import alphabet from '../data/alphabet.json';
import data from '../data/harakat.json';
import { seededRandom } from '../test-utils/seededRandom.js';

const { letters } = alphabet;
const { harakat } = data;
const letter = (id) => letters.find((l) => l.id === id);
const haraka = (id) => harakat.find((h) => h.id === id);

describe('applyHaraka', () => {
  it('applique une voyelle brève', () => {
    expect(applyHaraka(haraka('damma'), letter('kaf'))).toEqual({
      text: 'كُ',
      transliteration: 'ku',
    });
  });

  it('double la consonne avec la shadda', () => {
    expect(applyHaraka(haraka('shadda'), letter('ra'))).toEqual({
      text: 'رَّ'.normalize('NFC'),
      transliteration: 'rra',
    });
  });

  it('ajoute la lettre de prolongation pour une voyelle longue', () => {
    expect(applyHaraka(haraka('long_i'), letter('dal'))).toEqual({
      text: 'دِي',
      transliteration: 'dī',
    });
  });

  it('conserve les translittérations spéciales (ʿayn)', () => {
    expect(applyHaraka(haraka('fatha'), letter('ayn')).transliteration).toBe('ʿa');
  });

  it('produit un texte normalisé, quel que soit l’ordre des signes dans le modèle', () => {
    const reversed = {
      ...haraka('shadda'),
      pattern: { text: '{L}َّ', transliteration: '{t}{t}a' },
    };
    expect(applyHaraka(reversed, letter('ba')).text).toBe(
      applyHaraka(haraka('shadda'), letter('ba')).text,
    );
  });
});

describe('canCarryHaraka', () => {
  it('exclut l’alif', () => {
    expect(canCarryHaraka(letter('alif'))).toBe(false);
    expect(canCarryHaraka(letter('ba'))).toBe(true);
  });
});

describe('buildHarakaQuestion', () => {
  it('construit une question cohérente', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const target = harakat[seed % harakat.length];
      const q = buildHarakaQuestion(target, harakat, letters, seededRandom(seed));
      expect(q.letter.id).not.toBe('alif');
      expect(q.text).toBe(applyHaraka(target, q.letter).text);
      expect(q.choices).toHaveLength(4);
      expect(q.choices).toContain(target);
      expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
    }
  });

  it('propose des signes facilement confondus', () => {
    const q = buildHarakaQuestion(haraka('fatha'), harakat, letters, seededRandom(4));
    expect(q.choices.filter((c) => haraka('fatha').similarTo.includes(c.id))).toHaveLength(2);
  });

  it('n’utilise que les lettres fournies', () => {
    const pool = [letter('mim'), letter('nun')];
    for (let seed = 0; seed < 10; seed += 1) {
      expect(['mim', 'nun']).toContain(
        buildHarakaQuestion(haraka('kasra'), harakat, pool, seededRandom(seed)).letter.id,
      );
    }
  });

  it('refuse un ensemble de lettres sans support possible', () => {
    expect(() => buildHarakaQuestion(haraka('kasra'), harakat, [letter('alif')])).toThrow();
  });
});
