// Place occupée dans le stockage du navigateur (v8) : alerte quand il est presque plein, avec
// proposition d'export.
//
// Le localStorage est limité (environ 5 millions de caractères dans les navigateurs courants ;
// la limite exacte n'est pas lisible). On mesure ce qu'occupe l'application (clés
// « apprendre-arabe… ») et on alerte à partir de 80 % (décision 74, à valider). Quand le
// navigateur la fournit, l'estimation globale (`navigator.storage.estimate()`, qui compte aussi
// les enregistrements audio d'IndexedDB) est prise en compte.
// Fonctions pures : le stockage est passé en paramètre.

import { IMPORT_BACKUP_KEY, STORAGE_KEY, UNREADABLE_BACKUP_KEY } from './storage.js';

/** Limite prudente du localStorage, en caractères. */
export const LOCAL_STORAGE_LIMIT_CHARS = 5_000_000;

/** Seuils d'alerte (part de la limite). */
export const WARN_RATIO = 0.8;
export const CRITICAL_RATIO = 0.95;

/** Préfixe des clés de l'application. */
const APP_PREFIX = 'apprendre-arabe';

/**
 * Clés de l'application dans un stockage, avec leur taille (clé + valeur, en caractères).
 * @param {Pick<Storage, 'length' | 'key' | 'getItem'>} storage
 * @returns {Array<{ key: string, chars: number }>}
 */
export function listAppEntries(storage) {
  const entries = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key === null || !key.startsWith(APP_PREFIX)) continue;
    entries.push({ key, chars: key.length + (storage.getItem(key)?.length ?? 0) });
  }
  return entries.sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * Copies de sécurité (faites avant une migration, un import, ou des données illisibles).
 * @param {Array<{ key: string, chars: number }>} entries
 */
export function safetyCopies(entries) {
  return entries.filter(
    (e) =>
      e.key.startsWith(`${STORAGE_KEY}:backup-`) ||
      e.key === IMPORT_BACKUP_KEY ||
      e.key === UNREADABLE_BACKUP_KEY,
  );
}

/**
 * Libellé français d'une copie de sécurité.
 * @param {string} key
 */
export function describeCopy(key) {
  if (key === IMPORT_BACKUP_KEY) return 'copie faite avant le dernier import';
  if (key === UNREADABLE_BACKUP_KEY) return 'copie de données illisibles';
  const version = /backup-v(\d+)$/.exec(key)?.[1];
  return version ? `copie de la version ${version}, faite avant sa mise à jour` : key;
}

/**
 * État du stockage.
 * @param {object} input
 * @param {number} input.usedChars - caractères occupés par l'application
 * @param {number} [input.limitChars]
 * @param {{ usage?: number, quota?: number } | null} [input.estimate] - navigator.storage.estimate()
 * @param {boolean} [input.saveFailed] - le dernier enregistrement a échoué
 * @returns {{ level: 'ok' | 'warning' | 'critical', percent: number, reason: string | null }}
 */
export function storageStatus({
  usedChars,
  limitChars = LOCAL_STORAGE_LIMIT_CHARS,
  estimate = null,
  saveFailed = false,
}) {
  const localRatio = usedChars / limitChars;
  const globalRatio =
    estimate && estimate.quota > 0 && Number.isFinite(estimate.usage)
      ? estimate.usage / estimate.quota
      : 0;
  const ratio = Math.max(localRatio, globalRatio);
  const percent = Math.min(100, Math.round(ratio * 100));
  if (saveFailed) {
    return {
      level: 'critical',
      percent,
      reason:
        'Votre progression n’a pas pu être enregistrée : le stockage du navigateur est plein ou indisponible.',
    };
  }
  if (ratio >= CRITICAL_RATIO) {
    return {
      level: 'critical',
      percent,
      reason: `Le stockage du navigateur est presque plein (${percent} %). Les prochaines sauvegardes risquent d’échouer.`,
    };
  }
  if (ratio >= WARN_RATIO) {
    return {
      level: 'warning',
      percent,
      reason: `Le stockage du navigateur se remplit (${percent} %).`,
    };
  }
  return { level: 'ok', percent, reason: null };
}

/**
 * Taille lisible d'un nombre de caractères (≈ octets pour du JSON).
 * @param {number} chars
 */
export function formatChars(chars) {
  if (chars < 1000) return `${chars} caractères`;
  if (chars < 1_000_000) return `${Math.round(chars / 1000)} k caractères`;
  return `${(chars / 1_000_000).toFixed(1).replace('.', ',')} M caractères`;
}
