// Carte du parcours (v10) : ce que l'accueil montre pour chaque étape, à partir des états
// calculés par pathway.js (inchangé).
//   - une étape verrouillée dit pourquoi, et ce qu'il faut faire pour l'ouvrir ;
//   - une étape ouverte propose une leçon sur elle ;
//   - une étape qui n'est pas notée (« Lire des versets », décision 39) reste verrouillée
//     tant que ses prérequis ne sont pas acquis, puis s'ouvre vers son écran de lecture,
//     sans pourcentage (décision 79).
// Fonctions pures.

import { STEP_STATUS } from './pathway.js';

/** États affichés sur la carte : ceux du parcours, plus « ouverte, non notée ». */
export const NODE_STATUS = { ...STEP_STATUS, OPEN: 'open' };

/** Écran ouvert par une étape non notée, selon son type de contenu. */
const UNTRACKED_ACTIONS = {
  fatiha: { href: '#/lecture/fatiha', label: 'Lire al-Fātiḥa' },
};

/** Libellé de l'action d'une étape ouverte. */
const ACTION_LABELS = {
  [STEP_STATUS.TODO]: 'Commencer cette étape',
  [STEP_STATUS.IN_PROGRESS]: 'Continuer cette étape',
  [STEP_STATUS.ACQUIRED]: 'Revoir cette étape',
};

/**
 * @typedef {object} MapNode
 * @property {import('./pathway.js').StepView} view
 * @property {string} status - une valeur de NODE_STATUS
 * @property {string | null} lockReason - pourquoi l'étape est verrouillée, et quoi faire
 * @property {{ href: string, label: string } | null} action - ce qu'ouvre l'étape
 */

/**
 * État affiché d'une étape.
 * @param {import('./pathway.js').StepView} view
 */
export function nodeStatus(view) {
  if (view.status !== STEP_STATUS.SOON) return view.status;
  if (!UNTRACKED_ACTIONS[view.step.contentType]) return STEP_STATUS.SOON;
  return view.missingPrerequisites.length > 0 ? STEP_STATUS.LOCKED : NODE_STATUS.OPEN;
}

/**
 * Raison du verrou : l'étape à acquérir d'abord, son seuil et où l'on en est.
 * @param {import('./pathway.js').StepView} view
 * @param {import('./pathway.js').StepView[]} views
 * @returns {string | null}
 */
export function lockReason(view, views) {
  const missing = view.missingPrerequisites
    .map((id) => views.find((v) => v.step.id === id))
    .filter(Boolean);
  if (missing.length === 0) return null;
  const parts = missing.map(
    (p) =>
      `${p.step.threshold} % de maîtrise dans « ${p.step.title} » (vous en êtes à ${p.percent} %)`,
  );
  return `Pour l’ouvrir : atteignez ${parts.join(' et ')}.`;
}

/**
 * Nœuds de la carte, dans l'ordre du parcours.
 * @param {import('./pathway.js').StepView[]} views
 * @returns {MapNode[]}
 */
export function buildMapNodes(views) {
  return views.map((view) => {
    const status = nodeStatus(view);
    let action = null;
    if (status === NODE_STATUS.OPEN) action = UNTRACKED_ACTIONS[view.step.contentType];
    else if (ACTION_LABELS[status]) {
      action = { href: `#/lecon/${view.step.id}`, label: ACTION_LABELS[status] };
    }
    return {
      view,
      status,
      lockReason: status === STEP_STATUS.LOCKED ? lockReason(view, views) : null,
      action,
    };
  });
}
