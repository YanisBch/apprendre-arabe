// Lecture libre (v5) : un verset affiché en grand, en graphie ʿUthmānī, à lire à son rythme.
// Pas d'exercice ni de note : l'apprenant peut seulement le marquer comme lu (la date est
// enregistrée dans la progression) et passer au verset suivant.

import { surah, verses } from '../../content/fatiha.js';
import { audioButton } from '../../components/audioButton.js';
import { arabic, h, replace } from '../../components/dom.js';
import { simplifiedText } from '../../components/simplifiedText.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import {
  countVersesRead,
  markVerseRead,
  unmarkVerseRead,
  verseReadAt,
} from '../../core/freeReading.js';
import { navigate } from '../../router.js';
import { bindShortcuts } from '../../core/shortcuts.js';
import { getProgress, updateProgress } from '../../store.js';

const verseIds = verses.map((v) => v.id);

/** @param {number} at */
const formatDate = (at) =>
  new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/** @type {import('../../router.js').View} */
export function freeReadingView(container, { id } = {}) {
  const index = id ? verses.findIndex((v) => v.id === id) : 0;
  if (index === -1) {
    navigate('/lecture/libre');
    return;
  }
  const verse = verses[index];
  const previous = verses[index - 1];
  const next = verses[index + 1];

  function render() {
    const progress = getProgress();
    const readAt = verseReadAt(progress, verse.id);
    replace(
      container,
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Lecture libre'),
        h(
          'p',
          { class: 'muted' },
          `${countVersesRead(progress, verseIds)} / ${verses.length} versets lus`,
        ),
      ),
      h(
        'nav',
        { class: 'verse-picker', 'aria-label': `Versets de la sourate ${surah.name.fr}` },
        h('p', { class: 'muted small' }, `Sourate ${surah.number} · ${surah.name.fr}`),
        h(
          'ol',
          null,
          verses.map((v) =>
            h(
              'li',
              null,
              h(
                'a',
                {
                  href: `#/lecture/libre/${v.id}`,
                  'aria-current': v.id === verse.id ? 'page' : null,
                  'aria-label': `Verset ${v.ayah}${verseReadAt(progress, v.id) ? ', lu' : ''}`,
                  dataset: { read: verseReadAt(progress, v.id) ? 'true' : 'false' },
                },
                String(v.ayah),
              ),
            ),
          ),
        ),
      ),
      h(
        'section',
        { class: 'card center free-verse', 'aria-label': `Verset ${verse.ayah}` },
        h('p', { class: 'muted' }, `${surah.number}:${verse.ayah}`, ' ', verificationBadge(verse)),
        arabic('p', verse.textUthmani, { class: 'verse-text verse-big vocalized' }),
        simplifiedText(verse.text),
        audioButton(verse, { loop: true }),
      ),
      h(
        'button',
        {
          class: readAt ? 'btn' : 'btn btn-primary',
          type: 'button',
          'aria-pressed': String(Boolean(readAt)),
          onclick: () => {
            updateProgress((p) =>
              readAt ? unmarkVerseRead(p, verse.id) : markVerseRead(p, verse.id, Date.now()),
            );
            render();
          },
        },
        readAt ? `✓ Lu le ${formatDate(readAt)} (annuler)` : 'Marquer comme lu',
      ),
      h(
        'div',
        { class: previous ? 'pager' : 'stack' },
        previous &&
          h('a', { class: 'btn', href: `#/lecture/libre/${previous.id}` }, '← Verset précédent'),
        next
          ? h(
              'a',
              { class: 'btn btn-primary', href: `#/lecture/libre/${next.id}` },
              'Verset suivant →',
            )
          : h('a', { class: 'btn', href: '#/lecture' }, 'Retour à la lecture'),
      ),
    );
  }

  render();
  // v8 : raccourcis clavier (ordinateur) : verset suivant et précédent.
  return bindShortcuts({
    next: () => next && navigate(`/lecture/libre/${next.id}`),
    previous: () => previous && navigate(`/lecture/libre/${previous.id}`),
  });
}
