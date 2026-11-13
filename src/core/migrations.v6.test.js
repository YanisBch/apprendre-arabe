// Migration v5 → v6 (collections « sunMoon » et « soundPairs »), testée sur une sauvegarde v5
// (fixtures/localStorage-v5.json) et sur toute la chaîne depuis v1.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIGRATIONS, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress, recordItemAnswer } from './progress.js';
import {
  STORAGE_KEY,
  UNREADABLE_BACKUP_KEY,
  loadProgress,
  migrationBackupKey,
  saveProgress,
} from './storage.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import fixtureV2 from '../test-utils/fixtures/localStorage-v2.json';
import fixtureV3 from '../test-utils/fixtures/localStorage-v3.json';
import fixtureV4 from '../test-utils/fixtures/localStorage-v4.json';
import fixtureV5 from '../test-utils/fixtures/localStorage-v5.json';

const V1_RAW = JSON.stringify({
  version: 1,
  letters: { ba: { level: 1, dueAt: 10, correct: 4, wrong: 2, lastReviewedAt: 5 } },
});
const V5_RAW = fixtureV5.localStorage[STORAGE_KEY];
const V5_DATA = JSON.parse(V5_RAW);
const NOW = 1_800_000_000_000;

/** Champs conservés tels quels par la migration v5 → v6. */
const KEPT_FIELDS = [
  'letters',
  'harakat',
  'words',
  'grammar',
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

describe('migration v5 → v6', () => {
  it('la version actuelle est la v6 ou une version ultérieure', () => {
    // v7 : PROGRESS_VERSION est passé à 7 ; la migration v5 → v6 reste testée telle quelle.
    expect(PROGRESS_VERSION).toBeGreaterThanOrEqual(6);
    expect(isValidProgress(createEmptyProgress())).toBe(true);
  });

  it('la sauvegarde v5 de test est bien au format v5, avec notes, erreurs et préférences', () => {
    expect(V5_DATA.version).toBe(5);
    expect(isValidProgress(V5_DATA)).toBe(true);
    expect(Object.keys(V5_DATA.mistakes)).toHaveLength(3);
    expect(Object.keys(V5_DATA.notes)).toHaveLength(2);
    expect(V5_DATA.preferences.playbackRate).toBe(0.75);
  });

  it('conserve tout à l’identique et ajoute deux collections vides', () => {
    expect(MIGRATIONS[5](V5_DATA)).toEqual({
      ...Object.fromEntries(KEPT_FIELDS.map((f) => [f, V5_DATA[f]])),
      version: 6,
      sunMoon: {},
      soundPairs: {},
    });
  });

  it('le résultat est une v6 valide', () => {
    // v7 : validé avec le format v6 (ses collections), pas avec celui de la version actuelle.
    expect(isValidProgress(MIGRATIONS[5](V5_DATA))).toBe(true);
  });

  it('une v5 sans les nouvelles collections ne passe pas pour une v6', () => {
    expect(isValidProgress({ ...V5_DATA, version: 6 })).toBe(false);
  });

  it('enchaîne v1 → v6 sans rien perdre', () => {
    const migrated = migrate(JSON.parse(V1_RAW), 6); // v7 : arrêt à la v6
    expect(migrated.version).toBe(6);
    expect(migrated.letters).toEqual(JSON.parse(V1_RAW).letters);
    expect(migrated.mistakes).toEqual({ 'letters:ba': { since: 5, streak: 0 } });
    expect(migrated.sunMoon).toEqual({});
    expect(migrated.soundPairs).toEqual({});
    expect(isValidProgress(migrated)).toBe(true);
  });

  it('migrate(…, 5) s’arrête à la v5', () => {
    expect(migrate(JSON.parse(V1_RAW), 5).version).toBe(5);
  });

  it('est idempotente et ne modifie pas les données d’origine', () => {
    const copy = structuredClone(V5_DATA);
    expect(migrate(migrate(V5_DATA))).toEqual(migrate(V5_DATA));
    expect(V5_DATA).toEqual(copy);
  });

  it.each([
    ['sunMoon absent', { sunMoon: undefined }],
    ['soundPairs en tableau', { soundPairs: [] }],
  ])('refuse une v6 abîmée (%s)', (_name, patch) => {
    expect(isValidProgress({ ...createEmptyProgress(), ...patch })).toBe(false);
  });

  it('les nouvelles collections entrent dans « revoir les erreurs »', () => {
    let progress = migrate(V5_DATA, 6);
    progress = recordItemAnswer(progress, 'sunMoon', 'sad', false, NOW);
    progress = recordItemAnswer(progress, 'soundPairs', 'sad-sin', false, NOW);
    expect(progress.mistakes).toMatchObject({
      'sunMoon:sad': { since: NOW, streak: 0 },
      'soundPairs:sad-sin': { since: NOW, streak: 0 },
    });
    // Les erreurs de la v5 sont toujours là.
    expect(progress.mistakes).toMatchObject(V5_DATA.mistakes);
  });
});

describe('chargement des anciennes sauvegardes en v6', () => {
  it.each([
    ['v1', 1, V1_RAW],
    ['v2 (copie réelle)', 2, fixtureV2.localStorage[STORAGE_KEY]],
    ['v3', 3, fixtureV3.localStorage[STORAGE_KEY]],
    ['v4', 4, fixtureV4.localStorage[STORAGE_KEY]],
    ['v5', 5, V5_RAW],
  ])('%s : migre sans rien perdre et garde une copie brute', (_name, version, raw) => {
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const before = JSON.parse(raw);
    const progress = loadProgress(storage);
    expect(progress.version).toBe(PROGRESS_VERSION); // v7 : jusqu'à la version actuelle
    for (const c of ['letters', 'harakat', 'words', 'grammar']) {
      expect(progress[c]).toEqual(before[c] ?? {});
    }
    expect(progress.sunMoon).toEqual({});
    expect(progress.soundPairs).toEqual({});
    expect(isValidProgress(progress)).toBe(true);
    expect(storage.data[migrationBackupKey(version)]).toBe(raw);
    expect(warn).not.toHaveBeenCalled();
  });

  it('v5 : notes, versets lus, erreurs et préférences sont conservés', () => {
    const progress = loadProgress(memoryStorage({ [STORAGE_KEY]: V5_RAW }));
    for (const f of KEPT_FIELDS) expect(progress[f]).toEqual(V5_DATA[f]);
  });

  it('v5 : réenregistrée en v6, elle est relue sans nouvelle migration', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V5_RAW });
    saveProgress(loadProgress(storage), storage);
    expect(loadProgress(storage).version).toBe(PROGRESS_VERSION);
    expect(Object.keys(storage.data).sort()).toEqual([migrationBackupKey(5), STORAGE_KEY].sort());
  });

  it('une v6 abîmée est traitée comme illisible, copie conservée', () => {
    const broken = JSON.stringify({ ...createEmptyProgress(), sunMoon: 'oups' });
    const storage = memoryStorage({ [STORAGE_KEY]: broken });
    expect(loadProgress(storage)).toEqual(createEmptyProgress());
    expect(storage.data[UNREADABLE_BACKUP_KEY]).toBe(broken);
  });
});
