import { describe, expect, it } from 'vitest';
import {
  MIN_LETTERS_FOR_EXERCISES,
  canPractice,
  computeStats,
  createEmptyProgress,
  letterStatus,
  markSeen,
  recordAnswer,
} from './progress.js';
import { MASTERY_LEVEL } from './spacedRepetition.js';

const NOW = 1_700_000_000_000;
const IDS = ['alif', 'ba', 'ta', 'tha'];

/** Répond juste `times` fois à une lettre. */
function answerCorrectly(progress, id, times) {
  let result = progress;
  for (let i = 0; i < times; i += 1) result = recordAnswer(result, id, true, NOW);
  return result;
}

describe('markSeen', () => {
  it('ajoute une lettre découverte', () => {
    const progress = markSeen(createEmptyProgress(), 'ba', NOW);
    expect(progress.letters.ba.level).toBe(0);
  });

  it('ne réinitialise pas une lettre déjà découverte', () => {
    const progress = answerCorrectly(createEmptyProgress(), 'ba', 2);
    expect(markSeen(progress, 'ba', NOW)).toBe(progress);
  });

  it('ne modifie pas la progression d’origine', () => {
    const original = createEmptyProgress();
    markSeen(original, 'ba', NOW);
    expect(original.letters).toEqual({});
  });
});

describe('recordAnswer', () => {
  it('met à jour le niveau de la lettre', () => {
    const progress = recordAnswer(markSeen(createEmptyProgress(), 'ba', NOW), 'ba', true, NOW);
    expect(progress.letters.ba.level).toBe(1);
  });

  it('crée la lettre si elle n’avait pas été découverte', () => {
    const progress = recordAnswer(createEmptyProgress(), 'ta', false, NOW);
    expect(progress.letters.ta.wrong).toBe(1);
  });
});

describe('letterStatus', () => {
  it('distingue les lettres nouvelles, en cours et maîtrisées', () => {
    expect(letterStatus(undefined)).toBe('new');
    expect(letterStatus({ level: 0 })).toBe('learning');
    expect(letterStatus({ level: MASTERY_LEVEL - 1 })).toBe('learning');
    expect(letterStatus({ level: MASTERY_LEVEL })).toBe('mastered');
  });
});

describe('computeStats', () => {
  it('renvoie des zéros pour une progression vide', () => {
    expect(computeStats(createEmptyProgress(), IDS, NOW)).toEqual({
      total: 4,
      seen: 0,
      mastered: 0,
      due: 0,
      masteryPercent: 0,
    });
  });

  it('calcule le pourcentage de lettres maîtrisées', () => {
    let progress = answerCorrectly(createEmptyProgress(), 'alif', MASTERY_LEVEL);
    progress = markSeen(progress, 'ba', NOW);
    const stats = computeStats(progress, IDS, NOW);
    expect(stats.seen).toBe(2);
    expect(stats.mastered).toBe(1);
    expect(stats.masteryPercent).toBe(25);
    expect(stats.due).toBe(1); // « ba » vient d'être découverte
  });

  it('arrondit le pourcentage à l’entier', () => {
    const ids = Array.from({ length: 28 }, (_, i) => `l${i}`);
    const progress = answerCorrectly(createEmptyProgress(), 'l0', MASTERY_LEVEL);
    expect(computeStats(progress, ids, NOW).masteryPercent).toBe(4); // 1/28 = 3,57 %
  });

  it('ignore les lettres inconnues de l’alphabet', () => {
    const progress = answerCorrectly(createEmptyProgress(), 'inconnue', MASTERY_LEVEL);
    expect(computeStats(progress, IDS, NOW).mastered).toBe(0);
  });

  it('atteint 100 % quand tout est maîtrisé', () => {
    let progress = createEmptyProgress();
    IDS.forEach((id) => (progress = answerCorrectly(progress, id, MASTERY_LEVEL)));
    expect(computeStats(progress, IDS, NOW).masteryPercent).toBe(100);
  });
});

describe('canPractice', () => {
  it(`exige ${MIN_LETTERS_FOR_EXERCISES} lettres découvertes`, () => {
    let progress = createEmptyProgress();
    IDS.slice(0, MIN_LETTERS_FOR_EXERCISES - 1).forEach(
      (id) => (progress = markSeen(progress, id, NOW)),
    );
    expect(canPractice(progress)).toBe(false);
    progress = markSeen(progress, 'autre', NOW);
    expect(canPractice(progress)).toBe(true);
  });
});
