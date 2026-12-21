// Vérifie la cohérence du fichier de contenu words.json.
import { describe, expect, it } from 'vitest';
import data from './words.json';
import alphabet from './alphabet.json';
import harakatData from './harakat.json';
import fatiha from './fatiha.json';
import rulesData from './grammar/rules.json';
import versesData from './verses.json';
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

// Nombre de lettres (segments) de chaque niveau : [minimum, maximum].
// v11 : le niveau 2 ne contient que des mots de 4 lettres, le niveau 3 ceux de 5 lettres et plus.
const LEVEL_LETTERS = { 1: [2, 3], 2: [4, 4], 3: [5, Infinity] };

// Versets dont le texte Tanzil est présent dans le projet : al-Fātiḥa, exemples de grammaire
// tirés de versets, versets importés (verses.json, une fois importés). Les autres références
// ne peuvent pas être vérifiées ici et restent « à valider ».
const LOCAL_VERSES = new Map([
  ...fatiha.verses.map((v) => [`${v.surah}:${v.ayah}`, v.text]),
  ...rulesData.rules
    .flatMap((r) => r.examples)
    .filter((e) => e.kind === 'verse')
    .map((e) => [e.quran.references[0], e.text]),
  ...versesData.verses.filter((v) => v.text).map((v) => [v.ref, v.text]),
]);

/** Squelette d'un texte : les lettres seules, sans harakāt, tatwīl ni petits signes coraniques. */
const skeleton = (text) => text.normalize('NFC').replace(/[\p{Mn}\u0640]/gu, '');

describe('words.json', () => {
  it('a un numéro de version', () => {
    expect(data.version).toBe(1);
  });

  it('contient des mots des deux niveaux, aux identifiants uniques', () => {
    expect(words.filter((w) => w.level === 1).length).toBeGreaterThanOrEqual(10);
    expect(words.filter((w) => w.level === 2).length).toBeGreaterThanOrEqual(10);
    expect(words.filter((w) => w.level === 3).length).toBeGreaterThanOrEqual(5);
    words.forEach((w) => expect(Object.keys(LEVEL_LETTERS)).toContain(String(w.level)));
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length);
    words.forEach((w) => expect(w.id).toMatch(/^[a-z]+$/));
  });

  it.each(words.map((w) => [w.id, w]))('%s : champs et niveau cohérents', (_id, w) => {
    expect(w.transliteration).toBeTruthy();
    expect(w.translation).toBeTruthy();
    expect(w.audio).toBe(`audio/mots/${w.id}.mp3`);
    const count = w.segments.length;
    const [min, max] = LEVEL_LETTERS[w.level];
    expect(count).toBeGreaterThanOrEqual(min);
    expect(count).toBeLessThanOrEqual(max);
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

  it('les mots sont rangés par niveau, du plus simple au plus difficile', () => {
    const levels = words.map((w) => w.level);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  });
});

describe('words.json : références coraniques vérifiables dans le projet', () => {
  const checkable = words.flatMap((w) =>
    (w.quran?.references ?? []).filter((ref) => LOCAL_VERSES.has(ref)).map((ref) => [w.id, ref, w]),
  );

  it('au moins les mots d’al-Fātiḥa sont vérifiés', () => {
    expect(checkable.length).toBeGreaterThanOrEqual(15);
  });

  // Forme de dictionnaire (verbatim: false) : on compare le squelette consonantique
  // du mot à celui d'un mot du verset (article et préfixes éventuels compris).
  it.each(checkable)('%s : figure dans le verset %s', (_id, ref, w) => {
    const tokens = skeleton(LOCAL_VERSES.get(ref)).split(/\s+/);
    expect(tokens.some((t) => t.includes(skeleton(w.text)))).toBe(true);
  });
});
