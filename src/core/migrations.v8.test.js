// Migration v7 → v8 (collection « verses », journal d'activité), testée sur une sauvegarde v7
// (fixtures/localStorage-v7.json) et sur toute la chaîne depuis v1.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIGRATIONS, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress } from './progress.js';
import { REVIEW_INTERVALS_MS } from './spacedRepetition.js';
import { STORAGE_KEY, loadProgress, migrationBackupKey, saveProgress } from './storage.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import fixtureV2 from '../test-utils/fixtures/localStorage-v2.json';
import fixtureV7 from '../test-utils/fixtures/localStorage-v7.json';
import { initialActivity } from './activity.js';

const V7_RAW = fixtureV7.localStorage[STORAGE_KEY];
const V7_DATA = JSON.parse(V7_RAW);
const KEPT = [
  'letters',
  'harakat',
  'words',
  'grammar',
  'sunMoon',
  'soundPairs',
  'irab',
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

describe('migration v7 → v8', () => {
  it('la version actuelle est au moins la v8', () => {
    // v9 : PROGRESS_VERSION est passé à 9 ; la migration v7 → v8 reste testée telle quelle.
    expect(PROGRESS_VERSION).toBeGreaterThanOrEqual(8);
    expect(isValidProgress(createEmptyProgress())).toBe(true);
  });

  it('la sauvegarde v7 de test est au format v7, avec des versets lus et une erreur d’iʿrāb', () => {
    expect(V7_DATA.version).toBe(7);
    expect(isValidProgress(V7_DATA)).toBe(true);
    expect(Object.keys(V7_DATA.versesRead)).toEqual(['1-1', '1-2']);
    expect(V7_DATA.mistakes).toHaveProperty('irab:accord:mafoul');
  });

  it('conserve tout à l’identique, ajoute « verses » et le journal', () => {
    const v8 = MIGRATIONS[7](V7_DATA);
    for (const f of KEPT) expect(v8[f], f).toEqual(V7_DATA[f]);
    expect(v8.version).toBe(8);
    expect(isValidProgress(v8)).toBe(true);
  });

  it('un verset lu entre au carnet comme lu une fois, à sa date', () => {
    const at = V7_DATA.versesRead['1-2'];
    expect(MIGRATIONS[7](V7_DATA).verses['1-2']).toEqual({
      level: 1,
      dueAt: at + REVIEW_INTERVALS_MS[1],
      correct: 1,
      wrong: 0,
      lastReviewedAt: at,
    });
  });

  it('le journal est reconstitué à partir des dates enregistrées', () => {
    const { activity } = MIGRATIONS[7](V7_DATA);
    expect(activity).toEqual(initialActivity(V7_DATA));
    const days = Object.values(activity);
    expect(days.reduce((n, d) => n + d.words, 0)).toBe(Object.keys(V7_DATA.words).length);
    expect(new Set(days.flatMap((d) => d.verses))).toEqual(new Set(['1-1', '1-2']));
  });

  it('une v7 sans « verses » ni journal ne passe pas pour une v8', () => {
    expect(isValidProgress({ ...V7_DATA, version: 8 })).toBe(false);
    expect(isValidProgress({ ...createEmptyProgress(), activity: { x: 1 } })).toBe(false);
  });

  it('enchaîne v1 → v8, idempotente, sans modifier l’original', () => {
    const v1 = {
      version: 1,
      letters: { ba: { level: 1, dueAt: 10, correct: 4, wrong: 2, lastReviewedAt: 5 } },
    };
    expect(migrate(v1, 8)).toMatchObject({
      version: 8,
      letters: v1.letters,
      verses: {},
      activity: {},
    });
    const copy = structuredClone(V7_DATA);
    expect(migrate(migrate(V7_DATA))).toEqual(migrate(V7_DATA));
    expect(V7_DATA).toEqual(copy);
  });
});

describe('chargement des anciennes sauvegardes (v8 et suivantes)', () => {
  it.each([
    ['v2 (copie réelle)', 2, fixtureV2.localStorage[STORAGE_KEY]],
    ['v7', 7, V7_RAW],
  ])('%s : migre sans rien perdre et garde une copie brute', (_name, version, raw) => {
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const before = JSON.parse(raw);
    const progress = loadProgress(storage);
    expect(progress.version).toBe(PROGRESS_VERSION); // v9 : jusqu'à la version actuelle
    for (const c of ['letters', 'harakat', 'words', 'grammar'])
      expect(progress[c]).toEqual(before[c] ?? {});
    expect(isValidProgress(progress)).toBe(true);
    expect(storage.data[migrationBackupKey(version)]).toBe(raw);
    expect(warn).not.toHaveBeenCalled();
  });

  it('v7 : réenregistrée au format actuel, elle est relue sans nouvelle migration', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V7_RAW });
    saveProgress(loadProgress(storage), storage);
    expect(loadProgress(storage).version).toBe(PROGRESS_VERSION);
    expect(Object.keys(storage.data).sort()).toEqual([migrationBackupKey(7), STORAGE_KEY].sort());
  });
});
