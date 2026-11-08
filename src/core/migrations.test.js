import { describe, expect, it } from 'vitest';
import { MIGRATIONS, canMigrate, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress } from './progress.js';

/** Exemple réel de progression enregistrée par la v1. */
const V1_DATA = {
  version: 1,
  letters: {
    ba: { level: 4, dueAt: 1794137030034, correct: 6, wrong: 1, lastReviewedAt: 1794136430034 },
    alif: { level: 0, dueAt: 1794136430012, correct: 0, wrong: 2, lastReviewedAt: null },
  },
};

describe('isValidProgress', () => {
  it('accepte une progression v1 et une progression actuelle', () => {
    expect(isValidProgress(V1_DATA)).toBe(true);
    expect(isValidProgress(createEmptyProgress())).toBe(true);
  });

  it('refuse les données incomplètes ou inconnues', () => {
    expect(isValidProgress(null)).toBe(false);
    expect(isValidProgress({ version: 1 })).toBe(false);
    expect(isValidProgress({ version: 2, letters: {} })).toBe(false);
    expect(isValidProgress({ version: 99, letters: {} })).toBe(false);
    expect(isValidProgress({ version: 1, letters: [] })).toBe(false);
  });
});

describe('canMigrate', () => {
  it('accepte les versions connues, refuse les versions futures', () => {
    expect(canMigrate(V1_DATA)).toBe(true);
    expect(canMigrate(createEmptyProgress())).toBe(true);
    expect(canMigrate({ version: PROGRESS_VERSION + 1, letters: {}, harakat: {}, words: {} })).toBe(
      false,
    );
  });
});

describe('migrate', () => {
  it('a une migration pour chaque ancienne version', () => {
    for (let v = 1; v < PROGRESS_VERSION; v += 1) expect(typeof MIGRATIONS[v]).toBe('function');
  });

  it('v1 → v2 : conserve les lettres à l’identique et ajoute les nouvelles collections', () => {
    // v3 : on teste l'étape v1 → v2 seule (migrate() va désormais jusqu'à la v3).
    const migrated = MIGRATIONS[1](V1_DATA);
    expect(migrated).toEqual({
      version: 2,
      letters: V1_DATA.letters,
      harakat: {},
      words: {},
    });
    expect(isValidProgress(migrated)).toBe(true);
  });

  it('ne modifie pas les données d’origine', () => {
    const copy = structuredClone(V1_DATA);
    migrate(V1_DATA);
    expect(V1_DATA).toEqual(copy);
  });

  it('ne fait rien sur des données déjà à jour', () => {
    const current = createEmptyProgress();
    expect(migrate(current)).toBe(current);
  });

  it('est stable : migrer deux fois donne le même résultat', () => {
    expect(migrate(migrate(V1_DATA))).toEqual(migrate(V1_DATA));
  });
});
