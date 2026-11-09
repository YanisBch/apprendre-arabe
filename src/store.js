// État de l'application : la progression courante, chargée au démarrage
// et sauvegardée automatiquement à chaque modification.

import { steps } from './content/parcours.js';
import { recordAcquisitions } from './core/pathway.js';
import { createEmptyProgress } from './core/progress.js';
import { clearProgress, loadProgress, saveProgress } from './core/storage.js';

// Au démarrage, la progression est chargée (et migrée si elle vient d'une ancienne
// version), puis réenregistrée tout de suite au format actuel.
// v4 : les étapes du parcours qui ont atteint leur seuil sont enregistrées comme acquises,
// au chargement puis après chaque modification (elles le restent ensuite).
let progress = recordAcquisitions(loadProgress(), steps, Date.now());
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
  progress = recordAcquisitions(updater(progress), steps, Date.now());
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
