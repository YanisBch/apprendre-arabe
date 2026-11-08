import { describe, expect, it } from 'vitest';
import { STORAGE_KEY, clearProgress, loadProgress, saveProgress } from './storage.js';
import { createEmptyProgress, markSeen } from './progress.js';

/** Faux localStorage en mémoire. */
function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
    removeItem: (key) => {
      delete data[key];
    },
  };
}

describe('storage', () => {
  it('renvoie une progression vide quand rien n’est enregistré', () => {
    expect(loadProgress(memoryStorage())).toEqual(createEmptyProgress());
  });

  it('enregistre puis relit la même progression', () => {
    const storage = memoryStorage();
    const progress = markSeen(createEmptyProgress(), 'ba', 123);
    expect(saveProgress(progress, storage)).toBe(true);
    expect(loadProgress(storage)).toEqual(progress);
  });

  it('résiste aux données corrompues', () => {
    expect(loadProgress(memoryStorage({ [STORAGE_KEY]: '{pas du json' }))).toEqual(
      createEmptyProgress(),
    );
  });

  it('ignore une version inconnue', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 99, letters: {} }) });
    expect(loadProgress(storage)).toEqual(createEmptyProgress());
  });

  it('fonctionne sans stockage disponible', () => {
    expect(loadProgress(null)).toEqual(createEmptyProgress());
    expect(saveProgress(createEmptyProgress(), null)).toBe(false);
    expect(() => clearProgress(null)).not.toThrow();
  });

  it('signale un échec d’écriture (stockage plein)', () => {
    const full = {
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(saveProgress(createEmptyProgress(), full)).toBe(false);
  });

  it('efface la progression', () => {
    const storage = memoryStorage();
    saveProgress(markSeen(createEmptyProgress(), 'ba', 1), storage);
    clearProgress(storage);
    expect(loadProgress(storage)).toEqual(createEmptyProgress());
  });
});
