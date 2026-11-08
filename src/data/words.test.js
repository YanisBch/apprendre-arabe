// Vérifie la cohérence du fichier de contenu words.json.
import { describe, expect, it } from 'vitest';
import data from './words.json';
import alphabet from './alphabet.json';
import harakatData from './harakat.json';
import { hasConsistentMadd, joinSounds } from '../core/reading.js';

const { words } = data;
const letters = new Map(alphabet.letters.map((l) => [l.id, l]));
const harakaIds = new Set(harakatData.harakat.map((h) => h.id));
const MARK_CHARS = {
  fatha: 'َ',
  damma: 'ُ',
  kasra: 'ِ',
  sukun: 'ْ',
  shadda: 'ّ',
  fathatan: 'ً',
  dammatan: 'ٌ',
  kasratan: 'ٍ',
};
// Lettres et signes non encore enseignés, exclus de ce module (voir decisions-pedagogiques.md).
// hamza et ses supports, tā' marbūṭa, alif maqṣūra, alif suscrit, alif waṣla, lām-alif.
const FORBIDDEN = [
  '\u0621',
  '\u0622',
  '\u0623',
  '\u0624',
  '\u0625',
  '\u0626',
  '\u0629',
  '\u0649',
  '\u0670',
  '\u0671',
  '\uFEFB',
];

describe('words.json', () => {
  it('a un numéro de version', () => {
    expect(data.version).toBe(1);
  });

  it('contient des mots des deux niveaux, aux identifiants uniques', () => {
    expect(words.filter((w) => w.level === 1).length).toBeGreaterThanOrEqual(10);
    expect(words.filter((w) => w.level === 2).length).toBeGreaterThanOrEqual(10);
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length);
    words.forEach((w) => expect(w.id).toMatch(/^[a-z]+$/));
  });

  it.each(words.map((w) => [w.id, w]))('%s : champs et niveau cohérents', (_id, w) => {
    expect(w.transliteration).toBeTruthy();
    expect(w.translation).toBeTruthy();
    expect(w.audio).toBe(`audio/mots/${w.id}.mp3`);
    const count = w.segments.length;
    if (w.level === 1) expect(count).toBeGreaterThanOrEqual(2);
    if (w.level === 1) expect(count).toBeLessThanOrEqual(3);
    if (w.level === 2) expect(count).toBeGreaterThanOrEqual(4);
    if (w.level === 2) expect(count).toBeLessThanOrEqual(5);
  });

  it.each(words.map((w) => [w.id, w]))('%s : les segments reconstituent le mot', (_id, w) => {
    expect(w.text).toBe(w.text.normalize('NFC'));
    expect(w.segments.map((s) => s.text).join('')).toBe(w.text);
    for (const s of w.segments) {
      const letter = letters.get(s.letterId);
      expect(letter).toBeDefined();
      s.marks.forEach((m) => expect(harakaIds.has(m)).toBe(true));
      const expected = (letter.char + s.marks.map((m) => MARK_CHARS[m]).join('')).normalize('NFC');
      expect(s.text).toBe(expected);
      if (s.role) expect(['madd', 'silent']).toContain(s.role);
    }
  });

  it.each(words.map((w) => [w.id, w]))(
    '%s : les sons reconstituent la translittération',
    (_id, w) => {
      expect(joinSounds(w.segments)).toBe(w.transliteration);
      expect(hasConsistentMadd(w.segments)).toBe(true);
    },
  );

  it.each(words.map((w) => [w.id, w]))('%s : chaque lettre prononcée porte un signe', (_id, w) => {
    w.segments.forEach((s) => {
      if (!s.role) expect(s.marks.length).toBeGreaterThan(0);
      else expect(s.marks).toEqual([]);
    });
  });

  it('n’utilise aucune lettre ni aucun signe non encore enseigné', () => {
    words.forEach((w) => FORBIDDEN.forEach((c) => expect(w.text.includes(c)).toBe(false)));
  });
});
