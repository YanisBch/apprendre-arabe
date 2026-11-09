// Parcours d'apprentissage (v4) : étapes, états, pourcentages et acquisitions.
//
// L'état d'une étape (à faire, en cours, acquise, verrouillée, bientôt disponible)
// est toujours calculé à partir de la répétition espacée. Deux choses seulement
// sont enregistrées dans la progression (champ `pathway`) :
//   - la date à laquelle une étape a atteint son seuil pour la première fois,
//     pour qu'elle reste acquise même si son score redescend ;
//   - le résultat du test de positionnement.
// Toutes les fonctions sont pures. Choix pédagogiques : docs/decisions-pedagogiques.md (39 à 46).

import { createEmptyPathway, getStates } from './progress.js';
import { MASTERY_LEVEL, isDue } from './spacedRepetition.js';

/** Seuil de réussite par défaut, en pourcentage d'éléments maîtrisés. */
export const DEFAULT_THRESHOLD = 80;

/** Types de contenu suivis par la répétition espacée (une collection de la progression). */
export const TRACKED_TYPES = ['letters', 'harakat', 'words', 'grammar'];

/** États possibles d'une étape, par ordre de priorité. */
export const STEP_STATUS = {
  SOON: 'soon',
  LOCKED: 'locked',
  ACQUIRED: 'acquired',
  IN_PROGRESS: 'in_progress',
  TODO: 'todo',
};

/**
 * @typedef {object} RawStep - une étape telle qu'écrite dans parcours.json
 * @property {string} id
 * @property {string} titre
 * @property {string} objectif
 * @property {string[]} prerequis
 * @property {number} seuil
 * @property {number} dureeEstimee
 * @property {boolean} disponible
 * @property {{ type: string, ids: 'all' | string[] }} contenu
 *
 * @typedef {object} Step - une étape prête à l'emploi
 * @property {string} id
 * @property {string} title
 * @property {string} objective
 * @property {string[]} prerequisites
 * @property {number} threshold
 * @property {number} estimatedMinutes
 * @property {boolean} available
 * @property {string} contentType
 * @property {import('./progress.js').Collection | null} collection - null si le contenu n'est pas suivi
 * @property {string[]} itemIds
 *
 * @typedef {'seuil' | 'positionnement'} AcquisitionSource
 *
 * @typedef {object} StepView - une étape avec son état calculé
 * @property {Step} step
 * @property {string} status - une valeur de STEP_STATUS
 * @property {number} percent - pourcentage d'éléments maîtrisés (arrondi à l'inférieur)
 * @property {number} total
 * @property {number} seen
 * @property {number} mastered
 * @property {number} due
 * @property {AcquisitionSource | null} acquiredBy
 * @property {string[]} missingPrerequisites - prérequis pas encore acquis
 */

// ---------- Lecture et validation du fichier parcours.json ----------

/**
 * Transforme les étapes de parcours.json en étapes prêtes à l'emploi.
 * @param {RawStep[]} rawSteps
 * @param {Record<string, string[]>} contentIds - identifiants de tout le contenu, par type
 * @returns {Step[]}
 */
export function resolveSteps(rawSteps, contentIds) {
  return rawSteps.map((raw) => {
    const { type, ids } = raw.contenu;
    return {
      id: raw.id,
      title: raw.titre,
      objective: raw.objectif,
      prerequisites: raw.prerequis,
      threshold: raw.seuil ?? DEFAULT_THRESHOLD,
      estimatedMinutes: raw.dureeEstimee,
      available: raw.disponible,
      contentType: type,
      collection: TRACKED_TYPES.includes(type) ? type : null,
      itemIds: ids === 'all' ? [...(contentIds[type] ?? [])] : [...ids],
    };
  });
}

const isNonEmptyString = (value) => typeof value === 'string' && value.trim() !== '';

/**
 * Liste les incohérences de parcours.json (tableau vide si tout va bien).
 * Un prérequis doit être placé avant l'étape qui en dépend : l'ordre affiché
 * est donc toujours un ordre possible, et il ne peut pas y avoir de cycle.
 * @param {RawStep[]} rawSteps
 * @param {Record<string, string[]>} contentIds
 * @returns {string[]}
 */
