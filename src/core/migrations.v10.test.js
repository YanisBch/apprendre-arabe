// Migration v9 → v10 (leçons terminées par jour, dans le journal d'activité), testée sur une
// sauvegarde v9 (fixtures/localStorage-v9.json) et sur toute la chaîne depuis v1.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIGRATIONS, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress, recordItemAnswer } from './progress.js';
import { STORAGE_KEY, loadProgress, migrationBackupKey, saveProgress } from './storage.js';
import { applyActivityDiff } from './activity.js';
import { currentStreak, recordLessonDone } from './streak.js';
import { findDamagedPart, parseImportDetailed, serializeExport } from './backup.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import fixtureV2 from '../test-utils/fixtures/localStorage-v2.json';
import fixtureV9 from '../test-utils/fixtures/localStorage-v9.json';

const V9_RAW = fixtureV9.localStorage[STORAGE_KEY];
const V9_DATA = JSON.parse(V9_RAW);
const KEPT = [
  'letters',
  'harakat',
  'words',
  'grammar',
  'sunMoon',
  'soundPairs',
  'irab',
  'verses',
  'pathway',
  'mistakes',
  'notes',
  'versesRead',
  'preferences',
  'wordHistory',
];

const at = (day, hour = 10) => new Date(2026, 10, day, hour).getTime();

let warn;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe('migration v9 → v10', () => {
  it('la version actuelle est au moins la v10', () => {
    expect(PROGRESS_VERSION).toBeGreaterThanOrEqual(10);
    expect(isValidProgress(createEmptyProgress())).toBe(true);
  });

  it('la sauvegarde v9 de test est au format v9, avec un journal et un historique', () => {
    expect(V9_DATA.version).toBe(9);
    expect(isValidProgress(V9_DATA)).toBe(true);
    expect(Object.keys(V9_DATA.activity).length).toBeGreaterThan(0);
    expect(Object.values(V9_DATA.activity).every((d) => !('lessons' in d))).toBe(true);
    expect(V9_DATA.wordHistory).toHaveProperty('words:min');
  });

  it('conserve tout à l’identique ; chaque jour du journal reçoit 0 leçon', () => {
    const v10 = MIGRATIONS[9](V9_DATA);
    for (const f of KEPT) expect(v10[f], f).toEqual(V9_DATA[f]);
    expect(v10.version).toBe(10);
    expect(Object.keys(v10.activity)).toEqual(Object.keys(V9_DATA.activity));
    for (const [day, d] of Object.entries(V9_DATA.activity)) {
      expect(v10.activity[day]).toEqual({ ...d, lessons: 0 });
    }
    expect(isValidProgress(v10)).toBe(true);
  });

  it('la série repart de zéro : aucune leçon n’est inventée', () => {
    const v10 = MIGRATIONS[9](V9_DATA);
    const lastDay = Object.keys(v10.activity).sort().at(-1);
    const [y, m, d] = lastDay.split('-').map(Number);
    const thatDay = new Date(y, m - 1, d, 20).getTime();
    expect(currentStreak(v10.activity, thatDay)).toEqual({ days: 0, doneToday: false });
    expect(currentStreak(recordLessonDone(v10, thatDay).activity, thatDay).days).toBe(1);
  });

  it('une v9 sans compte de leçons ne passe pas pour une v10', () => {
    expect(isValidProgress({ ...V9_DATA, version: 10 })).toBe(false);
    const broken = {
      ...createEmptyProgress(),
      activity: { '2026-11-13': { words: 0, verses: [], listeningMs: 0, lessons: -1 } },
    };
    expect(isValidProgress(broken)).toBe(false);
    expect(findDamagedPart(broken)).toBe('journal d’activité');
  });

  it('enchaîne v1 → v10, idempotente, sans modifier l’original', () => {
    const v1 = {
      version: 1,
      letters: { ba: { level: 1, dueAt: 10, correct: 4, wrong: 2, lastReviewedAt: 5 } },
    };
    expect(migrate(v1, 10)).toMatchObject({ version: 10, letters: v1.letters, activity: {} });
    const copy = structuredClone(V9_DATA);
    expect(migrate(migrate(V9_DATA))).toEqual(migrate(V9_DATA));
    expect(V9_DATA).toEqual(copy);
  });
});

describe('chargement et sauvegarde en v10', () => {
  it.each([
    ['v2 (copie réelle)', 2, fixtureV2.localStorage[STORAGE_KEY]],
    ['v9', 9, V9_RAW],
  ])('%s : migre sans rien perdre et garde une copie brute', (_name, version, raw) => {
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const before = JSON.parse(raw);
    const progress = loadProgress(storage);
    expect(progress.version).toBe(PROGRESS_VERSION);
    for (const c of ['letters', 'harakat', 'words', 'grammar'])
      expect(progress[c]).toEqual(before[c] ?? {});
    expect(progress.wordHistory).toEqual(before.wordHistory ?? {});
    expect(isValidProgress(progress)).toBe(true);
    expect(storage.data[migrationBackupKey(version)]).toBe(raw);
    expect(warn).not.toHaveBeenCalled();
  });

  it('v9 : réenregistrée en v10, elle est relue sans nouvelle migration', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V9_RAW });
    saveProgress(loadProgress(storage), storage);
    expect(loadProgress(storage).version).toBe(PROGRESS_VERSION); // v11 : version actuelle
    expect(Object.keys(storage.data).sort()).toEqual([migrationBackupKey(9), STORAGE_KEY].sort());
  });

  it('export puis import : les leçons du journal sont conservées', () => {
    const p = recordLessonDone(migrate(V9_DATA), at(13));
    const result = parseImportDetailed(serializeExport(p, at(13)));
    expect(result.ok).toBe(true);
    expect(result.progress.activity).toEqual(p.activity);
    expect(result.progress.activity['2026-11-13'].lessons).toBe(1);
  });

  it('un fichier exporté en v9 est importé et migré en v10', () => {
    const text = JSON.stringify({ format: 'apprendre-arabe/progression', progress: V9_DATA });
    const result = parseImportDetailed(text);
    expect(result).toMatchObject({ ok: true, fromVersion: 9 });
    expect(result.progress.wordHistory).toEqual(V9_DATA.wordHistory);
    expect(Object.values(result.progress.activity).every((d) => d.lessons === 0)).toBe(true);
  });
});

describe('journal en v10', () => {
  it('une réponse sur un mot crée le jour avec 0 leçon ; la leçon s’y ajoute ensuite', () => {
    const p0 = createEmptyProgress();
    const p1 = applyActivityDiff(p0, recordItemAnswer(p0, 'words', 'min', true, at(13)), at(13));
    expect(p1.activity['2026-11-13']).toEqual({ words: 1, verses: [], listeningMs: 0, lessons: 0 });
    const p2 = recordLessonDone(p1, at(13, 11));
    expect(p2.activity['2026-11-13']).toEqual({ words: 1, verses: [], listeningMs: 0, lessons: 1 });
    expect(isValidProgress(p2)).toBe(true);
  });
});
