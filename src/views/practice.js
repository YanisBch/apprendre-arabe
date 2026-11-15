// Écran « Pratiquer » (v10) : les modes secondaires (dictée, lecture libre, écouter et répéter,
// al-Fātiḥa…), rangés par usage, chacun avec une phrase qui dit à quoi il sert, et l'accès à
// tous les exercices des modules. Voir core/practice.js.

import { h, replace } from '../components/dom.js';
import { practiceGroups } from '../core/practice.js';
import { getProgress } from '../store.js';
import { countToReview } from './review.js';

/** @type {import('../router.js').View} */
export function practiceView(container) {
  const progress = getProgress();
  const groups = practiceGroups(progress, { toReview: countToReview(progress) });
  replace(
    container,
    h('h1', null, 'Pratiquer'),
    h(
      'p',
      { class: 'muted' },
      'Pour s’exercer librement, en dehors des leçons du parcours. Rien ici n’est obligatoire.',
    ),
    groups.map((group) =>
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': `practice-${group.id}` },
        h('h2', { id: `practice-${group.id}` }, group.title),
        group.entries.map((entry) =>
          h(
            'div',
            { class: 'hub-entry' },
            entry.lockedReason
              ? h('button', { class: 'btn', type: 'button', disabled: true }, entry.label)
              : h('a', { class: 'btn', href: entry.href }, entry.label),
            h('p', { class: 'muted' }, entry.description),
            entry.lockedReason && h('p', { class: 'step-detail' }, `🔒 ${entry.lockedReason}`),
          ),
        ),
      ),
    ),
  );
}
