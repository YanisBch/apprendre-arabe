// Migration v3 → v4 (suivi du parcours), testée sur des sauvegardes de chaque ancienne version :
// v1 (exemple), v2 (copie réelle du navigateur) et v3 (construite à partir du format du code).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIGRATIONS, isValidPathway, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress } from './progress.js';
import {
  STORAGE_KEY,
  UNREADABLE_BACKUP_KEY,
  loadProgress,
  migrationBackupKey,
  saveProgress,
} from './storage.js';
import { STEP_STATUS, computeStepViews, recordAcquisitions } from './pathway.js';
import { steps } from '../content/parcours.js';
import { memoryStorage } from '../test-utils/memoryStorage.js';
import fixtureV2 from '../test-utils/fixtures/localStorage-v2.json';
import fixtureV3 from '../test-utils/fixtures/localStorage-v3.json';

const V2_RAW = fixtureV2.localStorage[STORAGE_KEY];
const V3_RAW = fixtureV3.localStorage[STORAGE_KEY];
const V3_DATA = JSON.parse(V3_RAW);
const V1_RAW = JSON.stringify({
  version: 1,
  letters: { ba: { level: 4, dueAt: 10, correct: 4, wrong: 0, lastReviewedAt: 5 } },
});
const NOW = 1_794_300_000_000;
const EMPTY_PATHWAY = { acquired: {}, placement: null };

// Les cas de données illisibles écrivent un avertissement en console : on le capture.
let warn;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe('migration v3 → v4', () => {
  // v5 : la version actuelle est au moins la v4 (voir migrations.v5.test.js).
  it('la version actuelle est au moins la v4', () => {
    expect(PROGRESS_VERSION).toBeGreaterThanOrEqual(4);
    expect(isValidProgress(createEmptyProgress())).toBe(true);
  });

  it('la sauvegarde v3 de test est bien au format v3', () => {
    expect(V3_DATA.version).toBe(3);
    expect(isValidProgress(V3_DATA)).toBe(true);
  });

  it('l’étape v3 → v4 conserve tout à l’identique et ajoute le suivi du parcours', () => {
    expect(MIGRATIONS[3](V3_DATA)).toEqual({
      version: 4,
      letters: V3_DATA.letters,
      harakat: V3_DATA.harakat,
      words: V3_DATA.words,
      grammar: V3_DATA.grammar,
      pathway: EMPTY_PATHWAY,
    });
  });

  it('refuse une v4 sans suivi du parcours, ou avec un suivi mal formé', () => {
    const withoutPathway = { ...createEmptyProgress(), pathway: undefined };
    expect(isValidProgress(withoutPathway)).toBe(false);
    expect(isValidPathway({ acquired: [], placement: null })).toBe(false);
    expect(isValidPathway({ acquired: { lettres: 'hier' }, placement: null })).toBe(false);
    expect(isValidPathway({ acquired: {}, placement: { status: 'peut-être' } })).toBe(false);
    expect(
      isValidPathway({
        acquired: { lettres: 1 },
        placement: { status: 'done', at: 1, validated: [] },
      }),
    ).toBe(true);
  });

  // v5 : migrate() va désormais jusqu'à la v5 ; on enchaîne ici les étapes jusqu'à la v4.
  it('enchaîne v1 → v2 → v3 → v4', () => {
    const migrated = MIGRATIONS[3](MIGRATIONS[2](MIGRATIONS[1](JSON.parse(V1_RAW))));
    expect(migrated).toEqual({
      version: 4,
      letters: JSON.parse(V1_RAW).letters,
      harakat: {},
      words: {},
      grammar: {},
      pathway: EMPTY_PATHWAY,
    });
  });

  it('est idempotente : migrer deux fois donne le même résultat', () => {
    expect(migrate(migrate(V3_DATA))).toEqual(migrate(V3_DATA));
  });

  it('ne modifie pas les données d’origine', () => {
    const copy = structuredClone(V3_DATA);
    migrate(V3_DATA);
    expect(V3_DATA).toEqual(copy);
  });
});

