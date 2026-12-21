// Migration v10 → v11 (sens des mots et des versets, module « Comprendre »).
import { describe, expect, it } from 'vitest';
import { MIGRATIONS, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress, recordItemAnswer } from './progress.js';
import { STORAGE_KEY, loadProgress, migrationBackupKey } from './storage.js';
import { findDamagedPart, parseImportDetailed, serializeExport } from './backup.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import fixtureV9 from '../test-utils/fixtures/localStorage-v9.json';

const V10_DATA = migrate(JSON.parse(fixtureV9.localStorage[STORAGE_KEY]), 10);

describe('migration v10 → v11', () => {
  it('ajoute une collection vide et conserve tout le reste à l’identique', () => {
    const copy = structuredClone(V10_DATA);
    const v11 = MIGRATIONS[10](V10_DATA);
    expect(v11).toEqual({ ...V10_DATA, version: 11, meaning: {} });
    expect(V10_DATA).toEqual(copy);
    expect(isValidProgress(v11)).toBe(true);
    expect(isValidProgress({ ...V10_DATA, version: 11 })).toBe(false);
  });

  it('au chargement : migre et garde une copie brute de la v10', () => {
    const raw = JSON.stringify(V10_DATA);
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const progress = loadProgress(storage);
    expect(progress.version).toBe(PROGRESS_VERSION);
    expect(progress.words).toEqual(V10_DATA.words);
    expect(storage.data[migrationBackupKey(10)]).toBe(raw);
  });

  it('export puis import : les sens appris sont conservés', () => {
    const p = recordItemAnswer(createEmptyProgress(), 'meaning', 'mot:min', true, 1000);
    const result = parseImportDetailed(serializeExport(p, 2000));
    expect(result.ok).toBe(true);
    expect(result.progress.meaning).toEqual(p.meaning);
    expect(findDamagedPart({ ...p, meaning: null })).toBe('sens des mots et des versets');
  });
});
