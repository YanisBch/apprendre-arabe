// Préparation d'une série mêlant révisions et nouveautés (v2).
import { describe, expect, it } from 'vitest';
import { NEW_ITEMS_PER_SESSION, createLetterState, planSession } from './spacedRepetition.js';
import { seededRandom } from '../test-utils/seededRandom.js';

const NOW = 1_700_000_000_000;
const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const statesFor = (ids) => Object.fromEntries(ids.map((id) => [id, createLetterState(NOW)]));

describe('planSession', () => {
  it('au tout début, ne propose que des nouveautés, dans l’ordre du programme', () => {
    const plan = planSession({}, IDS, 5, NOW, { random: seededRandom(1) });
    expect(plan).toEqual(['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, isNew: true })));
  });

  it('complète avec des nouveautés quand peu d’éléments sont connus', () => {
    const plan = planSession(statesFor(['a']), IDS, 5, NOW, { random: seededRandom(1) });
    expect(plan.filter((p) => p.isNew).map((p) => p.id)).toEqual(['b', 'c', 'd', 'e']);
    expect(plan.filter((p) => !p.isNew).map((p) => p.id)).toEqual(['a']);
  });

  it('limite ensuite les nouveautés', () => {
    const plan = planSession(statesFor(['a', 'b', 'c', 'd', 'e']), IDS, 5, NOW, {
      random: seededRandom(1),
    });
    expect(plan.filter((p) => p.isNew)).toHaveLength(NEW_ITEMS_PER_SESSION);
    expect(plan).toHaveLength(5);
    expect(new Set(plan.map((p) => p.id)).size).toBe(5);
  });

  it('ne propose que des révisions quand tout est connu', () => {
    const plan = planSession(statesFor(IDS), IDS, 5, NOW, { random: seededRandom(2) });
    expect(plan.every((p) => !p.isNew)).toBe(true);
    expect(plan).toHaveLength(5);
  });

  it('ignore les états d’éléments hors programme', () => {
    const plan = planSession(statesFor(['z']), ['a'], 3, NOW, { random: seededRandom(1) });
    expect(plan).toEqual([{ id: 'a', isNew: true }]);
  });
});

describe('planSession — limites', () => {
  it('ne dépasse jamais la taille demandée', () => {
    expect(planSession({}, IDS, 1, NOW)).toEqual([{ id: 'a', isNew: true }]);
  });
});
