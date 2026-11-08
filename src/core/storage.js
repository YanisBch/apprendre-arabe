// Sauvegarde de la progression dans localStorage.
// Le stockage est injectable pour pouvoir tester sans navigateur.

import { PROGRESS_VERSION, createEmptyProgress } from './progress.js';

/** Clé utilisée dans localStorage. */
export const STORAGE_KEY = 'apprendre-arabe:progress';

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
 * Vérifie qu'un objet a la forme attendue d'une progression.
 * @param {unknown} value
 */
function isValidProgress(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    value.version === PROGRESS_VERSION &&
    typeof value.letters === 'object' &&
    value.letters !== null
  );
}

/**
 * Charge la progression. En cas d'absence, de données corrompues ou de
 * version inconnue, renvoie une progression vide plutôt que de planter.
 * @param {Pick<Storage, 'getItem'> | null} [storage]
 * @returns {import('./progress.js').Progress}
 */
export function loadProgress(storage = defaultStorage()) {
  if (!storage) return createEmptyProgress();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw);
    // Point d'extension : c'est ici qu'on ajoutera la migration des anciennes versions.
    return isValidProgress(parsed) ? parsed : createEmptyProgress();
  } catch {
    return createEmptyProgress();
  }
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
