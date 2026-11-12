// Migration v4 → v5 (éléments à revoir, notes, versets lus, préférences), testée sur des
// sauvegardes de chaque ancienne version : v1 (exemple), v2 (copie réelle du navigateur),
// v3 et v4 (construites à partir du format du code) et, si elle est fournie, une copie réelle
// du navigateur en v4 (fixtures/localStorage-v4-reel.json).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIGRATIONS, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress } from './progress.js';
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

// Copie réelle facultative : le test correspondant est sauté tant qu'elle n'existe pas.
const realV4 = Object.values(
  import.meta.glob('../test-utils/fixtures/localStorage-v4-reel.json', {
    eager: true,
    import: 'default',
  }),
)[0];

const V1_RAW = JSON.stringify({
  version: 1,
  letters: { ba: { level: 1, dueAt: 10, correct: 4, wrong: 2, lastReviewedAt: 5 } },
});
const V2_RAW = fixtureV2.localStorage[STORAGE_KEY];
const V3_RAW = fixtureV3.localStorage[STORAGE_KEY];
const V4_RAW = fixtureV4.localStorage[STORAGE_KEY];
const V4_DATA = JSON.parse(V4_RAW);
const V5_EMPTY_FIELDS = { notes: {}, versesRead: {}, preferences: { playbackRate: 1 } };

let warn;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe('migration v4 → v5', () => {
  it('la version actuelle est la v5 ou une version ultérieure', () => {
    // v6 : PROGRESS_VERSION est passé à 6 ; la migration v4 → v5 reste testée telle quelle.
    expect(PROGRESS_VERSION).toBeGreaterThanOrEqual(5);
    expect(isValidProgress(createEmptyProgress())).toBe(true);
  });

  it('la sauvegarde v4 de test est bien au format v4', () => {
    expect(V4_DATA.version).toBe(4);
    expect(isValidProgress(V4_DATA)).toBe(true);
  });

  it('conserve tout à l’identique et ajoute les champs de la v5', () => {
    expect(MIGRATIONS[4](V4_DATA)).toEqual({
      version: 5,
      letters: V4_DATA.letters,
      harakat: V4_DATA.harakat,
      words: V4_DATA.words,
      grammar: V4_DATA.grammar,
      pathway: V4_DATA.pathway,
      mistakes: {
        'harakat:fathatan': { since: V4_DATA.harakat.fathatan.lastReviewedAt, streak: 0 },
        'harakat:kasratan': { since: V4_DATA.harakat.kasratan.lastReviewedAt, streak: 0 },
        'words:min': { since: V4_DATA.words.min.lastReviewedAt, streak: 0 },
      },
      ...V5_EMPTY_FIELDS,
    });
  });

  it('la grammaire ratée n’entre pas dans « revoir les erreurs »', () => {
    expect(V4_DATA.grammar.article_sun).toMatchObject({ level: 1, wrong: 2 });
    expect(MIGRATIONS[4](V4_DATA).mistakes).not.toHaveProperty('grammar:article_sun');
  });

  it('enchaîne v1 → v5 et retrouve les erreurs de la v1', () => {
    // v6 : `migrate(…, 5)` s'arrête à la v5, dont le format est vérifié ici.
    expect(migrate(JSON.parse(V1_RAW), 5)).toEqual({
      version: 5,
      letters: JSON.parse(V1_RAW).letters,
      harakat: {},
      words: {},
      grammar: {},
      pathway: { acquired: {}, placement: null },
      mistakes: { 'letters:ba': { since: 5, streak: 0 } },
      ...V5_EMPTY_FIELDS,
    });
  });

  it('est idempotente et ne modifie pas les données d’origine', () => {
    const copy = structuredClone(V4_DATA);
    expect(migrate(migrate(V4_DATA))).toEqual(migrate(V4_DATA));
    expect(V4_DATA).toEqual(copy);
  });

  it.each([
    ['liste des erreurs', { mistakes: { ba: { since: 1, streak: 0 } } }],
    ['notes', { notes: { 'letters:ba': { text: 42, updatedAt: 1 } } }],
    ['versets lus', { versesRead: { '1-1': 'hier' } }],
    ['vitesse inconnue', { preferences: { playbackRate: 2 } }],
    ['préférences absentes', { preferences: undefined }],
  ])('refuse une v5 abîmée (%s)', (_name, patch) => {
    expect(isValidProgress({ ...createEmptyProgress(), ...patch })).toBe(false);
  });
});

describe('chargement des anciennes sauvegardes en v5', () => {
  it.each([
    ['v1', 1, V1_RAW],
    ['v2 (copie réelle)', 2, V2_RAW],
    ['v3', 3, V3_RAW],
    ['v4', 4, V4_RAW],
  ])('%s : migre sans rien perdre et garde une copie brute', (_name, version, raw) => {
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const before = JSON.parse(raw);
    const progress = loadProgress(storage);
    expect(progress.version).toBe(PROGRESS_VERSION); // v6 : jusqu'à la version actuelle
    for (const c of ['letters', 'harakat', 'words', 'grammar']) {
      expect(progress[c]).toEqual(before[c] ?? {});
    }
    expect(progress.pathway).toEqual(before.pathway ?? { acquired: {}, placement: null });
    expect(isValidProgress(progress)).toBe(true);
    expect(storage.data[migrationBackupKey(version)]).toBe(raw);
    expect(warn).not.toHaveBeenCalled();
  });

  it('v4 : réenregistrée en v5, elle est relue sans nouvelle migration', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V4_RAW });
    saveProgress(loadProgress(storage), storage);
    const reloaded = loadProgress(storage);
    expect(reloaded.version).toBe(PROGRESS_VERSION);
    expect(Object.keys(storage.data).sort()).toEqual([migrationBackupKey(4), STORAGE_KEY].sort());
  });

  it('une v5 abîmée est traitée comme illisible, copie conservée', () => {
    const broken = JSON.stringify({ ...createEmptyProgress(), notes: [] });
    const storage = memoryStorage({ [STORAGE_KEY]: broken });
    expect(loadProgress(storage)).toEqual(createEmptyProgress());
    expect(storage.data[UNREADABLE_BACKUP_KEY]).toBe(broken);
    expect(warn).toHaveBeenCalledOnce();
  });

  it.skipIf(!realV4)('v4 (copie réelle du navigateur) : migre sans rien perdre', () => {
    const raw = realV4.localStorage[STORAGE_KEY];
    const before = JSON.parse(raw);
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const progress = loadProgress(storage);
    expect(before.version).toBe(4);
    expect(progress.version).toBe(PROGRESS_VERSION);
    for (const c of ['letters', 'harakat', 'words', 'grammar', 'pathway']) {
      expect(progress[c]).toEqual(before[c]);
    }
    expect(storage.data[migrationBackupKey(4)]).toBe(raw);
    expect(warn).not.toHaveBeenCalled();
  });
});
