// Découverte d'un signe : symbole, nom, position, son, exemple sur une lettre.
// Afficher la fiche marque le signe comme découvert.

import { getLetter } from '../../content/alphabet.js';
import { getHaraka, getHarakaNeighbors, harakat } from '../../content/harakat.js';
import { audioButton } from '../../components/audioButton.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import { append, arabic, h } from '../../components/dom.js';
import { CATEGORY_LABELS, applyHaraka } from '../../core/harakat.js';
import { markItemSeen } from '../../core/progress.js';
import { navigate } from '../../router.js';
import { getProgress, updateProgress } from '../../store.js';

/** Lettres sur lesquelles on montre le signe en plus de l'exemple. */
const EXTRA_EXAMPLE_LETTERS = ['ta', 'nun', 'mim', 'dal'];

/**
 * Sans identifiant : on reprend au premier signe non découvert.
 * @type {import('../../router.js').View}
 */
export function harakaDiscoveryStartView() {
  const states = getProgress().harakat ?? {};
  const next = harakat.find((h) => !states[h.id]) ?? harakat[0];
  navigate(`/harakat/decouverte/${next.id}`);
}

/** @type {import('../../router.js').View} */
export function harakaDiscoveryView(container, { id }) {
  const haraka = getHaraka(id);
  if (!haraka) {
    navigate('/harakat');
    return;
  }
  updateProgress((p) => markItemSeen(p, 'harakat', haraka.id, Date.now()));
  const { previous, next } = getHarakaNeighbors(haraka.id);
  const exampleLetter = getLetter(haraka.example.letterId);

  append(
    container,
    h(
      'p',
      { class: 'muted' },
      `Signe ${haraka.order} sur ${harakat.length} · ${CATEGORY_LABELS[haraka.category]}`,
    ),

    h(
      'section',
      { class: 'card letter-hero', 'aria-labelledby': 'haraka-name' },
      arabic('span', haraka.symbol, { class: 'big-letter vocalized', 'aria-hidden': 'true' }),
      h('h1', { id: 'haraka-name', class: 'name-fr' }, haraka.name.fr),
      arabic('p', haraka.name.ar, { class: 'name-ar' }),
      verificationBadge(haraka),
      h('p', null, 'Position : ', haraka.position),
    ),

    h(
      'section',
      { class: 'card', 'aria-labelledby': 'sound-title' },
      h('h2', { id: 'sound-title' }, 'Son'),
      h('p', null, haraka.sound),
      h('p', null, 'En translittération : ', h('span', { class: 'translit' }, haraka.soundLabel)),
      audioButton(haraka),
    ),

    h(
      'section',
      { class: 'card', 'aria-labelledby': 'example-title' },
      h('h2', { id: 'example-title' }, 'Exemple'),
      h(
        'div',
        { class: 'example' },
        arabic('span', haraka.example.text, { class: 'example-text vocalized' }),
        h(
          'p',
          null,
          `${exampleLetter.name.fr} + ${haraka.name.fr} = `,
          h('span', { class: 'translit' }, haraka.example.transliteration),
        ),
      ),
      h('p', { class: 'muted' }, 'Sur d’autres lettres :'),
      h(
        'ul',
        { class: 'forms', dir: 'rtl' },
        EXTRA_EXAMPLE_LETTERS.map(getLetter).map((letter) => {
          const applied = applyHaraka(haraka, letter);
          return h(
            'li',
            null,
            arabic('span', applied.text, { class: 'vocalized' }),
            h('span', { class: 'label', dir: 'ltr' }, applied.transliteration),
          );
        }),
      ),
      haraka.note && h('p', { class: 'notice', style: 'margin: 0.75rem 0 0' }, haraka.note),
    ),

    h(
      'nav',
      { class: 'pager', 'aria-label': 'Signes voisins' },
      previous
        ? h(
            'a',
            { class: 'btn', href: `#/harakat/decouverte/${previous.id}` },
            `← ${previous.name.fr}`,
          )
        : h('span'),
      next
        ? h(
            'a',
            { class: 'btn btn-primary', href: `#/harakat/decouverte/${next.id}` },
            `${next.name.fr} →`,
          )
        : h('a', { class: 'btn btn-primary', href: '#/harakat' }, 'Terminer'),
    ),
  );
}
