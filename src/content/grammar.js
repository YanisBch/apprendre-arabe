// Accès au contenu de grammaire (src/data/grammar/).

import nounsData from '../data/grammar/nouns.json';
import pronounsData from '../data/grammar/pronouns.json';
import rulesData from '../data/grammar/rules.json';

/** @typedef {typeof rulesData.rules[number]} Rule */
/** @typedef {typeof nounsData.nouns[number]} Noun */
/** @typedef {typeof pronounsData.pronouns[number]} Pronoun */

/** Les 9 règles, dans l'ordre de présentation. */
export const rules = rulesData.rules;
export const ruleIds = rules.map((r) => r.id);
export const nouns = nounsData.nouns;
export const pronouns = pronounsData.pronouns;

/** @param {string} id */
export function getRule(id) {
  return rules.find((r) => r.id === id);
}

/** @param {string} id */
export function getNoun(id) {
  return nouns.find((n) => n.id === id);
}

/** Règles précédente et suivante. */
export function getRuleNeighbors(id) {
  const index = rules.findIndex((r) => r.id === id);
  return {
    previous: index > 0 ? rules[index - 1] : null,
    next: index >= 0 && index < rules.length - 1 ? rules[index + 1] : null,
  };
}

/**
 * Règles travaillées par un mode d'exercice.
 * @param {'application' | 'identification' | 'pause'} mode
 */
export function rulesForMode(mode) {
  return rules.filter((r) => r.modes.includes(mode)).map((r) => r.id);
}
