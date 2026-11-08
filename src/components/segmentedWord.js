// Affichage d'un mot vocalisé dont une lettre peut être mise en évidence.
// Chaque segment (lettre + signes) est dans son propre élément <span> : les
// navigateurs actuels conservent la liaison des lettres entre les éléments
// tant que seule la couleur change.

import { arabic, h } from './dom.js';

/**
 * @param {{ segments: Array<{ text: string }> }} word
 * @param {number | null} [highlight] - index du segment à mettre en évidence
 * @param {object} [options]
 * @param {string} [options.class]
 */
export function segmentedWord(word, highlight = null, { class: className = '' } = {}) {
  const container = arabic('p', '', { class: `word-display vocalized ${className}`.trim() });
  container.append(
    ...word.segments.map((segment, i) =>
      h(
        'span',
        {
          class:
            i === highlight
              ? 'segment is-current'
              : highlight === null || i < highlight
                ? 'segment'
                : 'segment is-upcoming',
        },
        segment.text,
      ),
    ),
  );
  return container;
}
