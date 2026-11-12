// Mode Découverte : une fiche par lettre, avec ses quatre formes,
// sa translittération et sa prononciation approchée.
// Afficher une fiche marque la lettre comme découverte : elle entre alors
// dans le cycle de révision des exercices.

import { FORM_LABELS, getLetter, getNeighbors, letters } from '../content/alphabet.js';
import { audioButton } from '../components/audioButton.js';
import { verificationBadge } from '../components/verificationBadge.js';
import { noteEditor } from '../components/noteEditor.js';
import { append, arabic, h } from '../components/dom.js';
import { markSeen } from '../core/progress.js';
import { FORMS } from '../core/quiz.js';
import { navigate } from '../router.js';
import { getProgress, updateProgress } from '../store.js';

/**
 * Sans identifiant : on reprend à la première lettre non découverte.
 * @type {import('../router.js').View}
 */
export function discoveryStartView() {
  const progress = getProgress();
  const next = letters.find((l) => !progress.letters[l.id]) ?? letters[0];
  navigate(`/decouverte/${next.id}`);
}

/** @type {import('../router.js').View} */
export function discoveryView(container, { id }) {
  const letter = getLetter(id);
  if (!letter) {
    navigate('/decouverte');
    return;
  }
  updateProgress((p) => markSeen(p, letter.id, Date.now()));
  const { previous, next } = getNeighbors(letter.id);

  append(
    container,
    h('p', { class: 'muted' }, `Lettre ${letter.order} sur ${letters.length}`),

    h(
      'section',
      { class: 'card letter-hero', 'aria-labelledby': 'letter-name' },
      arabic('span', letter.char, { class: 'big-letter', 'aria-hidden': 'true' }),
      h('h1', { id: 'letter-name', class: 'name-fr' }, letter.name.fr),
      arabic('p', letter.name.ar, { class: 'name-ar' }),
      verificationBadge(letter),
      h('p', null, 'Translittération : ', h('span', { class: 'translit' }, letter.transliteration)),
    ),

    h(
      'section',
      { class: 'card', 'aria-labelledby': 'pron-title' },
      h('h2', { id: 'pron-title' }, 'Prononciation'),
      h('p', null, letter.pronunciation),
      audioButton(letter),
      noteEditor('letters', letter.id),
    ),

    // v6 : un exemple par lettre.
    letter.example &&
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'example-title' },
        h('h2', { id: 'example-title' }, 'Exemple'),
        arabic('p', letter.example.text, { class: 'example-text vocalized' }),
        h(
          'p',
          { class: 'center' },
          h('span', { class: 'translit' }, letter.example.transliteration),
          ` · « ${letter.example.translation} » `,
          verificationBadge(letter.example),
        ),
      ),

    h(
      'section',
      { class: 'card', 'aria-labelledby': 'forms-title' },
      h('h2', { id: 'forms-title' }, 'Les 4 formes'),
      h(
        'p',
        { class: 'muted' },
        'La forme change selon la place de la lettre dans le mot (lecture de droite à gauche).',
      ),
      h(
        'ul',
        { class: 'forms', dir: 'rtl' },
        FORMS.map((form) =>
          h(
            'li',
            null,
            arabic('span', letter.forms[form], { 'aria-hidden': 'true' }),
            h('span', { class: 'label', dir: 'ltr' }, FORM_LABELS[form]),
          ),
        ),
      ),
      !letter.connectsToNext &&
        h(
          'p',
          { class: 'notice', style: 'margin: 0.75rem 0 0' },
          `${letter.name.fr} ne s’attache jamais à la lettre qui la suit. `,
          'Elle n’a donc que deux formes réelles : en début de mot elle s’écrit comme la forme isolée, ',
          'et au milieu du mot comme la forme finale.',
        ),
    ),

    h(
      'nav',
      { class: 'pager', 'aria-label': 'Lettres voisines' },
      previous
        ? h('a', { class: 'btn', href: `#/decouverte/${previous.id}` }, `← ${previous.name.fr}`)
        : h('span'),
      next
        ? h('a', { class: 'btn btn-primary', href: `#/decouverte/${next.id}` }, `${next.name.fr} →`)
        : h('a', { class: 'btn btn-primary', href: '#/' }, 'Terminer'),
    ),
  );
}
