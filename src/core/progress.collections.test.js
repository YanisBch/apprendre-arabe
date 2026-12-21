// Fonctions génériques de progression (toutes collections, v2).
import { describe, expect, it } from 'vitest';
import {
  computeCollectionStats,
  countSeen,
  createEmptyProgress,
  getStates,
  markItemSeen,
  recordItemAnswer,
} from './progress.js';
import { MASTERY_LEVEL } from './spacedRepetition.js';

const NOW = 1_700_000_000_000;

describe('collections', () => {
  it('une progression vide contient toutes les collections', () => {
    // v3 : ajout de la collection « grammar ». v4 : ajout du suivi du parcours.
    // v5 : éléments à revoir, notes, versets lus et préférences.
    // v6 : collections « sunMoon » et « soundPairs ». v7 : collection « irab ».
    // v8 : collection « verses » et journal d'activité. v9 : historique des mots.
    // v10 : leçons terminées par jour, dans le journal (aucun nouveau champ).
    // v11 : collection « meaning » (sens des mots et des versets).
    expect(createEmptyProgress()).toEqual({
      version: 11,
      letters: {},
      harakat: {},
      words: {},
      grammar: {},
      sunMoon: {},
      soundPairs: {},
      irab: {},
      verses: {},
      meaning: {},
      pathway: { acquired: {}, placement: null },
      mistakes: {},
      notes: {},
      versesRead: {},
      preferences: { playbackRate: 1 },
      activity: {},
      wordHistory: {},
    });
  });

  it('getStates tolère une collection absente', () => {
    expect(getStates({ version: 2, letters: {} }, 'words')).toEqual({});
  });

  it('les collections sont indépendantes', () => {
    let progress = markItemSeen(createEmptyProgress(), 'harakat', 'fatha', NOW);
    progress = recordItemAnswer(progress, 'words', 'kataba', false, NOW);
    expect(Object.keys(progress.harakat)).toEqual(['fatha']);
    expect(Object.keys(progress.words)).toEqual(['kataba']);
    expect(progress.letters).toEqual({});
  });

  it('même identifiant dans deux collections : deux états distincts', () => {
    let progress = recordItemAnswer(createEmptyProgress(), 'letters', 'ba', true, NOW);
    progress = recordItemAnswer(progress, 'words', 'ba', false, NOW);
    expect(progress.letters.ba.level).toBe(1);
    expect(progress.words.ba.level).toBe(0);
  });

  it('calcule la maîtrise par collection', () => {
    let progress = createEmptyProgress();
    for (let i = 0; i < MASTERY_LEVEL; i += 1) {
      progress = recordItemAnswer(progress, 'harakat', 'fatha', true, NOW);
    }
    progress = markItemSeen(progress, 'harakat', 'kasra', NOW);
    const stats = computeCollectionStats(
      progress,
      'harakat',
      ['fatha', 'kasra', 'damma', 'sukun'],
      NOW,
    );
    expect(stats).toMatchObject({ total: 4, seen: 2, mastered: 1, masteryPercent: 25 });
    expect(computeCollectionStats(progress, 'words', ['a', 'b'], NOW).masteryPercent).toBe(0);
  });

  it('compte les éléments découverts, éventuellement parmi une liste', () => {
    let progress = markItemSeen(createEmptyProgress(), 'harakat', 'fatha', NOW);
    progress = markItemSeen(progress, 'harakat', 'shadda', NOW);
    expect(countSeen(progress, 'harakat')).toBe(2);
    expect(countSeen(progress, 'harakat', ['fatha', 'damma'])).toBe(1);
  });
});
