// Export et import de la progression dans un fichier JSON (v5).
//
// Le fichier exporté contient la progression telle qu'elle est enregistrée, avec un
// en-tête qui permet de la reconnaître. À l'import, le fichier est vérifié (format,
// version) et migré s'il vient d'une ancienne version. Un fichier refusé ne change rien.
// v8 : le fichier porte un numéro de version de format (`formatVersion` : 2) et la liste de ce
// qu'il contient. Les fichiers v1 (sans numéro) restent acceptés. Les messages d'erreur disent
// quelle partie du fichier pose problème.
// Toutes les fonctions sont pures : la date est passée en paramètre.

import { hasLessonCounts, isValidActivity } from './activity.js';
import {
  COLLECTIONS_BY_VERSION,
  canMigrate,
  isValidPathway,
  isValidProgress,
  migrate,
} from './migrations.js';
import { isValidMistakes } from './mistakes.js';
import { COLLECTIONS, PROGRESS_VERSION } from './progress.js';
import { isValidWordHistory } from './wordMastery.js';

/** Identifiant du format de fichier, écrit dans l'en-tête. */
export const EXPORT_FORMAT = 'apprendre-arabe/progression';

/**
 * Version du format de fichier (v8). 1 : fichiers de la v5 à la v7 (sans ce champ) ;
 * 2 : avec `formatVersion` et `contents`.
 */
export const EXPORT_FORMAT_VERSION = 2;

/** Ce que contient un fichier exporté (affiché dans le fichier, pour qui l'ouvre). */
export const EXPORT_CONTENTS = [
  'progression (lettres, harakāt, mots, grammaire, iʿrāb, parcours)',
  'sens des mots et des versets (Comprendre)',
  'éléments à revoir',
  'notes personnelles',
  'carnet de révision (mots et versets)',
  'journal d’activité (statistiques, leçons terminées par jour)',
  'historique des réponses par mot (maîtrise)',
  'préférences',
];

/** Taille maximale d'un fichier importé (une progression complète pèse quelques dizaines de ko). */
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

/** Messages d'erreur affichés à l'import. */
export const IMPORT_ERRORS = {
  tooLarge: 'Ce fichier est trop volumineux pour être une sauvegarde de progression.',
  notJson: 'Ce fichier n’est pas un fichier JSON lisible.',
  notProgress: 'Ce fichier ne contient pas de progression d’« Apprendre l’arabe ».',
  tooRecent: (version) =>
    `Ce fichier vient d’une version plus récente de l’application (format v${version}). Mettez l’application à jour avant de l’importer.`,
  damaged: 'La progression contenue dans ce fichier est incomplète ou abîmée.',
  formatTooRecent: (version) =>
    `Ce fichier utilise un format de sauvegarde plus récent (format de fichier ${version}). Mettez l’application à jour avant de l’importer.`,
  badFormatVersion: 'Le numéro de format de ce fichier est illisible.',
  noProgress: 'Ce fichier de sauvegarde ne contient pas de progression.',
  damagedPart: (part) =>
    `La partie « ${part} » de ce fichier est incomplète ou abîmée. Le fichier a peut-être été modifié à la main.`,
};

/** Noms français des parties d'une progression, pour les messages d'erreur. */
const PART_LABELS = {
  letters: 'lettres',
  harakat: 'harakāt',
  words: 'mots',
  grammar: 'grammaire',
  sunMoon: 'lettres solaires et lunaires',
  soundPairs: 'sons proches',
  irab: 'iʿrāb',
  verses: 'carnet de révision (versets)',
  meaning: 'sens des mots et des versets',
  pathway: 'parcours',
  mistakes: 'éléments à revoir',
  notes: 'notes personnelles',
  versesRead: 'versets lus',
  preferences: 'préférences',
  activity: 'journal d’activité',
  wordHistory: 'historique des mots (maîtrise)',
};

/** @param {unknown} v */
const isPlainObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Première partie abîmée d'une progression d'une version connue (nom français), ou null.
 * @param {any} progress
 * @returns {string | null}
 */
export function findDamagedPart(progress) {
  const expected = COLLECTIONS_BY_VERSION[progress.version] ?? [];
  const badCollection = expected.find((c) => !isPlainObject(progress[c]));
  if (badCollection) return PART_LABELS[badCollection] ?? badCollection;
  if (progress.version >= 4 && !isValidPathway(progress.pathway)) return PART_LABELS.pathway;
  if (progress.version >= 5) {
    if (!isValidMistakes(progress.mistakes)) return PART_LABELS.mistakes;
    for (const part of ['notes', 'versesRead', 'preferences']) {
      if (!isPlainObject(progress[part])) return PART_LABELS[part];
    }
  }
  if (progress.version >= 8 && !isValidActivity(progress.activity)) return PART_LABELS.activity;
  if (progress.version >= 9 && !isValidWordHistory(progress.wordHistory)) {
    return PART_LABELS.wordHistory;
  }
  if (progress.version >= 10 && !hasLessonCounts(progress.activity)) return PART_LABELS.activity;
  return isValidProgress(progress) ? null : 'progression';
}

/** @param {number} n */
const pad = (n) => String(n).padStart(2, '0');

/**
 * Nom du fichier exporté, avec la date locale : progression-AAAA-MM-JJ.json.
 * @param {number} now
 */
