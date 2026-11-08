// Déblocages du module de grammaire (v3).
import { describe, expect, it } from 'vitest';
import { HARAKAT_REQUIRED_FOR_READING, canPracticeRules, canStudyGrammar } from './unlocks.js';
import { createEmptyProgress, markItemSeen } from './progress.js';

const seeAll = (progress, collection, ids) =>
  ids.reduce((p, id) => markItemSeen(p, collection, id, 0), progress);

describe('déblocages de la grammaire', () => {
  const reader = seeAll(createEmptyProgress(), 'harakat', HARAKAT_REQUIRED_FOR_READING);

  it('la grammaire demande d’avoir débloqué la lecture', () => {
    expect(canStudyGrammar(createEmptyProgress())).toBe(false);
    expect(canStudyGrammar(reader)).toBe(true);
  });

  it('un exercice demande au moins une de ses règles expliquée', () => {
    expect(canPracticeRules(reader, ['gender', 'number'])).toBe(false);
    const explained = markItemSeen(reader, 'grammar', 'number', 0);
    expect(canPracticeRules(explained, ['gender', 'number'])).toBe(true);
    expect(canPracticeRules(explained, ['pause'])).toBe(false);
  });

  it('une règle expliquée ne suffit pas sans la lecture', () => {
    const progress = markItemSeen(createEmptyProgress(), 'grammar', 'number', 0);
    expect(canPracticeRules(progress, ['number'])).toBe(false);
  });
});
