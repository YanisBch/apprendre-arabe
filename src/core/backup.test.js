// Export et import de la progression (v5).
import { describe, expect, it } from 'vitest';
import {
  EXPORT_FORMAT,
  IMPORT_ERRORS,
  MAX_IMPORT_BYTES,
  exportFileName,
  parseImport,
  serializeExport,
  summarizeProgress,
} from './backup.js';
import { migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress, recordItemAnswer } from './progress.js';
import {
  IMPORT_BACKUP_KEY,
  STORAGE_KEY,
  backupBeforeImport,
  loadProgress,
  saveProgress,
} from './storage.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import fixtureV2 from '../test-utils/fixtures/localStorage-v2.json';
import fixtureV4 from '../test-utils/fixtures/localStorage-v4.json';

const NOW = new Date(2026, 10, 10, 23, 30).getTime(); // 10 novembre 2026, 23 h 30, heure locale
const V4_DATA = JSON.parse(fixtureV4.localStorage[STORAGE_KEY]);

/** Progression v5 avec un peu de tout. */
function sampleProgress() {
  let p = recordItemAnswer(createEmptyProgress(), 'letters', 'ba', false, NOW);
  p = recordItemAnswer(p, 'words', 'min', true, NOW);
  return {
    ...p,
    notes: { 'letters:ba': { text: 'Je confonds avec tā’.', updatedAt: NOW } },
    versesRead: { '1-1': NOW },
    preferences: { playbackRate: 0.75 },
  };
}

describe('export', () => {
  it('nom de fichier daté du jour local', () => {
    expect(exportFileName(NOW)).toBe('progression-2026-11-10.json');
    expect(exportFileName(new Date(2027, 0, 5).getTime())).toBe('progression-2027-01-05.json');
  });

  it('en-tête reconnaissable et progression complète', () => {
    const progress = sampleProgress();
    const file = JSON.parse(serializeExport(progress, NOW));
    expect(file.format).toBe(EXPORT_FORMAT);
    expect(file.exportedAt).toBe(new Date(NOW).toISOString());
    expect(file.progress).toEqual(progress);
  });
});

describe('aller-retour export → import', () => {
  it('rend exactement la même progression (notes, erreurs et préférences comprises)', () => {
    const progress = sampleProgress();
    const result = parseImport(serializeExport(progress, NOW));
    expect(result).toEqual({
      ok: true,
      progress,
      fromVersion: PROGRESS_VERSION, // v6 : la progression d'exemple est au format actuel
      exportedAt: new Date(NOW).toISOString(),
    });
  });
});

describe('import d’anciennes versions', () => {
  it('fichier exporté contenant une v4 : migré en v5', () => {
    const text = JSON.stringify({ format: EXPORT_FORMAT, exportedAt: 'x', progress: V4_DATA });
    const result = parseImport(text);
    expect(result.ok).toBe(true);
    expect(result.fromVersion).toBe(4);
    expect(result.progress).toEqual(migrate(V4_DATA));
  });

  it('progression seule copiée du localStorage (v2 réelle) : acceptée et migrée', () => {
    const raw = fixtureV2.localStorage[STORAGE_KEY];
    const result = parseImport(raw);
    expect(result.ok).toBe(true);
    expect(result.fromVersion).toBe(2);
    expect(result.exportedAt).toBeNull();
    expect(result.progress.letters).toEqual(JSON.parse(raw).letters);
  });
});

describe('fichiers refusés', () => {
  it.each([
    ['texte quelconque', 'bonjour', IMPORT_ERRORS.notJson],
    ['JSON tronqué', '{"format":', IMPORT_ERRORS.notJson],
    ['tableau', '[]', IMPORT_ERRORS.notProgress],
    ['nombre', '42', IMPORT_ERRORS.notProgress],
    ['autre application', '{"format":"autre","progress":{"version":5}}', IMPORT_ERRORS.notProgress],
    ['objet sans version', '{"letters":{}}', IMPORT_ERRORS.notProgress],
    [
      'version plus récente',
      // v9 : la version « trop récente » suit la version actuelle.
      JSON.stringify({ format: EXPORT_FORMAT, progress: { version: PROGRESS_VERSION + 1 } }),
      IMPORT_ERRORS.tooRecent(PROGRESS_VERSION + 1),
    ],
    [
      'v5 abîmée',
      JSON.stringify({ format: EXPORT_FORMAT, progress: { ...createEmptyProgress(), notes: [] } }),
      IMPORT_ERRORS.damaged,
    ],
    ['v3 incomplète', '{"version":3,"letters":{}}', IMPORT_ERRORS.damaged],
  ])('%s', (_name, text, error) => {
    expect(parseImport(text)).toEqual({ ok: false, error });
  });

  it('fichier trop volumineux', () => {
    expect(parseImport(' '.repeat(MAX_IMPORT_BYTES + 1))).toEqual({
      ok: false,
      error: IMPORT_ERRORS.tooLarge,
    });
  });
});

describe('résumé avant confirmation', () => {
  it('compte les éléments de chaque partie', () => {
    expect(summarizeProgress(sampleProgress())).toEqual({
      letters: 1,
      harakat: 0,
      words: 1,
      grammar: 0,
      mistakes: 1,
      notes: 1,
      versesRead: 1,
    });
  });
});

describe('copie avant import', () => {
  it('garde la progression actuelle, puis la remplace à l’import suivant', () => {
    const storage = memoryStorage();
    saveProgress(sampleProgress(), storage);
    const first = storage.data[STORAGE_KEY];
    expect(backupBeforeImport(storage)).toBe(true);
    expect(storage.data[IMPORT_BACKUP_KEY]).toBe(first);

    saveProgress(createEmptyProgress(), storage);
    backupBeforeImport(storage);
    expect(storage.data[IMPORT_BACKUP_KEY]).toBe(JSON.stringify(createEmptyProgress()));
  });

  it('rien d’enregistré : pas de copie, mais l’import reste possible', () => {
    const storage = memoryStorage();
    expect(backupBeforeImport(storage)).toBe(true);
    expect(storage.data).toEqual({});
  });

  it('stockage indisponible : l’import doit être abandonné', () => {
    expect(backupBeforeImport(null)).toBe(false);
    const failing = {
      getItem: () => '{}',
      setItem: () => {
        throw new Error('plein');
      },
    };
    expect(backupBeforeImport(failing)).toBe(false);
  });

  it('une progression importée puis enregistrée se relit sans migration', () => {
    const storage = memoryStorage();
    const { progress } = parseImport(JSON.stringify(V4_DATA));
    saveProgress(progress, storage);
    expect(loadProgress(storage)).toEqual(progress);
  });
});
