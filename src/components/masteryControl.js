// Maîtrise d'un mot (v9) : pastille d'état (« Pas encore vu », « En cours », « Maîtrisé ») et
// boutons d'auto-évaluation « Je le connais » / « Je ne le connais pas encore ».
// L'auto-évaluation est enregistrée dans l'historique du mot (voir core/wordMastery.js) ; elle
// ne change pas la répétition espacée.

import { recordSelfAssessment } from '../core/progress.js';
import { MASTERY_LABELS, wordMasteryStatus } from '../core/wordMastery.js';
import { getProgress, updateProgress } from '../store.js';
import { h } from './dom.js';

/**
 * Pastille d'état, aux couleurs des statuts (vert : maîtrisé, ocre : en cours, neutre).
 * @param {import('../core/wordMastery.js').MasteryStatus} status
 * @returns {HTMLElement}
 */
export function masteryBadge(status) {
  return h('span', { class: 'mastery-badge', dataset: { status } }, MASTERY_LABELS[status]);
}

/**
 * Récapitulatif : nombre de mots dans chaque état.
 * @param {Record<'new' | 'learning' | 'mastered', number>} counts
 * @returns {HTMLElement}
 */
export function masterySummary(counts) {
  return h(
    'ul',
    { class: 'mastery-summary', 'aria-label': 'Maîtrise des mots' },
    ['mastered', 'learning', 'new'].map((status) =>
      h(
        'li',
        { dataset: { status } },
        h('strong', null, String(counts[status])),
        ` ${MASTERY_LABELS[status].toLowerCase()}`,
      ),
    ),
  );
}

/**
 * Pastille d'état et boutons d'auto-évaluation d'un mot.
 * @param {string} key - clé d'historique (vocabularyKey ou quranWordKey)
 * @param {object} [options]
 * @param {string} [options.label] - nom du mot pour les lecteurs d'écran (translittération)
 * @param {boolean} [options.compact] - version courte, pour une liste
 * @param {() => void} [options.onChange] - appelée après une auto-évaluation
 * @returns {HTMLElement}
 */
export function masteryControl(key, { label = '', compact = false, onChange } = {}) {
  const badgeSlot = h('span', { class: 'mastery-slot', 'aria-live': 'polite' });
  const message = h('span', { class: 'muted small', role: 'status' });
  const status = () => wordMasteryStatus(getProgress(), key);
  const render = () => badgeSlot.replaceChildren(masteryBadge(status()));

  function assess(known) {
    // « Je le connais » sur un mot déjà maîtrisé ne change rien : rien n'est ajouté.
    if (known && status() === 'mastered') {
      message.textContent = 'Déjà maîtrisé.';
      return;
    }
    updateProgress((p) => recordSelfAssessment(p, key, known, Date.now()));
    render();
    message.textContent = known ? 'Noté : maîtrisé.' : 'Noté : remis en cours.';
    onChange?.();
  }

  render();
  return h(
    'div',
    {
      class: compact ? 'mastery-control compact' : 'mastery-control',
      role: 'group',
      'aria-label': label ? `Maîtrise de « ${label} »` : 'Maîtrise du mot',
    },
    badgeSlot,
    h(
      'div',
      { class: 'mastery-actions' },
      h(
        'button',
        { class: 'mastery-button', type: 'button', onclick: () => assess(true) },
        'Je le connais',
      ),
      h(
        'button',
        { class: 'mastery-button', type: 'button', onclick: () => assess(false) },
        'Je ne le connais pas encore',
      ),
    ),
    message,
  );
}
