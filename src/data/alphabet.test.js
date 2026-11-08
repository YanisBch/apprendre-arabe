// Vérifie la cohérence du fichier de contenu alphabet.json.
// Ces tests protègent le contenu pédagogique contre les erreurs de saisie
// lors des futures modifications (par un enseignant ou un contributeur).
import { describe, expect, it } from 'vitest';
import alphabet from './alphabet.json';

const TATWEEL = 'ـ';
const ARABIC_LETTER = /^[ء-ي]$/;
const { letters } = alphabet;

describe('alphabet.json', () => {
  it('a un numéro de version', () => {
    expect(alphabet.version).toBe(1);
  });

  it('contient exactement 28 lettres', () => {
    expect(letters).toHaveLength(28);
  });

  it('numérote les lettres de 1 à 28, dans l’ordre', () => {
    expect(letters.map((l) => l.order)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
  });

  it('utilise des identifiants uniques en minuscules ASCII', () => {
    const ids = letters.map((l) => l.id);
    expect(new Set(ids).size).toBe(28);
    ids.forEach((id) => expect(id).toMatch(/^[a-z]+$/));
  });

  it('utilise des caractères et des translittérations uniques', () => {
    expect(new Set(letters.map((l) => l.char)).size).toBe(28);
    expect(new Set(letters.map((l) => l.transliteration)).size).toBe(28);
  });

  it.each(letters.map((l) => [l.id, l]))('%s : tous les champs sont renseignés', (_id, letter) => {
    expect(letter.char).toMatch(ARABIC_LETTER);
    expect(letter.name.ar).toMatch(/^[؀-ۿ]+$/);
    expect(letter.name.fr).toBeTruthy();
    expect(letter.transliteration).toBeTruthy();
    expect(letter.pronunciation.length).toBeGreaterThan(10);
    expect(typeof letter.connectsToNext).toBe('boolean');
    expect(Array.isArray(letter.similarTo)).toBe(true);
    expect(letter.audio).toBe(
      `audio/alphabet/${String(letter.order).padStart(2, '0')}-${letter.id}.mp3`,
    );
  });

  it.each(letters.map((l) => [l.id, l]))('%s : les 4 formes sont cohérentes', (_id, letter) => {
    const { isolated, initial, medial, final } = letter.forms;
    const c = letter.char;
    expect(isolated).toBe(c);
    expect(final).toBe(TATWEEL + c);
    if (letter.connectsToNext) {
      expect(initial).toBe(c + TATWEEL);
      expect(medial).toBe(TATWEEL + c + TATWEEL);
    } else {
      // Une lettre qui ne se lie pas à la suivante garde la forme isolée
      // en début de mot, et la forme finale en milieu de mot.
      expect(initial).toBe(c);
      expect(medial).toBe(TATWEEL + c);
    }
  });

  it('ne lie à la lettre suivante que les lettres attendues', () => {
    const nonConnecting = letters.filter((l) => !l.connectsToNext).map((l) => l.id);
    expect(nonConnecting).toEqual(['alif', 'dal', 'dhal', 'ra', 'zay', 'waw']);
  });

  it('ne référence que des lettres existantes dans similarTo', () => {
    const ids = new Set(letters.map((l) => l.id));
    letters.forEach((l) => {
      l.similarTo.forEach((other) => {
        expect(ids.has(other)).toBe(true);
        expect(other).not.toBe(l.id);
      });
    });
  });
});
