// Chargement de la progression avec migration et sauvegardes (v2).
import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  UNREADABLE_BACKUP_KEY,
  loadProgress,
  migrationBackupKey,
  saveProgress,
} from './storage.js';
import { PROGRESS_VERSION, createEmptyProgress, recordItemAnswer } from './progress.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';

const V1_RAW = JSON.stringify({
  version: 1,
  letters: { ba: { level: 3, dueAt: 10, correct: 3, wrong: 0, lastReviewedAt: 5 } },
});

describe('chargement d’une progression v1', () => {
  it('migre vers la version actuelle sans perdre les lettres', () => {
    const progress = loadProgress(memoryStorage({ [STORAGE_KEY]: V1_RAW }));
    expect(progress.version).toBe(PROGRESS_VERSION); // v3 : la migration va jusqu'à la version actuelle
    expect(progress.letters.ba.level).toBe(3);
    expect(progress.harakat).toEqual({});
    expect(progress.words).toEqual({});
  });

  it('conserve une copie brute des données v1 avant migration', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V1_RAW });
    loadProgress(storage);
    expect(storage.data[migrationBackupKey(1)]).toBe(V1_RAW);
  });

  it('n’écrase pas une sauvegarde existante', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V1_RAW, [migrationBackupKey(1)]: 'ancienne' });
    loadProgress(storage);
    expect(storage.data[migrationBackupKey(1)]).toBe('ancienne');
  });

  it('enregistre ensuite au nouveau format', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V1_RAW });
    let progress = loadProgress(storage);
    progress = recordItemAnswer(progress, 'harakat', 'fatha', true, 100);
    saveProgress(progress, storage);
    const reloaded = loadProgress(storage);
    expect(reloaded.letters.ba.level).toBe(3);
    expect(reloaded.harakat.fatha.level).toBe(1);
  });
});

describe('données illisibles ou d’une version inconnue', () => {
  it('sauvegarde les données corrompues avant de repartir de zéro', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{pas du json' });
    expect(loadProgress(storage)).toEqual(createEmptyProgress());
    expect(storage.data[UNREADABLE_BACKUP_KEY]).toBe('{pas du json');
  });

  it('sauvegarde les données d’une version future', () => {
    const future = JSON.stringify({ version: 99, letters: {} });
    const storage = memoryStorage({ [STORAGE_KEY]: future });
    expect(loadProgress(storage)).toEqual(createEmptyProgress());
    expect(storage.data[UNREADABLE_BACKUP_KEY]).toBe(future);
  });

  it('ne sauvegarde rien quand la progression est déjà à jour', () => {
    const storage = memoryStorage();
    saveProgress(createEmptyProgress(), storage);
    loadProgress(storage);
    expect(Object.keys(storage.data)).toEqual([STORAGE_KEY]);
  });
});