export function validateParcours(rawSteps, contentIds) {
  const errors = [];
  const positions = new Map();
  rawSteps.forEach((step, index) => {
    const name = `Étape ${index + 1} (${step.id})`;
    if (!isNonEmptyString(step.id)) errors.push(`${name} : identifiant manquant`);
    else if (positions.has(step.id)) errors.push(`${name} : identifiant en double`);
    positions.set(step.id, positions.get(step.id) ?? index);
    if (!isNonEmptyString(step.titre)) errors.push(`${name} : titre manquant`);
    if (!isNonEmptyString(step.objectif)) errors.push(`${name} : objectif manquant`);
    if (!Number.isInteger(step.seuil) || step.seuil < 1 || step.seuil > 100) {
      errors.push(`${name} : seuil invalide (entier de 1 à 100 attendu)`);
    }
    if (!Number.isInteger(step.dureeEstimee) || step.dureeEstimee <= 0) {
      errors.push(`${name} : durée estimée invalide`);
    }
    if (typeof step.disponible !== 'boolean') errors.push(`${name} : « disponible » manquant`);
    if (!Array.isArray(step.prerequis)) errors.push(`${name} : prérequis manquants`);

    const { type, ids } = step.contenu ?? {};
    const known = contentIds[type];
    if (!known) {
      errors.push(`${name} : type de contenu inconnu (${type})`);
    } else if (ids !== 'all') {
      if (!Array.isArray(ids) || ids.length === 0) errors.push(`${name} : liste de contenu vide`);
      else {
        for (const id of ids) {
          if (!known.includes(id)) errors.push(`${name} : contenu inexistant (${type}/${id})`);
        }
        if (new Set(ids).size !== ids.length) errors.push(`${name} : contenu en double`);
      }
    }
    if (step.disponible && !TRACKED_TYPES.includes(type)) {
      errors.push(`${name} : une étape disponible doit porter sur un contenu suivi`);
    }
  });

  rawSteps.forEach((step, index) => {
    const name = `Étape ${index + 1} (${step.id})`;
    for (const prerequisite of step.prerequis ?? []) {
      const position = positions.get(prerequisite);
      if (position === undefined) errors.push(`${name} : prérequis inexistant (${prerequisite})`);
      else if (position >= index) {
        errors.push(
          `${name} : le prérequis ${prerequisite} doit être placé avant (cycle possible)`,
        );
      } else if (step.disponible && !rawSteps[position].disponible) {
        errors.push(`${name} : le prérequis ${prerequisite} n'est pas disponible`);
      }
    }
  });
  return errors;
}

// ---------- Calculs sur la progression ----------

/** @param {import('./progress.js').Progress} progress */
function pathwayOf(progress) {
  return progress.pathway ?? createEmptyPathway();
}

/**
 * Étapes validées par le test de positionnement.
 * @param {import('./progress.js').Progress} progress
 * @returns {string[]}
 */
export function placementValidated(progress) {
  return pathwayOf(progress).placement?.validated ?? [];
}

/**
 * Statistiques d'une étape. Le pourcentage est arrondi à l'inférieur, pour ne
 * jamais afficher « 80 % » sur une étape qui n'a pas encore atteint 80 %.
 * @param {import('./progress.js').Progress} progress
 * @param {Step} step
 * @param {number} now
 */
export function computeStepStats(progress, step, now) {
  const all = step.collection ? getStates(progress, step.collection) : {};
  const states = step.itemIds.map((id) => all[id]).filter(Boolean);
  const total = step.itemIds.length;
  const mastered = states.filter((s) => s.level >= MASTERY_LEVEL).length;
  return {
    total,
    seen: states.length,
    mastered,
    due: states.filter((s) => isDue(s, now)).length,
    percent: total === 0 ? 0 : Math.floor((mastered / total) * 100),
  };
}

/**
 * Indique si le seuil de l'étape est atteint. Le calcul est fait sans arrondi :
 * 4 éléments maîtrisés sur 5 atteignent un seuil de 80 %, 79 sur 100 non.
 * Une étape sans élément suivi n'atteint jamais son seuil.
 * @param {import('./progress.js').Progress} progress
 * @param {Step} step
 */
export function isThresholdReached(progress, step) {
  if (!step.available || !step.collection || step.itemIds.length === 0) return false;
  const states = getStates(progress, step.collection);
  const mastered = step.itemIds.filter((id) => states[id]?.level >= MASTERY_LEVEL).length;
  return mastered * 100 >= step.threshold * step.itemIds.length;
}

/**
 * Comment l'étape a été acquise, ou null si elle ne l'est pas.
 * Une étape qui a atteint son seuil une fois le reste, même si son score redescend.
 * @param {import('./progress.js').Progress} progress
 * @param {Step} step
 * @returns {AcquisitionSource | null}
 */
