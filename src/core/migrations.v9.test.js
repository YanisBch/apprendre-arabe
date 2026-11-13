// Migration v8 → v9 (historique des réponses par mot, état de maîtrise), testée sur une
// sauvegarde v8 (fixtures/localStorage-v8.json) et sur toute la chaîne depuis v1 ; et
// enregistrement des réponses et auto-évaluations dans l'historique.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIGRATIONS, isValidProgress, migrate } from './migrations.js';
import {
  PROGRESS_VERSION,
  createEmptyProgress,
  markItemSeen,
  recordItemAnswer,
  recordSelfAssessment,
} from './progress.js';
import { STORAGE_KEY, loadProgress, migrationBackupKey, saveProgress } from './storage.js';
import { applyActivityDiff } from './activity.js';
import { quranWordKey, vocabularyKey, wordMasteryStatus } from './wordMastery.js';
import { findDamagedPart, parseImportDetailed, serializeExport } from './backup.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import fixtureV2 from '../test-utils/fixtures/localStorage-v2.json';
import fixtureV8 from '../test-utils/fixtures/localStorage-v8.json';

const V8_RAW = fixtureV8.localStorage[STORAGE_KEY];
const V8_DATA = JSON.parse(V8_RAW);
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
  'activity',
];

/** Instant local : jour de novembre 2026, heure. */
const at = (day, hour = 10) => new Date(2026, 10, day, hour).getTime();

let warn;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe('migration v8 → v9', () => {
  it('la version actuelle est au moins la v9', () => {
    expect(PROGRESS_VERSION).toBeGreaterThanOrEqual(9);
    expect(isValidProgress(createEmptyProgress())).toBe(true);
  });

  it('la sauvegarde v8 de test est au format v8, avec des mots, un verset et des préférences', () => {
    expect(V8_DATA.version).toBe(8);
    expect(isValidProgress(V8_DATA)).toBe(true);
    expect(Object.keys(V8_DATA.words).length).toBeGreaterThan(0);
    expect(V8_DATA.verses).toHaveProperty('1-3');
    expect(V8_DATA.preferences).toMatchObject({ theme: 'dark', arabicScale: 1.3 });
  });

  it('conserve tout à l’identique et ajoute un historique vide', () => {
    const v9 = MIGRATIONS[8](V8_DATA);
    for (const f of KEPT) expect(v9[f], f).toEqual(V8_DATA[f]);
    expect(v9.version).toBe(9);
    expect(v9.wordHistory).toEqual({});
    expect(isValidProgress(v9)).toBe(true);
  });

  it('les mots déjà découverts apparaissent « en cours », jamais « maîtrisés »', () => {
    const v9 = MIGRATIONS[8](V8_DATA);
    for (const id of Object.keys(V8_DATA.words)) {
      expect(wordMasteryStatus(v9, vocabularyKey(id)), id).toBe('learning');
    }
  });

  it('une v8 sans historique ne passe pas pour une v9 ; un historique abîmé est refusé', () => {
    expect(isValidProgress({ ...V8_DATA, version: 9 })).toBe(false);
    const broken = { ...createEmptyProgress(), wordHistory: { 'words:min': [{ at: 'x' }] } };
    expect(isValidProgress(broken)).toBe(false);
    expect(findDamagedPart(broken)).toBe('historique des mots (maîtrise)');
  });

  it('enchaîne v1 → v9, idempotente, sans modifier l’original', () => {
    const v1 = {
      version: 1,
      letters: { ba: { level: 1, dueAt: 10, correct: 4, wrong: 2, lastReviewedAt: 5 } },
    };
    expect(migrate(v1, 9)).toMatchObject({ version: 9, letters: v1.letters, wordHistory: {} });
    const copy = structuredClone(V8_DATA);
    expect(migrate(migrate(V8_DATA))).toEqual(migrate(V8_DATA));
    expect(V8_DATA).toEqual(copy);
  });
});

