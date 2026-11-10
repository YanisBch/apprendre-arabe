// Export et import de la progression dans un fichier JSON (v5).
//
// Le fichier exporté contient la progression telle qu'elle est enregistrée, avec un
// en-tête qui permet de la reconnaître. À l'import, le fichier est vérifié (format,
// version) et migré s'il vient d'une ancienne version. Un fichier refusé ne change rien.
// Toutes les fonctions sont pures : la date est passée en paramètre.

import { canMigrate, isValidProgress, migrate } from './migrations.js';
import { COLLECTIONS, PROGRESS_VERSION } from './progress.js';

/** Identifiant du format de fichier, écrit dans l'en-tête. */
export const EXPORT_FORMAT = 'apprendre-arabe/progression';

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
};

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
    { format: EXPORT_FORMAT, exportedAt: new Date(now).toISOString(), progress },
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
 * @typedef {{ ok: true, progress: import('./progress.js').Progress, fromVersion: number,
 *   exportedAt: string | null }} ImportSuccess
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