export function acquisitionSource(progress, step) {
  if (!step.available) return null;
  if (pathwayOf(progress).acquired[step.id] !== undefined) return 'seuil';
  if (isThresholdReached(progress, step)) return 'seuil';
  if (placementValidated(progress).includes(step.id)) return 'positionnement';
  return null;
}

/**
 * Calcule l'état de chaque étape, dans l'ordre du parcours.
 * Priorité : bientôt disponible > verrouillée > acquise > en cours > à faire.
 * @param {import('./progress.js').Progress} progress
 * @param {Step[]} steps
 * @param {number} now
 * @returns {StepView[]}
 */
export function computeStepViews(progress, steps, now) {
  const acquired = new Map(steps.map((s) => [s.id, acquisitionSource(progress, s)]));
  return steps.map((step) => {
    const stats = computeStepStats(progress, step, now);
    const missingPrerequisites = step.prerequisites.filter((id) => !acquired.get(id));
    const acquiredBy = acquired.get(step.id);
    let status;
    if (!step.available) status = STEP_STATUS.SOON;
    else if (missingPrerequisites.length > 0) status = STEP_STATUS.LOCKED;
    else if (acquiredBy) status = STEP_STATUS.ACQUIRED;
    else if (stats.seen > 0) status = STEP_STATUS.IN_PROGRESS;
    else status = STEP_STATUS.TODO;
    return { step, status, ...stats, acquiredBy, missingPrerequisites };
  });
}

/**
 * Pourcentage global : moyenne des étapes disponibles, chacune comptant pareil.
 * Une étape validée par le test de positionnement compte pour 100 %.
 * @param {StepView[]} views
 */
export function computeGlobalPercent(views) {
  const available = views.filter((v) => v.step.available);
  if (available.length === 0) return 0;
  const sum = available.reduce(
    (total, v) => total + (v.acquiredBy === 'positionnement' ? 100 : v.percent),
    0,
  );
  return Math.floor(sum / available.length);
}

/**
 * Enregistre la date d'acquisition des étapes qui viennent d'atteindre leur seuil.
 * Renvoie la progression inchangée (même objet) s'il n'y a rien de nouveau.
 * @param {import('./progress.js').Progress} progress
 * @param {Step[]} steps
 * @param {number} now
 * @returns {import('./progress.js').Progress}
 */
export function recordAcquisitions(progress, steps, now) {
  const pathway = pathwayOf(progress);
  const reached = steps.filter(
    (s) => pathway.acquired[s.id] === undefined && isThresholdReached(progress, s),
  );
  if (reached.length === 0) return progress;
  const acquired = { ...pathway.acquired };
  for (const step of reached) acquired[step.id] = now;
  return { ...progress, pathway: { ...pathway, acquired } };
}

// ---------- Test de positionnement (enregistrement) ----------

/**
 * Indique s'il faut proposer le test de positionnement : jamais passé ni écarté,
 * et aucun élément encore découvert (un utilisateur migré depuis la v1, la v2
 * ou la v3 qui a déjà travaillé ne le voit donc pas d'office).
 * @param {import('./progress.js').Progress} progress
 */
export function shouldOfferPlacement(progress) {
  if (pathwayOf(progress).placement) return false;
  return TRACKED_TYPES.every((c) => Object.keys(getStates(progress, c)).length === 0);
}

/**
 * Enregistre le résultat d'un test de positionnement. Les étapes déjà validées
 * par un test précédent le restent (un second test ne retire rien).
 * @param {import('./progress.js').Progress} progress
 * @param {string[]} validated
 * @param {number} now
 * @returns {import('./progress.js').Progress}
 */
export function applyPlacement(progress, validated, now) {
  const pathway = pathwayOf(progress);
  const all = [...new Set([...placementValidated(progress), ...validated])];
  return {
    ...progress,
    pathway: { ...pathway, placement: { status: 'done', at: now, validated: all } },
  };
}

/**
 * Enregistre que l'utilisateur a choisi de ne pas passer le test.
 * @param {import('./progress.js').Progress} progress
 * @param {number} now
 * @returns {import('./progress.js').Progress}
 */
export function skipPlacement(progress, now) {
  const pathway = pathwayOf(progress);
  if (pathway.placement) return progress;
  return {
    ...progress,
    pathway: { ...pathway, placement: { status: 'skipped', at: now, validated: [] } },
  };
}
