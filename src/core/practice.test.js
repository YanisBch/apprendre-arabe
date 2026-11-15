// Écran « Pratiquer » (v10) : modes secondaires, descriptions et déblocages.
import { describe, expect, it } from 'vitest';
import { applyPlacement } from './pathway.js';
import { practiceGroups } from './practice.js';
import { createEmptyProgress, markItemSeen } from './progress.js';
import { HARAKAT_REQUIRED_FOR_READING, MIN_WORDS_FOR_DICTATION } from './unlocks.js';
import { wordIds } from '../content/words.js';

const NOW = 1_700_000_000_000;
const entries = (progress, options) =>
  practiceGroups(progress, options).flatMap((group) => group.entries);
const entry = (progress, href) => entries(progress).find((e) => e.href === href);

describe('practiceGroups', () => {
  it('range tous les modes secondaires, chacun avec une phrase qui dit à quoi il sert', () => {
    const all = entries(createEmptyProgress());
    const hrefs = all.map((e) => e.href);
    for (const href of [
      '#/lecture/dictee',
      '#/lecture/libre',
      '#/lecture/ecouter',
      '#/lecture/fatiha',
      '#/lecture/guidee',
      '#/revoir',
      '#/carnet',
      '#/alphabet',
      '#/harakat',
      '#/lecture',
      '#/grammaire',
    ]) {
      expect(hrefs, href).toContain(href);
    }
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const e of all) {
      expect(e.label, e.href).toBeTruthy();
      expect(e.description, e.href).toMatch(/^[A-ZÉ].{20,}\.$/);
    }
  });

  it('quatre groupes, dans l’ordre', () => {
    expect(practiceGroups(createEmptyProgress()).map((g) => g.title)).toEqual([
      'Réviser',
      'Lire et écouter',
      'S’entraîner',
      'Tous les exercices',
    ]);
  });

  it('au début : dictée et lecture guidée fermées, avec la raison ; le reste ouvert', () => {
    const progress = createEmptyProgress();
    expect(entry(progress, '#/lecture/guidee').lockedReason).toMatch(/sukūn/);
    expect(entry(progress, '#/lecture/dictee').lockedReason).toMatch(/sukūn/);
    const open = entries(progress).filter((e) => !e.lockedReason);
    expect(open.map((e) => e.href)).toContain('#/lecture/ecouter');
    expect(open).toHaveLength(entries(progress).length - 2);
  });

  it('lecture ouverte : la dictée attend encore 4 mots lus', () => {
    let progress = createEmptyProgress();
    for (const id of HARAKAT_REQUIRED_FOR_READING) {
      progress = markItemSeen(progress, 'harakat', id, NOW);
    }
    expect(entry(progress, '#/lecture/guidee').lockedReason).toBeNull();
    expect(entry(progress, '#/lecture/dictee').lockedReason).toMatch(
      new RegExp(`${MIN_WORDS_FOR_DICTATION} mots`),
    );
    for (const id of wordIds.slice(0, MIN_WORDS_FOR_DICTATION)) {
      progress = markItemSeen(progress, 'words', id, NOW);
    }
    expect(entry(progress, '#/lecture/dictee').lockedReason).toBeNull();
  });

  it('lecture ouverte par le test de positionnement', () => {
    const progress = applyPlacement(createEmptyProgress(), ['lettres', 'voyelles'], NOW);
    expect(entry(progress, '#/lecture/guidee').lockedReason).toBeNull();
  });

  it('le nombre d’erreurs à revoir s’affiche dans le libellé', () => {
    const label = (options) =>
      entries(createEmptyProgress(), options).find((e) => e.href === '#/revoir').label;
    expect(label()).toBe('Revoir les erreurs');
    expect(label({ toReview: 3 })).toBe('Revoir les erreurs (3)');
  });
});
