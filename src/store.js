// État de l'application : la progression courante, chargée au démarrage
// et sauvegardée automatiquement à chaque modification.

import { createEmptyProgress } from './core/progress.js';
import { clearProgress, loadProgress, saveProgress } from './core/storage.js';

// Au démarrage, la progression est chargée (et migrée si elle vient d'une ancienne
// version), puis réenregistrée tout de suite au format actuel.
let progress = loadProgress();
let persistent = saveProgress(progress);

/** Progression actuelle (ne pas modifier directement : utiliser updateProgress). */
export function getProgress() {
  return progress;
}

/**
 * Applique une modification à la progression puis l'enregistre.
 * @param {(p: import('./core/progress.js').Progress) => import('./core/progress.js').Progress} updater
 */
export function updateProgress(updater) {
  progress = updater(progress);
  persistent = saveProgress(progress);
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
