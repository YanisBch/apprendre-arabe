// Migration v6 → v7 (collection « irab »), testée sur une sauvegarde v6
// (fixtures/localStorage-v6.json) et sur toute la chaîne depuis v1.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIGRATIONS, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress, recordItemAnswer } from './progress.js';
import { STORAGE_KEY, loadProgress, migrationBackupKey, saveProgress } from './storage.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import fixtureV2 from '../test-utils/fixtures/localStorage-v2.json';
import fixtureV5 from '../test-utils/fixtures/localStorage-v5.json';
import fixtureV6 from '../test-utils/fixtures/localStorage-v6.json';

const V6_RAW = fixtureV6.localStorage[STORAGE_KEY];
const V6_DATA = JSON.parse(V6_RAW);
const KEPT = [
  'letters',
  'harakat',
  'words',
  'grammar',
  'sunMoon',
  'soundPairs',
  'pathway',
  'mistakes',
  'notes',
  'versesRead',
  'preferences',
];

let warn;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe('migration v6 → v7', () => {
  it('la version actuelle est la v7 ou une version ultérieure', () => {
    // v8 : PROGRESS_VERSION est passé à 8 ; la migration v6 → v7 reste testée telle quelle.
    expect(PROGRESS_VERSION).toBeGreaterThanOrEqual(7);
    expect(isValidProgress(createEmptyProgress())).toBe(true);
  });

  it('la sauvegarde v6 de test est au format v6, avec des réponses v6', () => {
    expect(V6_DATA.version).toBe(6);
    expect(isValidProgress(V6_DATA)).toBe(true);
    expect(Object.keys(V6_DATA.sunMoon)).toEqual(['shin', 'qaf']);
    expect(V6_DATA.mistakes).toHaveProperty('soundPairs:sad-sin');
  });

  it('conserve tout à l’identique et ajoute la collection « irab » vide', () => {
    expect(MIGRATIONS[6](V6_DATA)).toEqual({
      ...Object.fromEntries(KEPT.map((f) => [f, V6_DATA[f]])),
      version: 7,
      irab: {},
    });
    expect(isValidProgress(MIGRATIONS[6](V6_DATA))).toBe(true);
  });

  it('une v6 sans « irab » ne passe pas pour une v7', () => {
    expect(isValidProgress({ ...V6_DATA, version: 7 })).toBe(false);
    expect(isValidProgress({ ...createEmptyProgress(), irab: [] })).toBe(false);
  });

  it('enchaîne v1 → v7, et v5 → v7, sans rien perdre', () => {
    const v1 = {
      version: 1,
      letters: { ba: { level: 1, dueAt: 10, correct: 4, wrong: 2, lastReviewedAt: 5 } },
    };
    expect(migrate(v1, 7)).toMatchObject({ version: 7, letters: v1.letters, irab: {} });
    const v5 = JSON.parse(fixtureV5.localStorage[STORAGE_KEY]);
    const migrated = migrate(v5, 7); // v8 : arrêt à la v7
    expect(migrated.version).toBe(7);
    expect(migrated.notes).toEqual(v5.notes);
    expect(isValidProgress(migrated)).toBe(true);
  });

  it('est idempotente et ne modifie pas les données d’origine', () => {
    const copy = structuredClone(V6_DATA);
    expect(migrate(migrate(V6_DATA))).toEqual(migrate(V6_DATA));
    expect(V6_DATA).toEqual(copy);
  });

  it('une erreur d’iʿrāb entre dans « revoir les erreurs »', () => {
    const p = recordItemAnswer(migrate(V6_DATA), 'irab', 'accord:mafoul', false, 42);
    expect(p.mistakes['irab:accord:mafoul']).toEqual({ since: 42, streak: 0 });
    expect(p.mistakes).toMatchObject(V6_DATA.mistakes);
  });
});

describe('chargement des anciennes sauvegardes en v7', () => {
  it.each([
    ['v2 (copie réelle)', 2, fixtureV2.localStorage[STORAGE_KEY]],
    ['v5', 5, fixtureV5.localStorage[STORAGE_KEY]],
    ['v6', 6, V6_RAW],
  ])('%s : migre sans rien perdre et garde une copie brute', (_name, version, raw) => {
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const before = JSON.parse(raw);
    const progress = loadProgress(storage);
    expect(progress.version).toBe(PROGRESS_VERSION); // v8 : jusqu'à la version actuelle
    for (const c of ['letters', 'harakat', 'words', 'grammar'])
      expect(progress[c]).toEqual(before[c] ?? {});
    expect(progress.irab).toEqual({});
    expect(storage.data[migrationBackupKey(version)]).toBe(raw);
    expect(warn).not.toHaveBeenCalled();
  });

  it('v6 : réenregistrée en v7, elle est relue sans nouvelle migration', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V6_RAW });
    saveProgress(loadProgress(storage), storage);
    expect(loadProgress(storage)).toMatchObject({
      version: PROGRESS_VERSION,
      sunMoon: V6_DATA.sunMoon,
    });
    expect(Object.keys(storage.data).sort()).toEqual([migrationBackupKey(6), STORAGE_KEY].sort());
  });
});