describe('chargement et sauvegarde en v9', () => {
  it.each([
    ['v2 (copie réelle)', 2, fixtureV2.localStorage[STORAGE_KEY]],
    ['v8', 8, V8_RAW],
  ])('%s : migre sans rien perdre et garde une copie brute', (_name, version, raw) => {
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const before = JSON.parse(raw);
    const progress = loadProgress(storage);
    expect(progress.version).toBe(PROGRESS_VERSION);
    for (const c of ['letters', 'harakat', 'words', 'grammar'])
      expect(progress[c]).toEqual(before[c] ?? {});
    expect(progress.wordHistory).toEqual({});
    expect(storage.data[migrationBackupKey(version)]).toBe(raw);
    expect(warn).not.toHaveBeenCalled();
  });

  it('v8 : réenregistrée au format actuel, elle est relue sans nouvelle migration', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V8_RAW });
    saveProgress(loadProgress(storage), storage);
    expect(loadProgress(storage).version).toBe(PROGRESS_VERSION); // v10 : version actuelle
    expect(Object.keys(storage.data).sort()).toEqual([migrationBackupKey(8), STORAGE_KEY].sort());
  });

  it('export puis import : l’historique est conservé', () => {
    let p = recordItemAnswer(createEmptyProgress(), 'words', 'min', true, at(10));
    p = recordSelfAssessment(p, quranWordKey('1-4', 2), true, at(11));
    const result = parseImportDetailed(serializeExport(p, at(12)));
    expect(result.ok).toBe(true);
    expect(result.progress.wordHistory).toEqual(p.wordHistory);
  });

  it('un fichier exporté en v8 est importé et migré en v9', () => {
    const text = JSON.stringify({ format: 'apprendre-arabe/progression', progress: V8_DATA });
    const result = parseImportDetailed(text);
    expect(result).toMatchObject({ ok: true, fromVersion: 8 });
    expect(result.progress.wordHistory).toEqual({});
    expect(result.progress.verses).toEqual(V8_DATA.verses);
  });
});

describe('historique des réponses (recordItemAnswer)', () => {
  it('une réponse sur un mot est ajoutée à son historique, avec sa date', () => {
    let p = recordItemAnswer(createEmptyProgress(), 'words', 'min', true, at(10));
    p = recordItemAnswer(p, 'words', 'min', false, at(11));
    expect(p.wordHistory['words:min']).toEqual([
      { at: at(10), ok: true },
      { at: at(11), ok: false },
    ]);
  });

  it('les autres collections n’ont pas d’historique', () => {
    const p = recordItemAnswer(createEmptyProgress(), 'letters', 'ba', true, at(10));
    expect(p.wordHistory).toEqual({});
  });

  it('accepte une progression d’avant la v9 (sans historique)', () => {
    const old = createEmptyProgress();
    delete old.wordHistory;
    const p = recordItemAnswer(old, 'words', 'min', true, at(10));
    expect(p.wordHistory).toEqual({ 'words:min': [{ at: at(10), ok: true }] });
  });

  it('3 bonnes réponses le même jour : en cours ; le lendemain : maîtrisé', () => {
    let p = createEmptyProgress();
    for (const hour of [9, 10, 11]) p = recordItemAnswer(p, 'words', 'min', true, at(10, hour));
    expect(wordMasteryStatus(p, 'words:min')).toBe('learning');
    p = recordItemAnswer(p, 'words', 'min', true, at(11));
    expect(wordMasteryStatus(p, 'words:min')).toBe('mastered');
    p = recordItemAnswer(p, 'words', 'min', false, at(12));
    expect(wordMasteryStatus(p, 'words:min')).toBe('learning');
  });
});

describe('auto-évaluation (recordSelfAssessment)', () => {
  it('« Je le connais » : maîtrisé ; « pas encore » : en cours', () => {
    const seen = markItemSeen(createEmptyProgress(), 'words', 'min', at(10));
    const knownP = recordSelfAssessment(seen, 'words:min', true, at(10));
    expect(wordMasteryStatus(knownP, 'words:min')).toBe('mastered');
    const back = recordSelfAssessment(knownP, 'words:min', false, at(11));
    expect(wordMasteryStatus(back, 'words:min')).toBe('learning');
    expect(back.wordHistory['words:min']).toEqual([
      { at: at(10), self: 'known' },
      { at: at(11), self: 'unknown' },
    ]);
  });

  it('ne change ni la répétition espacée, ni les éléments à revoir, ni le journal', () => {
    const p = recordItemAnswer(createEmptyProgress(), 'words', 'min', false, at(10));
    const next = recordSelfAssessment(p, 'words:min', true, at(11));
    expect(next.words).toBe(p.words);
    expect(next.mistakes).toBe(p.mistakes);
    expect(applyActivityDiff(p, next, at(11)).activity).toEqual(p.activity);
  });

  it('un mot jamais vu déclaré connu est maîtrisé, sans entrer dans les révisions', () => {
    const p = recordSelfAssessment(createEmptyProgress(), 'words:qul', true, at(10));
    expect(wordMasteryStatus(p, 'words:qul')).toBe('mastered');
    expect(p.words).toEqual({});
  });
});