export function exportFileName(now) {
  const d = new Date(now);
  return `progression-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

/**
 * Contenu du fichier exporté.
 * @param {import('./progress.js').Progress} progress
 * @param {number} now
 * @returns {string}
 */
export function serializeExport(progress, now) {
  return `${JSON.stringify(
    {
      format: EXPORT_FORMAT,
      formatVersion: EXPORT_FORMAT_VERSION,
      exportedAt: new Date(now).toISOString(),
      contents: EXPORT_CONTENTS,
      notIncluded: 'enregistrements audio personnels (gardés sur l’appareil)',
      progress,
    },
    null,
    2,
  )}\n`;
}

/**
 * Chiffres clés d'une progression, pour la montrer avant de confirmer un import.
 * @param {import('./progress.js').Progress} progress
 */
export function summarizeProgress(progress) {
  return {
    ...Object.fromEntries(COLLECTIONS.map((c) => [c, Object.keys(progress[c] ?? {}).length])),
    mistakes: Object.keys(progress.mistakes ?? {}).length,
    notes: Object.keys(progress.notes ?? {}).length,
    versesRead: Object.keys(progress.versesRead ?? {}).length,
  };
}

/**
 * v8 : chiffres clés complets (carnet, iʿrāb, journal), pour l'écran de sauvegarde.
 * @param {import('./progress.js').Progress} progress
 */
export function summarizeAll(progress) {
  return {
    ...summarizeProgress(progress),
    irab: Object.keys(progress.irab ?? {}).length,
    verses: Object.keys(progress.verses ?? {}).length,
    meaning: Object.keys(progress.meaning ?? {}).length,
    activityDays: Object.keys(progress.activity ?? {}).length,
  };
}

/**
 * @typedef {{ ok: true, progress: import('./progress.js').Progress, fromVersion: number,
 *   exportedAt: string | null, formatVersion?: number }} ImportSuccess
 * @typedef {{ ok: false, error: string }} ImportFailure
 */

/**
 * Lit un fichier importé. Accepte un fichier exporté par l'application, ou une progression
 * seule (par exemple copiée depuis le localStorage).
 * @param {string} text
 * @returns {ImportSuccess | ImportFailure}
 */
export function parseImport(text) {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: IMPORT_ERRORS.tooLarge };

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: IMPORT_ERRORS.notJson };
  }

  const isObject = typeof data === 'object' && data !== null && !Array.isArray(data);
  if (!isObject) return { ok: false, error: IMPORT_ERRORS.notProgress };
  if ('format' in data && data.format !== EXPORT_FORMAT) {
    return { ok: false, error: IMPORT_ERRORS.notProgress };
  }
  // v8 : numéro de format du fichier (absent = 1).
  if (data.format === EXPORT_FORMAT && 'formatVersion' in data) {
    const { formatVersion } = data;
    if (!Number.isInteger(formatVersion) || formatVersion < 1) {
      return { ok: false, error: IMPORT_ERRORS.badFormatVersion };
    }
    if (formatVersion > EXPORT_FORMAT_VERSION) {
      return { ok: false, error: IMPORT_ERRORS.formatTooRecent(formatVersion) };
    }
  }
  if (data.format === EXPORT_FORMAT && !('progress' in data)) {
    return { ok: false, error: IMPORT_ERRORS.noProgress };
  }
  const progress = data.format === EXPORT_FORMAT ? data.progress : data;
  if (typeof progress !== 'object' || progress === null || !Number.isInteger(progress.version)) {
    return { ok: false, error: IMPORT_ERRORS.notProgress };
  }
  if (progress.version > PROGRESS_VERSION) {
    return { ok: false, error: IMPORT_ERRORS.tooRecent(progress.version) };
  }
  if (!canMigrate(progress)) return { ok: false, error: IMPORT_ERRORS.damaged };

  let migrated;
  try {
    migrated = migrate(progress);
  } catch {
    return { ok: false, error: IMPORT_ERRORS.damaged };
  }
  if (!isValidProgress(migrated)) return { ok: false, error: IMPORT_ERRORS.damaged };

  return {
    ok: true,
    progress: migrated,
    fromVersion: progress.version,
    exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : null,
  };
}

/**
 * v8 : comme parseImport, avec deux précisions pour l'écran de sauvegarde : le numéro de
 * format du fichier (1 s'il est absent) et, pour une progression abîmée, la partie en cause.
 * @param {string} text
 * @returns {(ImportSuccess & { formatVersion: number }) | ImportFailure}
 */
export function parseImportDetailed(text) {
  const result = parseImport(text);
  if (result.ok) {
    const data = JSON.parse(text);
    const formatVersion =
      data.format === EXPORT_FORMAT && Number.isInteger(data.formatVersion)
        ? data.formatVersion
        : 1;
    return { ...result, formatVersion };
  }
  if (result.error !== IMPORT_ERRORS.damaged) return result;
  const data = JSON.parse(text);
  const progress = data.format === EXPORT_FORMAT ? data.progress : data;
  const part = COLLECTIONS_BY_VERSION[progress.version] ? findDamagedPart(progress) : null;
  return part ? { ok: false, error: IMPORT_ERRORS.damagedPart(part) } : result;
}
