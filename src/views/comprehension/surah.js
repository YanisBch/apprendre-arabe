// Une sourate expliquée mot à mot (v12) : sous chaque mot arabe, sa lecture et son sens ;
// sous chaque verset, son sens complet et une remarque utile. « Cacher les sens » permet de
// se tester : un mot touché montre alors le sien.

import { arabic, h, replace } from '../../components/dom.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import { getSurah, textSource } from '../../content/comprehension.js';
import { navigate } from '../../router.js';

/** @type {import('../../router.js').View} */
export function surahView(container, { number }) {
  const surah = getSurah(number);
  if (!surah) {
    navigate('/comprendre');
    return;
  }

  const list = h('div', { class: 'surah-verses' });
  const toggle = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      'aria-pressed': 'false',
      onclick: () => setHidden(toggle.getAttribute('aria-pressed') !== 'true'),
    },
    'Cacher les sens pour me tester',
  );

  function setHidden(hidden) {
    toggle.setAttribute('aria-pressed', String(hidden));
    toggle.textContent = hidden ? 'Montrer tous les sens' : 'Cacher les sens pour me tester';
    drawVerses(hidden);
  }

  /** Un sens caché, remplacé par le texte quand on le touche. */
  function revealable(hidden, label, tag, attrs, text) {
    if (!hidden) return h(tag, attrs, text);
    const button = h(
      'button',
      {
        class: 'reveal',
        type: 'button',
        'aria-label': label,
        onclick: () => button.replaceWith(h(tag, attrs, text)),
      },
      '?',
    );
    return button;
  }

  function drawVerses(hidden) {
    replace(
      list,
      surah.verses.map((verse) =>
        h(
          'section',
          { class: 'card', 'aria-label': `Verset ${verse.ayah}` },
          h(
            'div',
            { class: 'exercise-head' },
            h('h2', null, `Verset ${verse.ayah}`),
            verificationBadge(verse),
          ),
          h(
            'ol',
            { class: 'interlinear', dir: 'rtl' },
            verse.words.map((word) =>
              h(
                'li',
                null,
                arabic('span', word.text, { class: 'interlinear-ar' }),
                h('span', { class: 'translit small', dir: 'ltr' }, word.transliteration),
                revealable(
                  hidden,
                  `Montrer le sens de ${word.transliteration}`,
                  'span',
                  { class: 'interlinear-fr', dir: 'ltr' },
                  word.meaning,
                ),
              ),
            ),
          ),
          revealable(
            hidden,
            `Montrer le sens du verset ${verse.ayah}`,
            'p',
            { class: 'verse-meaning' },
            verse.meaning,
          ),
          verse.note && !hidden && h('p', { class: 'muted verse-note' }, `💡 ${verse.note}`),
        ),
      ),
    );
  }

  drawVerses(false);
  replace(
    container,
    h(
      'section',
      { class: 'card center' },
      h('h1', null, surah.name.transliteration),
      arabic('p', surah.name.ar, { class: 'surah-name' }),
      h('p', { class: 'muted' }, surah.name.fr),
      h('p', null, surah.intro),
    ),
    toggle,
    list,
    h(
      'div',
      { class: 'stack' },
      h(
        'a',
        { class: 'btn btn-primary', href: `#/comprendre/sourate/${surah.number}/exercice` },
        'Vérifier ma compréhension',
      ),
      h('a', { class: 'btn', href: '#/comprendre' }, 'Retour à Comprendre'),
    ),
    h(
      'p',
      { class: 'muted source-credit' },
      'Texte coranique : ',
      h('a', { href: textSource.url, target: '_blank', rel: 'noopener' }, textSource.name),
      ` (texte « ${textSource.text} », version ${textSource.textVersion}, licence ${textSource.license}), reproduit sans modification. Les sens sont une aide à l’étude, à faire relire par un enseignant ; ils ne remplacent ni une traduction de référence ni un tafsīr.`,
    ),
  );
}
