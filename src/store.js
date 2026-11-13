// État de l'application : la progression courante, chargée au démarrage
// et sauvegardée automatiquement à chaque modification.

import { steps } from './content/parcours.js';
import { applyActivityDiff } from './core/activity.js';
import { recordAcquisitions } from './core/pathway.js';
import { createEmptyProgress } from './core/progress.js';
import { backupBeforeImport, clearProgress, loadProgress, saveProgress } from './core/storage.js';

// Au démarrage, la progression est chargée (et migrée si elle vient d'une ancienne
// version), puis réenregistrée tout de suite au format actuel.
// v4 : les étapes du parcours qui ont atteint leur seuil sont enregistrées comme acquises,
// au chargement puis après chaque modification (elles le restent ensuite).
let progress = recordAcquisitions(loadProgress(), steps, Date.now());
let persistent = saveProgress(progress);
// v8 : date du dernier enregistrement réussi, et abonnés prévenus après chaque enregistrement
// (bandeau d'alerte du stockage).
let lastSavedAt = persistent ? Date.now() : null;
/** @type {Set<() => void>} */
const saveListeners = new Set();

/** Enregistre la progression courante et prévient les abonnés. */
function persist() {
  persistent = saveProgress(progress);
  if (persistent) lastSavedAt = Date.now();
  saveListeners.forEach((listener) => listener());
  return persistent;
}

/** Progression actuelle (ne pas modifier directement : utiliser updateProgress). */
export function getProgress() {
  return progress;
}

/**
 * Applique une modification à la progression puis l'enregistre.
 * @param {(p: import('./core/progress.js').Progress) => import('./core/progress.js').Progress} updater
 */
export function updateProgress(updater) {
  const now = Date.now();
  const previous = progress;
  // v8 : le journal d'activité est déduit de ce qui a changé (mots lus, versets travaillés).
  progress = recordAcquisitions(applyActivityDiff(previous, updater(previous), now), steps, now);
  // v8 : rien à enregistrer si rien n'a changé (sauf si le dernier enregistrement a échoué).
  if (progress !== previous || !persistent) persist();
}

/**
 * Remplace toute la progression par une progression importée (déjà vérifiée et migrée).
 * Une copie de la progression actuelle est d'abord conservée ; si elle échoue, rien n'est
 * remplacé et la fonction renvoie false.
 * @param {import('./core/progress.js').Progress} imported
 * @returns {boolean}
 */
export function replaceProgress(imported) {
  if (!backupBeforeImport()) return false;
  progress = recordAcquisitions(imported, steps, Date.now());
  return persist();
}

/** Efface toute la progression. */
export function resetProgress() {
  clearProgress();
  progress = createEmptyProgress();
}

/** Indique si la dernière sauvegarde a réussi (false si localStorage est indisponible). */
export function isPersistent() {
  return persistent;
}

/** v8 : date du dernier enregistrement réussi (ms), ou null. */
export function getLastSavedAt() {
  return lastSavedAt;
}

/**
 * v8 : appelée après chaque enregistrement (réussi ou non).
 * @param {() => void} listener
 * @returns {() => void} pour se désabonner
 */
export function onSave(listener) {
  saveListeners.add(listener);
  return () => saveListeners.delete(listener);
}
