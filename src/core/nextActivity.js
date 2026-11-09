// Choix de l'exercice ouvert par le bouton « Continuer » de l'accueil (v4).
//
// Ordre (voir docs/decisions-pedagogiques.md, décision 44) :
//   1. une étape acquise qui a accumulé beaucoup de révisions (REVIEW_BACKLOG) est révisée ;
//   2. sinon, on avance dans la première étape « en cours », à défaut la première « à faire » ;
//   3. sinon (tout est acquis), on révise l'étape qui a le plus d'éléments à réviser ;
//   4. sinon, tout est à jour.
// Les séries de chaque exercice mêlent déjà nouveautés et révisions (planSession),
// c'est pourquoi les révisions dues ne passent pas systématiquement en premier :
// avec la répétition espacée actuelle, il y en a presque toujours.

import { STEP_STATUS } from './pathway.js';
import { MIN_LETTERS_FOR_EXERCISES, getStates } from './progress.js';
import { HARAKAT_REQUIRED_FOR_READING, canReadWords } from './unlocks.js';

/** Nombre d'éléments à réviser à partir duquel une étape acquise repasse en premier. */
export const REVIEW_BACKLOG = 10;

/**
 * Au-delà de ce nombre d'éléments à réviser, on révise avant de découvrir
 * de nouvelles lettres ou de nouveaux signes.
 */
export const DISCOVERY_DUE_LIMIT = 5;

/**
 * @typedef {object} NextActivity
 * @property {'learn' | 'review' | 'done'} kind
 * @property {string | null} stepId
 * @property {string | null} path - chemin de l'exercice (sans « # »), null si tout est à jour
 * @property {string} label - nom de l'exercice, affiché sous le bouton
 *
 * @typedef {object} ActivityContent
 * @property {Record<string, string[]>} ruleModes - modes d'exercice de chaque règle
 */

const MODE_PATHS = {
  application: { path: '/grammaire/application', label: 'Application' },
  identification: { path: '/grammaire/identification', label: 'Identification' },
  pause: { path: '/grammaire/pause', label: 'Lecture en pause' },
};

/**
 * Lettres et harakāt : découverte du prochain élément, ou reconnaissance.
 * @param {import('./pathway.js').StepView} view
 * @param {Record<string, any>} states
 * @param {'learn' | 'review'} kind
 * @param {{ discover: string, practice: string, discoverLabel: string, practiceLabel: string }} paths
 */
function discoveryOrPractice(view, states, kind, paths) {
  const unseen = view.step.itemIds.filter((id) => !states[id]);
  const seen = view.step.itemIds.length - unseen.length;
  const practice = { path: paths.practice, label: paths.practiceLabel };
  if (seen < MIN_LETTERS_FOR_EXERCISES && unseen.length > 0) {
    return { path: `${paths.discover}/${unseen[0]}`, label: paths.discoverLabel };
  }
  if (kind === 'review' || unseen.length === 0 || view.due >= DISCOVERY_DUE_LIMIT) return practice;
  return { path: `${paths.discover}/${unseen[0]}`, label: paths.discoverLabel };
}

/**
 * Premier signe nécessaire à la lecture pas encore découvert.
 * @param {import('./progress.js').Progress} progress
 */
function readingPrerequisite(progress) {
  const states = getStates(progress, 'harakat');
  const missing = HARAKAT_REQUIRED_FOR_READING.find((id) => !states[id]);
  return {
    path: `/harakat/decouverte/${missing ?? HARAKAT_REQUIRED_FOR_READING[0]}`,
    label: 'Découverte des harakāt nécessaires à la lecture',
  };
}

/**
 * Règle de l'étape la plus fragile : niveau le plus bas, puis révision la plus en retard.
 * @param {string[]} ruleIds
 * @param {Record<string, any>} states
 */
function weakestRule(ruleIds, states) {
  return ruleIds
    .filter((id) => states[id])
    .sort((a, b) => states[a].level - states[b].level || states[a].dueAt - states[b].dueAt)[0];
}

/**
 * Exercice à ouvrir pour une étape.
 * @param {import('./progress.js').Progress} progress
 * @param {import('./pathway.js').StepView} view
 * @param {'learn' | 'review'} kind
 * @param {ActivityContent} content
 * @returns {{ path: string, label: string }}
 */
export function stepActivity(progress, view, kind, content) {
  const { step } = view;
  const states = getStates(progress, step.collection);
  switch (step.collection) {
    case 'letters':
      return discoveryOrPractice(view, states, kind, {
        discover: '/decouverte',
        discoverLabel: 'Découverte d’une nouvelle lettre',
        practice: '/reconnaissance',
        practiceLabel: 'Reconnaissance des lettres',
      });
    case 'harakat':
      return discoveryOrPractice(view, states, kind, {
        discover: '/harakat/decouverte',
        discoverLabel: 'Découverte d’un nouveau signe',
        practice: '/harakat/reconnaissance',
        practiceLabel: 'Reconnaissance des harakāt',
      });
    case 'words':
      if (!canReadWords(progress)) return readingPrerequisite(progress);
      return { path: '/lecture/guidee', label: 'Lecture guidée' };
    case 'grammar': {
      if (!canReadWords(progress)) return readingPrerequisite(progress);
      const unseen = step.itemIds.find((id) => !states[id]);
      if (kind === 'learn' && unseen) {
        return { path: `/grammaire/regle/${unseen}`, label: 'Explication d’une nouvelle règle' };
      }
      const rule = weakestRule(step.itemIds, states);
      if (!rule) return { path: `/grammaire/regle/${step.itemIds[0]}`, label: 'Explication' };
      return MODE_PATHS[content.ruleModes[rule][0]];
    }
    default:
      throw new Error(`Étape sans exercice : ${step.id}`);
  }
}

/**
 * Choisit l'exercice ouvert par « Continuer ».
 * @param {import('./progress.js').Progress} progress
 * @param {import('./pathway.js').StepView[]} views - états des étapes (computeStepViews)
 * @param {ActivityContent} content
 * @returns {NextActivity}
 */
export function nextActivity(progress, views, content) {
  const playable = views.filter((v) => v.step.available && v.step.collection);
  const byDue = (a, b) => b.due - a.due;
  const make = (view, kind) => ({
    kind,
    stepId: view.step.id,
    ...stepActivity(progress, view, kind, content),
  });

  const backlog = playable
    .filter((v) => v.status === STEP_STATUS.ACQUIRED && v.due >= REVIEW_BACKLOG)
    .sort(byDue)[0];
  if (backlog) return make(backlog, 'review');

  const current =
    playable.find((v) => v.status === STEP_STATUS.IN_PROGRESS) ??
    playable.find((v) => v.status === STEP_STATUS.TODO);
  if (current) return make(current, 'learn');

  const mostDue = playable
    .filter((v) => v.status !== STEP_STATUS.LOCKED && v.due > 0)
    .sort(byDue)[0];
  if (mostDue) return make(mostDue, 'review');

  return { kind: 'done', stepId: null, path: null, label: 'Tout est à jour' };
}