describe('chargement des anciennes sauvegardes', () => {
  it.each([
    ['v1', 1, V1_RAW],
    ['v2 (copie réelle)', 2, V2_RAW],
    ['v3', 3, V3_RAW],
  ])('%s : migre sans rien perdre et garde une copie brute', (_name, version, raw) => {
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    const progress = loadProgress(storage);
    const before = JSON.parse(raw);
    expect(progress.version).toBe(PROGRESS_VERSION);
    expect(progress.letters).toEqual(before.letters);
    expect(progress.harakat).toEqual(before.harakat ?? {});
    expect(progress.words).toEqual(before.words ?? {});
    expect(progress.grammar).toEqual(before.grammar ?? {});
    expect(progress.pathway).toEqual(EMPTY_PATHWAY);
    expect(storage.data[migrationBackupKey(version)]).toBe(raw);
    expect(warn).not.toHaveBeenCalled();
  });

  it('v3 : ce qui était su reste su (lettres acquises, harakāt en cours)', () => {
    const progress = recordAcquisitions(
      loadProgress(memoryStorage({ [STORAGE_KEY]: V3_RAW })),
      steps,
      NOW,
    );
    const status = Object.fromEntries(
      computeStepViews(progress, steps, NOW).map((v) => [v.step.id, v.status]),
    );
    expect(status).toEqual({
      lettres: STEP_STATUS.ACQUIRED,
      voyelles: STEP_STATUS.IN_PROGRESS,
      mots: STEP_STATUS.LOCKED,
      regles: STEP_STATUS.LOCKED,
      grammaire: STEP_STATUS.LOCKED,
      mots_coran: STEP_STATUS.LOCKED,
      versets: STEP_STATUS.SOON,
    });
    expect(progress.pathway.acquired).toEqual({ lettres: NOW });
  });

  it('v3 : réenregistrée en v4, elle est relue sans nouvelle migration', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: V3_RAW });
    const progress = recordAcquisitions(loadProgress(storage), steps, NOW);
    saveProgress(progress, storage);
    const reloaded = loadProgress(storage);
    expect(reloaded).toEqual(progress);
    expect(Object.keys(storage.data).sort()).toEqual([migrationBackupKey(3), STORAGE_KEY].sort());
  });
});

describe('cas limites', () => {
  it('sauvegarde vide : progression vide, rien d’écrit, aucun avertissement', () => {
    const storage = memoryStorage();
    expect(loadProgress(storage)).toEqual(createEmptyProgress());
    expect(storage.data).toEqual({});
    expect(warn).not.toHaveBeenCalled();
  });

  it('sauvegarde corrompue : copie conservée, avertissement, progression vide', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: '{"version":3,"letters":' });
    expect(loadProgress(storage)).toEqual(createEmptyProgress());
    expect(storage.data[UNREADABLE_BACKUP_KEY]).toBe('{"version":3,"letters":');
    expect(warn).toHaveBeenCalledOnce();
  });

  it('v4 au suivi de parcours abîmé : traitée comme illisible, copie conservée', () => {
    const broken = JSON.stringify({ ...createEmptyProgress(), pathway: { acquired: 'x' } });
    const storage = memoryStorage({ [STORAGE_KEY]: broken });
    expect(loadProgress(storage)).toEqual(createEmptyProgress());
    expect(storage.data[UNREADABLE_BACKUP_KEY]).toBe(broken);
    expect(warn).toHaveBeenCalledOnce();
  });

  it('sauvegarde déjà en v4 : reprise telle quelle, sans copie ni migration', () => {
    const current = {
      ...JSON.parse(JSON.stringify(migrate(V3_DATA))),
      pathway: {
        acquired: { lettres: 5 },
        placement: { status: 'done', at: 4, validated: ['voyelles'] },
      },
    };
    const raw = JSON.stringify(current);
    const storage = memoryStorage({ [STORAGE_KEY]: raw });
    expect(loadProgress(storage)).toEqual(current);
    expect(Object.keys(storage.data)).toEqual([STORAGE_KEY]);
    expect(warn).not.toHaveBeenCalled();
  });
});
