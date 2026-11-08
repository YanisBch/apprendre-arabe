import { describe, expect, it } from 'vitest';
import {
  HARAKAT_REQUIRED_FOR_READING,
  canDictate,
  canPracticeHarakat,
  canReadWords,
} from './unlocks.js';
import { createEmptyProgress, markItemSeen } from './progress.js';

const seeAll = (progress, collection, ids) =>
  ids.reduce((p, id) => markItemSeen(p, collection, id, 0), progress);

describe('déblocages', () => {
  it('la reconnaissance des harakāt demande 4 signes découverts', () => {
    const three = seeAll(createEmptyProgress(), 'harakat', ['fatha', 'damma', 'kasra']);
    expect(canPracticeHarakat(three)).toBe(false);
    expect(canPracticeHarakat(seeAll(three, 'harakat', ['shadda']))).toBe(true);
  });

  it('la lecture demande les trois voyelles brèves et le sukūn', () => {
    const others = seeAll(createEmptyProgress(), 'harakat', ['fatha', 'damma', 'kasra', 'shadda']);
    expect(canReadWords(others)).toBe(false);
    expect(canReadWords(seeAll(others, 'harakat', ['sukun']))).toBe(true);
    expect(
      canReadWords(seeAll(createEmptyProgress(), 'harakat', HARAKAT_REQUIRED_FOR_READING)),
    ).toBe(true);
  });

  it('la dictée demande en plus 4 mots déjà lus', () => {
    const reader = seeAll(createEmptyProgress(), 'harakat', HARAKAT_REQUIRED_FOR_READING);
    expect(canDictate(seeAll(reader, 'words', ['min', 'an', 'qul']))).toBe(false);
    expect(canDictate(seeAll(reader, 'words', ['min', 'an', 'qul', 'lam']))).toBe(true);
    expect(canDictate(seeAll(createEmptyProgress(), 'words', ['min', 'an', 'qul', 'lam']))).toBe(
      false,
    );
  });
});
