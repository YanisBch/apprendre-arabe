// Migration v2 → v3, testée sur une copie réelle du localStorage (format v2).
import { describe, expect, it } from 'vitest';
import { MIGRATIONS, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress, recordItemAnswer } from './progress.js';
import { STORAGE_KEY, loadProgress, migrationBackupKey, saveProgress } from './storage.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import fixture from '../test-utils/fixtures/localStorage-v2.json';

const V2_RAW = fixture.localStorage[STORAGE_KEY];
const V2_DATA = JSON.parse(V2_RAW);

describe('migration v2 → v3', () => {
  it('la sauvegarde réelle est bien au format v2', () => {
    expect(V2_DATA.version).toBe(2);
    expect(isValidProgress(V2_DATA)).toBe(true);
  });

  it('l’étape v2 → v3 conserve tout et ajoute la grammaire', () => {
    expect(MIGRATIONS[2](V2_DATA)).toEqual({
      version: 3,
      letters: V2_DATA.letters,
      harakat: V2_DATA.harakat,
      words: V2_DATA.words,
      grammar: {},
    });
  });

  // v4 : la version actuelle n'est plus figée à 3.
  it('la version actuelle est au moins la v3', () => {
    expect(PROGRESS_VERSION).toBeGreaterThanOrEqual(3);
    expect(isValidProgress(createEmptyProgress())).toBe(true);
  });

  it('refuse une v3 sans collection grammaire', () => {
    expect(isValidProgress({ ...V2_DATA, version: 3 })).toBe(false);
  });

  it('enchaîne v1 → v2 → v3', () => {
    const v1 = { version: 1, letters: V2_DATA.letters };
    const migrated = migrate(v1);
    expect(migrated.version).toBe(PROGRESS_VERSION);
    expect(migrated.letters).toEqual(V2_DATA.letters);
    expect(migrated.harakat).toEqual({});
    expect(migrated.grammar).toEqual({});
  });
});

describe('chargement de la sauvegarde réelle v2', () => {
  it('migre sans rien perdre, à l’identique', () => {
    const storage = memoryStorage({ ...fixture.localStorage });
    const progress = loadProgress(storage);
    expect(progress.version).toBe(PROGRESS_VERSION);
    expect(progress.letters).toEqual(V2_DATA.letters);
    expect(progress.harakat).toEqual(V2_DATA.harakat);
    expect(progress.words).toEqual(V2_DATA.words);
    expect(progress.grammar).toEqual({});
  });

  it('conserve une copie brute de la sauvegarde v2', () => {
    const storage = memoryStorage({ ...fixture.localStorage });
    loadProgress(storage);
    expect(storage.data[migrationBackupKey(2)]).toBe(V2_RAW);
  });

  it('réenregistre au format v3, relu ensuite sans nouvelle migration', () => {
    const storage = memoryStorage({ ...fixture.localStorage });
    let progress = loadProgress(storage);
    progress = recordItemAnswer(progress, 'grammar', 'article_sun', true, 0);
    saveProgress(progress, storage);
    const reloaded = loadProgress(storage);
    expect(reloaded.version).toBe(PROGRESS_VERSION);
    expect(reloaded.grammar.article_sun.level).toBe(1);
    expect(reloaded.words).toEqual(V2_DATA.words);
  });
});
