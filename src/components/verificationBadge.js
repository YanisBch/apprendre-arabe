// Petite mention « non vérifié » sur une entrée de contenu pas encore validée (v5).
// Rien n'est affiché pour une entrée vérifiée. Voir core/verification.js.

import { verificationMention } from '../core/verification.js';
import { h } from './dom.js';

/**
 * @param {import('../core/verification.js').Verifiable} entry
 * @returns {HTMLElement | null}
 */
export function verificationBadge(entry) {
  const mention = verificationMention(entry);
  if (!mention) return null;
  return h(
    'span',
    { class: 'badge badge-unverified', title: mention.title, dataset: { verification: 'non' } },
    mention.label,
    h('span', { class: 'visually-hidden' }, ` : ${mention.title}`),
  );
}
