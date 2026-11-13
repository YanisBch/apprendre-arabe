// Place occupée dans le stockage et alerte presque plein (v8).
import { describe, expect, it } from 'vitest';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import { IMPORT_BACKUP_KEY, STORAGE_KEY, migrationBackupKey } from './storage.js';
import {
  LOCAL_STORAGE_LIMIT_CHARS,
  describeCopy,
  formatChars,
  listAppEntries,
  safetyCopies,
  storageStatus,
} from './storageQuota.js';

/** memoryStorage avec l'interface de parcours de localStorage (length, key). */
function browsable(data) {
  const s = memoryStorage(data);
  return {
    ...s,
    get length() {
      return Object.keys(s.data).length;
    },
    key: (i) => Object.keys(s.data)[i] ?? null,
  };
}

describe('mesure', () => {
  it('compte seulement les clés de l’application (clé + valeur)', () => {
    const storage = browsable({ [STORAGE_KEY]: 'x'.repeat(100), autre: 'y'.repeat(1000) });
    expect(listAppEntries(storage)).toEqual([
      { key: STORAGE_KEY, chars: STORAGE_KEY.length + 100 },
    ]);
  });

  it('repère les copies de sécurité et les décrit', () => {
    const storage = browsable({
      [STORAGE_KEY]: '{}',
      [migrationBackupKey(4)]: '{}',
      [IMPORT_BACKUP_KEY]: '{}',
    });
    const copies = safetyCopies(listAppEntries(storage)).map((c) => c.key);
    expect(copies).toEqual([IMPORT_BACKUP_KEY, migrationBackupKey(4)].sort());
    expect(describeCopy(migrationBackupKey(4))).toBe(
      'copie de la version 4, faite avant sa mise à jour',
    );
    expect(describeCopy(IMPORT_BACKUP_KEY)).toBe('copie faite avant le dernier import');
  });
});

describe('alerte', () => {
  const L = LOCAL_STORAGE_LIMIT_CHARS;

  it('rien à signaler sous 80 %', () => {
    expect(storageStatus({ usedChars: 0.5 * L })).toEqual({
      level: 'ok',
      percent: 50,
      reason: null,
    });
  });

  it('avertissement à partir de 80 %, critique à partir de 95 %', () => {
    expect(storageStatus({ usedChars: 0.8 * L })).toMatchObject({ level: 'warning', percent: 80 });
    expect(storageStatus({ usedChars: 0.96 * L })).toMatchObject({
      level: 'critical',
      percent: 96,
    });
    expect(storageStatus({ usedChars: 2 * L }).percent).toBe(100);
  });

  it('l’estimation globale du navigateur (enregistrements compris) compte aussi', () => {
    expect(storageStatus({ usedChars: 10, estimate: { usage: 85, quota: 100 } })).toMatchObject({
      level: 'warning',
      percent: 85,
    });
    expect(storageStatus({ usedChars: 10, estimate: { usage: 5, quota: 0 } }).level).toBe('ok');
  });

  it('un enregistrement qui a échoué est toujours critique', () => {
    const status = storageStatus({ usedChars: 10, saveFailed: true });
    expect(status.level).toBe('critical');
    expect(status.reason).toMatch(/n’a pas pu être enregistrée/);
  });

  it('tailles lisibles', () => {
    expect(formatChars(512)).toBe('512 caractères');
    expect(formatChars(48_200)).toBe('48 k caractères');
    expect(formatChars(4_250_000)).toBe('4,3 M caractères');
  });
});
