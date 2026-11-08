import { describe, expect, it } from 'vitest';
import {
  buildDictationTiles,
  buildGuidedSteps,
  buildReadingChoices,
  describeSegment,
  hasConsistentMadd,
  isExpectedTile,
  joinSounds,
  readingVariants,
} from './reading.js';
import alphabet from '../data/alphabet.json';
import harakatData from '../data/harakat.json';
import data from '../data/words.json';
import { seededRandom } from '../test-utils/seededRandom.js';

const { words } = data;
const word = (id) => words.find((w) => w.id === id);
const getLetter = (id) => alphabet.letters.find((l) => l.id === id);
const getHaraka = (id) => harakatData.harakat.find((h) => h.id === id);

describe('joinSounds', () => {
  it('concatène les sons', () => {
    expect(joinSounds([{ sound: 'ka' }, { sound: 'ta' }, { sound: 'ba' }])).toBe('kataba');
  });

  it('une lettre de prolongation allonge la voyelle précédente', () => {
    expect(joinSounds([{ sound: 'ki' }, { sound: 'ta' }, { sound: 'ā', role: 'madd' }])).toBe(
      'kitā',
    );
  });

  it('une lettre muette n’ajoute rien', () => {
    expect(joinSounds([{ sound: 'ran' }, { sound: '', role: 'silent' }])).toBe('ran');
  });
});

describe('hasConsistentMadd', () => {
  it('détecte une prolongation incohérente', () => {
    expect(hasConsistentMadd([{ sound: 'ta' }, { sound: 'ā', role: 'madd' }])).toBe(true);
    expect(hasConsistentMadd([{ sound: 'ti' }, { sound: 'ā', role: 'madd' }])).toBe(false);
    expect(hasConsistentMadd([{ sound: 'ā', role: 'madd' }])).toBe(false);
  });
});

describe('buildGuidedSteps', () => {
  it('lit le mot lettre par lettre, de façon cumulée', () => {
    expect(buildGuidedSteps(word('kitab')).map((s) => s.reading)).toEqual([
      'ki',
      'kita',
      'kitā',
      'kitābun',
    ]);
  });

  it('la dernière étape donne la lecture complète, pour tous les mots', () => {
    words.forEach((w) => {
      expect(buildGuidedSteps(w).at(-1).reading).toBe(w.transliteration);
    });
  });
});

describe('describeSegment', () => {
  it('décrit chaque type de segment', () => {
    const [ki, , alif] = word('kitab').segments;
    expect(describeSegment(ki, getLetter, getHaraka)).toBe('kāf + kasra : « ki ».');
    expect(describeSegment(alif, getLetter, getHaraka)).toBe('alif : prolonge la voyelle (ā).');
    const silent = word('shukran').segments.at(-1);
    expect(describeSegment(silent, getLetter, getHaraka)).toBe('alif : ne se prononce pas.');
    const bbi = word('rabbi').segments[1];
    expect(describeSegment(bbi, getLetter, getHaraka)).toBe("bā' + šadda + kasra : « bbi ».");
  });
});

describe('readingVariants', () => {
  it('propose des lectures avec une voyelle changée', () => {
    const variants = readingVariants(word('kataba'));
    expect(variants).toContain('kutaba');
    expect(variants).toContain('katabi');
    expect(variants).not.toContain('kataba');
  });

  it('change aussi les voyelles longues et le tanwīn', () => {
    const variants = readingVariants(word('kitab'));
    expect(variants).toContain('kitībun');
    expect(variants).toContain('kitābin');
  });

  it('fournit au moins 3 variantes pour chaque mot', () => {
    words.forEach((w) => expect(readingVariants(w).length).toBeGreaterThanOrEqual(3));
  });
});

describe('buildReadingChoices', () => {
  it('renvoie 4 propositions distinctes, dont la bonne', () => {
    words.forEach((w, i) => {
      const choices = buildReadingChoices(w, words, 4, seededRandom(i));
      expect(choices).toHaveLength(4);
      expect(new Set(choices).size).toBe(4);
      expect(choices).toContain(w.transliteration);
    });
  });
});

describe('dictée', () => {
  it('contient toutes les lettres du mot et des pièges', () => {
    const w = word('kataba');
    const tiles = buildDictationTiles(w, getLetter, 2, seededRandom(1));
    expect(tiles).toHaveLength(w.segments.length + 2);
    w.segments.forEach((s) => expect(tiles.map((t) => t.text)).toContain(s.text));
    expect(new Set(tiles.map((t) => t.text)).size).toBe(tiles.length);
  });

  it('les pièges gardent la même lettre avec une autre voyelle', () => {
    const w = word('rabbi');
    const tiles = buildDictationTiles(w, getLetter, 2, seededRandom(3));
    const traps = tiles.filter((t) => t.id.startsWith('piege'));
    expect(traps).toHaveLength(2);
    traps.forEach((t) => expect(['ر', 'ب']).toContain(t.text[0]));
  });

  it('fonctionne pour tous les mots', () => {
    words.forEach((w, i) => {
      const tiles = buildDictationTiles(w, getLetter, 2, seededRandom(i));
      expect(tiles.length).toBeGreaterThanOrEqual(w.segments.length);
    });
  });

  it('vérifie la tuile attendue à chaque position', () => {
    const w = word('kataba');
    expect(isExpectedTile(w, 0, 'كَ')).toBe(true);
    expect(isExpectedTile(w, 0, 'تَ')).toBe(false);
    expect(isExpectedTile(w, 0, 'كُ')).toBe(false);
    expect(isExpectedTile(w, 3, 'كَ')).toBe(false);
  });

  it('reconstituer le mot avec les bonnes tuiles donne le texte exact', () => {
    words.forEach((w) => {
      const tiles = buildDictationTiles(w, getLetter, 2, seededRandom(7));
      const answer = [];
      for (let position = 0; position < w.segments.length; position += 1) {
        answer.push(tiles.find((t) => isExpectedTile(w, position, t.text)).text);
      }
      expect(answer.join('').normalize('NFC')).toBe(w.text);
    });
  });
});
