// Vérifie la cohérence du fichier de contenu harakat.json.
import { describe, expect, it } from 'vitest';
import data from './harakat.json';
import alphabet from './alphabet.json';
import { applyHaraka } from '../core/harakat.js';

const { harakat } = data;
const letters = new Map(alphabet.letters.map((l) => [l.id, l]));
const CATEGORIES = ['short', 'sukun', 'shadda', 'tanwin', 'long'];
// Les signes seuls sont affichés sur un cercle pointillé (◌), bien géré par la police Amiri.
const DOTTED_CIRCLE = '\u25CC';
const isNfc = (s) => s === s.normalize('NFC');

describe('harakat.json', () => {
  it('a un numéro de version', () => {
    expect(data.version).toBe(1);
  });

  it('contient les 11 signes prévus, dans l’ordre', () => {
    expect(harakat.map((h) => h.id)).toEqual([
      'fatha',
      'damma',
      'kasra',
      'sukun',
      'shadda',
      'fathatan',
      'dammatan',
      'kasratan',
      'long_a',
      'long_u',
      'long_i',
    ]);
    expect(harakat.map((h) => h.order)).toEqual(Array.from({ length: 11 }, (_, i) => i + 1));
  });

  it.each(harakat.map((h) => [h.id, h]))('%s : tous les champs sont renseignés', (_id, h) => {
    expect(CATEGORIES).toContain(h.category);
    expect(h.name.ar).toMatch(/^[؀-ۿ ]+$/);
    expect(h.name.fr).toBeTruthy();
    expect(h.symbol.startsWith(DOTTED_CIRCLE)).toBe(true);
    expect(h.position).toBeTruthy();
    expect(h.sound.length).toBeGreaterThan(10);
    expect(h.soundLabel).toBeTruthy();
    expect(h.pattern.text).toContain('{L}');
    expect(h.pattern.transliteration).toContain('{t}');
    expect(h.audio).toBe(
      `audio/harakat/${String(h.order).padStart(2, '0')}-${h.id.replace('_', '-')}.mp3`,
    );
  });

  it.each(harakat.map((h) => [h.id, h]))('%s : l’exemple correspond au modèle', (_id, h) => {
    const letter = letters.get(h.example.letterId);
    expect(letter).toBeDefined();
    expect(applyHaraka(h, letter)).toEqual({
      text: h.example.text,
      transliteration: h.example.transliteration,
    });
  });

  it('enregistre les textes arabes sous forme normalisée (NFC)', () => {
    harakat.forEach((h) => {
      [h.symbol, h.pattern.text, h.example.text, h.name.ar].forEach((s) =>
        expect(isNfc(s)).toBe(true),
      );
    });
  });

  it('ne référence que des signes existants dans similarTo', () => {
    const ids = new Set(harakat.map((h) => h.id));
    harakat.forEach((h) => {
      h.similarTo.forEach((other) => {
        expect(ids.has(other)).toBe(true);
        expect(other).not.toBe(h.id);
      });
    });
  });

  it('utilise des sons distincts pour chaque signe', () => {
    expect(new Set(harakat.map((h) => h.soundLabel)).size).toBe(harakat.length);
  });
});
