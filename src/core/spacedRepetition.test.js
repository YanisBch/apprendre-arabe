import { describe, expect, it } from 'vitest';
import {
  DUE_WEIGHT_FACTOR,
  MAX_LEVEL,
  REVIEW_INTERVALS_MS,
  applyAnswer,
  createLetterState,
  isDue,
  letterWeight,
  pickLetters,
} from './spacedRepetition.js';
import { seededRandom } from '../test-utils/seededRandom.js';

const NOW = 1_700_000_000_000;

describe('createLetterState', () => {
  it('crée une lettre de niveau 0, à réviser immédiatement', () => {
    const state = createLetterState(NOW);
    expect(state).toEqual({ level: 0, dueAt: NOW, correct: 0, wrong: 0, lastReviewedAt: null });
    expect(isDue(state, NOW)).toBe(true);
  });
});

describe('applyAnswer', () => {
  it('une bonne réponse fait monter le niveau et repousse la révision', () => {
    const state = applyAnswer(createLetterState(NOW), true, NOW);
    expect(state.level).toBe(1);
    expect(state.correct).toBe(1);
    expect(state.dueAt).toBe(NOW + REVIEW_INTERVALS_MS[1]);
    expect(isDue(state, NOW)).toBe(false);
    expect(isDue(state, NOW + REVIEW_INTERVALS_MS[1])).toBe(true);
  });

  it('le niveau ne dépasse jamais le maximum', () => {
    let state = createLetterState(NOW);
    for (let i = 0; i < 10; i += 1) state = applyAnswer(state, true, NOW);
    expect(state.level).toBe(MAX_LEVEL);
    expect(state.dueAt).toBe(NOW + REVIEW_INTERVALS_MS[MAX_LEVEL]);
  });

  it('une mauvaise réponse renvoie au niveau 1 et rend la lettre à réviser', () => {
    const advanced = { ...createLetterState(NOW), level: 4, dueAt: NOW + 1e9 };
    const state = applyAnswer(advanced, false, NOW);
    expect(state.level).toBe(1);
    expect(state.wrong).toBe(1);
    expect(isDue(state, NOW)).toBe(true);
  });

  it('une mauvaise réponse au niveau 0 laisse la lettre au niveau 0', () => {
    expect(applyAnswer(createLetterState(NOW), false, NOW).level).toBe(0);
  });

  it('ne modifie pas l’état d’origine', () => {
    const original = createLetterState(NOW);
    applyAnswer(original, true, NOW);
    expect(original.level).toBe(0);
  });

  it('chaque niveau a un intervalle croissant', () => {
    expect(REVIEW_INTERVALS_MS).toHaveLength(MAX_LEVEL + 1);
    for (let i = 1; i < REVIEW_INTERVALS_MS.length; i += 1) {
      expect(REVIEW_INTERVALS_MS[i]).toBeGreaterThan(REVIEW_INTERVALS_MS[i - 1]);
    }
  });
});

describe('letterWeight', () => {
  it('donne plus de poids aux lettres faibles', () => {
    const weak = { ...createLetterState(NOW), level: 1, dueAt: NOW + 1 };
    const strong = { ...createLetterState(NOW), level: 5, dueAt: NOW + 1 };
    expect(letterWeight(weak, NOW)).toBeGreaterThan(letterWeight(strong, NOW));
  });

  it('multiplie le poids des lettres à réviser', () => {
    const notDue = { ...createLetterState(NOW), level: 3, dueAt: NOW + 1 };
    const due = { ...notDue, dueAt: NOW };
    expect(letterWeight(due, NOW)).toBe(letterWeight(notDue, NOW) * DUE_WEIGHT_FACTOR);
  });
});

describe('pickLetters', () => {
  const states = {
    ba: { ...createLetterState(NOW), level: 5, dueAt: NOW + 1e9 },
    ta: { ...createLetterState(NOW), level: 5, dueAt: NOW + 1e9 },
    tha: { ...createLetterState(NOW), level: 1, dueAt: NOW }, // mal répondue récemment
  };

  it('renvoie des lettres distinctes', () => {
    const picked = pickLetters(states, 3, NOW, { random: seededRandom(1) });
    expect([...picked].sort()).toEqual(['ba', 'ta', 'tha']);
  });

  it('respecte la liste d’exclusion', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      expect(
        pickLetters(states, 1, NOW, { exclude: ['tha'], random: seededRandom(seed) }),
      ).not.toContain('tha');
    }
  });

  it('fait revenir plus souvent une lettre mal répondue', () => {
    const random = seededRandom(9);
    const counts = { ba: 0, ta: 0, tha: 0 };
    for (let i = 0; i < 1000; i += 1) counts[pickLetters(states, 1, NOW, { random })[0]] += 1;
    expect(counts.tha).toBeGreaterThan(counts.ba * 5);
    expect(counts.tha).toBeGreaterThan(counts.ta * 5);
  });
});
