import { describe, expect, it } from 'vitest';
import { shuffle, weightedSample } from './random.js';
import { seededRandom } from '../test-utils/seededRandom.js';

describe('shuffle', () => {
  it('renvoie les mêmes éléments sans modifier le tableau d’origine', () => {
    const items = [1, 2, 3, 4, 5];
    const result = shuffle(items, seededRandom(1));
    expect(items).toEqual([1, 2, 3, 4, 5]);
    expect([...result].sort()).toEqual(items);
  });

  it('est reproductible avec la même graine', () => {
    expect(shuffle([1, 2, 3, 4, 5], seededRandom(7))).toEqual(
      shuffle([1, 2, 3, 4, 5], seededRandom(7)),
    );
  });
});

describe('weightedSample', () => {
  it('tire des éléments distincts, au plus autant que demandé', () => {
    const result = weightedSample(['a', 'b', 'c'], [1, 1, 1], 2, seededRandom(3));
    expect(result).toHaveLength(2);
    expect(new Set(result).size).toBe(2);
  });

  it('ne tire jamais un élément de poids nul', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      expect(weightedSample(['a', 'b'], [0, 1], 2, seededRandom(seed))).toEqual(['b']);
    }
  });

  it('s’arrête quand il n’y a plus d’éléments', () => {
    expect(weightedSample(['a'], [1], 5, seededRandom(1))).toEqual(['a']);
    expect(weightedSample([], [], 3)).toEqual([]);
  });

  it('respecte approximativement les poids', () => {
    const random = seededRandom(42);
    let heavy = 0;
    for (let i = 0; i < 2000; i += 1) {
      if (weightedSample(['léger', 'lourd'], [1, 9], 1, random)[0] === 'lourd') heavy += 1;
    }
    expect(heavy / 2000).toBeGreaterThan(0.85);
    expect(heavy / 2000).toBeLessThan(0.95);
  });
});
