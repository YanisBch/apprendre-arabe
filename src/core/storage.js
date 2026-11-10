// Sauvegarde de la progression dans localStorage.
// Le stockage est injectable pour pouvoir tester sans navigateur.
//
// Au chargement, les données d'une ancienne version sont migrées (voir migrations.js).
// Avant toute migration, et avant d'abandonner des données illisibles, une copie brute
// est conservée sous une clé de sauvegarde : la progression n'est jamais perdue.

import { canMigrate, isValidProgress, migrate } from './migrations.js';
import { PROGRESS_VERSION, createEmptyProgress } from './progress.js';

/** Clé utilisée dans localStorage. */
export const STORAGE_KEY = 'apprendre-arabe:progress';

/**
 * Clé de la copie de sauvegarde faite avant de migrer des données de la version donnée.
 * @param {number} version
 */
export function migrationBackupKey(version) {
  return `${STORAGE_KEY}:backup-v${version}`;
}

/** Clé de la copie de sauvegarde de données illisibles ou d'une version inconnue. */
export const UNREADABLE_BACKUP_KEY = `${STORAGE_KEY}:backup-unreadable`;

/** Clé de la copie de la progression faite juste avant un import (v5), remplacée à chaque import. */
export const IMPORT_BACKUP_KEY = `${STORAGE_KEY}:backup-avant-import`;

/**
 * Renvoie localStorage s'il est disponible (il peut être bloqué,
 * par exemple en navigation privée ou dans certains navigateurs).
 * @returns {Storage | null}
 */
function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Copie des données brutes sous une clé de sauvegarde, sans écraser une copie existante
 * (la plus ancienne est la plus précieuse).
 * @param {Partial<Storage>} storage
 * @param {string} key
 * @param {string} raw
 */
function backup(storage, key, raw) {
  try {
    if (storage.getItem(key) === null) storage.setItem(key, raw);
  } catch {
    // Stockage plein ou indisponible : on ne peut rien faire de plus.
  }
}

/**
 * Signale en console que la progression enregistrée n'a pas pu être reprise.
 * @param {string} reason
 */
function warn(reason) {
  console.warn(
    `Apprendre l'arabe : ${reason}. Une copie est conservée sous ${UNREADABLE_BACKUP_KEY} ou ${STORAGE_KEY}:backup-vN ; reprise avec une progression vide.`,
  );
}

/**
 * Charge la progression, en migrant si besoin les données d'une ancienne version.
 * En cas d'absence, de données corrompues ou de version inconnue, renvoie une
 * progression vide plutôt que de planter (après avoir sauvegardé les données brutes).
 * @param {Pick<Storage, 'getItem'> & Partial<Pick<Storage, 'setItem'>> | null} [storage]
 * @returns {import('./progress.js').Progress}
 */
export function loadProgress(storage = defaultStorage()) {
  if (!storage) return createEmptyProgress();
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return createEmptyProgress();
  }
  if (!raw) return createEmptyProgress();

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    backup(storage, UNREADABLE_BACKUP_KEY, raw);
    warn('progression illisible (JSON invalide)');
    return createEmptyProgress();
  }

  if (!canMigrate(parsed)) {
    backup(storage, UNREADABLE_BACKUP_KEY, raw);
    warn(`progression d'un format inconnu (version ${parsed?.version})`);
    return createEmptyProgress();
  }
  if (parsed.version === PROGRESS_VERSION) return parsed;

  backup(storage, migrationBackupKey(parsed.version), raw);
  try {
    const migrated = migrate(parsed);
    if (isValidProgress(migrated)) return migrated;
  } catch {
    // Migration impossible : les données brutes restent dans la sauvegarde.
  }
  warn(`migration impossible depuis la version ${parsed.version}`);
  return createEmptyProgress();
}

/**
 * Enregistre la progression. Renvoie false si l'écriture a échoué
 * (stockage plein ou indisponible).
 * @param {import('./progress.js').Progress} progress
 * @param {Pick<Storage, 'setItem'> | null} [storage]
 * @returns {boolean}
 */
export function saveProgress(progress, storage = defaultStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

/**
 * Garde une copie brute de la progression enregistrée avant de la remplacer par un import.
 * Contrairement aux copies de migration, elle est remplacée à chaque import.
 * Renvoie false si la copie n'a pas pu être faite (l'import doit alors être abandonné).
 * @param {Pick<Storage, 'getItem' | 'setItem'> | null} [storage]
 * @returns {boolean}
 */
export function backupBeforeImport(storage = defaultStorage()) {
  if (!storage) return false;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw !== null) storage.setItem(IMPORT_BACKUP_KEY, raw);
    return true;
  } catch {
    return false;
  }
}

/**
 * Efface la progression enregistrée.
 * @param {Pick<Storage, 'removeItem'> | null} [storage]
 */
export function clearProgress(storage = defaultStorage()) {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Rien à faire : le stockage est indisponible.
  }
}
