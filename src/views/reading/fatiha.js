// Lecture d'al-Fātiḥa, verset par verset puis mot par mot.
// Le texte coranique est affiché tel que fourni par Tanzil ; translittérations,
// sens et notes sont propres au projet et signalés « à valider ».
// Cet écran ne note pas l'apprenant (pas de suivi de progression).

import { surah, source, verses, hasUnvalidatedVerses } from '../../content/fatiha.js';
import { audioButton } from '../../components/audioButton.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import { arabic, h, replace } from '../../components/dom.js';

/**
 * Le verset, avec un mot mis en évidence. Les mots étant séparés par des espaces,
 * chacun peut être placé dans son propre élément sans toucher à la liaison des lettres.
 * @param {import('../../content/fatiha.js').Verse} verse
 * @param {number} highlight
 */
function verseWithHighlight(verse, highlight) {
  const paragraph = arabic('p', '', { class: 'verse-text vocalized' });
  verse.words.forEach((word, i) => {
    if (i > 0) paragraph.append(' ');
    paragraph.append(
      h('span', { class: i === highlight ? 'segment is-current' : 'segment' }, word.text),
    );
  });
  return paragraph;
}

/** @type {import('../../router.js').View} */
export function fatihaView(container) {
  function sourceCredit() {
    return h(
      'p',
      { class: 'muted source-credit' },
      'Texte coranique : ',
      h('a', { href: source.url, target: '_blank', rel: 'noopener' }, source.name),
      ` (texte « ${source.text} », version ${source.textVersion}, licence ${source.license}), reproduit sans modification.`,
    );
  }

  function warning() {
    return (
      hasUnvalidatedVerses &&
      h(
        'p',
        { class: 'notice', role: 'note' },
        '⚠️ Contenu en cours de validation : les translittérations, le sens et les notes doivent encore être relus par un enseignant.',
      )
    );
  }

  /** Liste des versets. */
  function showList() {
    replace(
      container,
      h(
        'section',
        { class: 'card' },
        h('h1', null, surah.name.fr),
        arabic('p', surah.name.ar, { class: 'surah-name center' }),
        h('p', { class: 'muted' }, `Versets 1 à ${verses.length}, à lire mot par mot.`),
      ),
      warning(),
      verses.map((verse, index) =>
        h(
          'section',
          { class: 'card verse-card' },
          h(
            'div',
            { class: 'exercise-head' },
            h('h2', null, `Verset ${verse.ayah}`),
            verificationBadge(verse),
          ),
          arabic('p', verse.text, { class: 'verse-text vocalized' }),
          h('p', { class: 'reading' }, verse.transliteration),
          h(
            'button',
            { class: 'btn btn-primary', type: 'button', onclick: () => showWord(index, 0) },
            'Lire mot par mot',
          ),
        ),
      ),
      sourceCredit(),
    );
  }

  /** Lecture d'un verset, un mot mis en évidence à la fois. */
  function showWord(verseIndex, wordIndex) {
    const verse = verses[verseIndex];
    const word = verse.words[wordIndex];
    const isLastWord = wordIndex === verse.words.length - 1;
    replace(
      container,
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, `Verset ${verse.ayah}`),
        verificationBadge(verse),
        h('p', { class: 'muted' }, `Mot ${wordIndex + 1} / ${verse.words.length}`),
      ),
      h('section', { class: 'card' }, verseWithHighlight(verse, wordIndex)),
      h(
        'section',
        { class: 'card step-card', 'aria-live': 'polite' },
        arabic('p', word.text, { class: 'segment-big vocalized' }),
        h('p', { class: 'reading' }, word.transliteration),
        h('p', { class: 'muted' }, word.note),
      ),
      h(
        'div',
        { class: wordIndex > 0 ? 'pager' : 'stack' },
        wordIndex > 0 &&
          h(
            'button',
            { class: 'btn', type: 'button', onclick: () => showWord(verseIndex, wordIndex - 1) },
            '← Précédent',
          ),
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: () =>
              isLastWord ? showVerse(verseIndex) : showWord(verseIndex, wordIndex + 1),
          },
          isLastWord ? 'Lire le verset entier' : 'Mot suivant →',
        ),
      ),
      warning(),
    );
  }

  /** Le verset entier : texte, translittération, sens, audio. */
  function showVerse(verseIndex) {
    const verse = verses[verseIndex];
    const next = verses[verseIndex + 1];
    replace(
      container,
      h('h1', null, `Verset ${verse.ayah}`),
      h(
        'section',
        { class: 'card center' },
        arabic('p', verse.text, { class: 'verse-text vocalized' }),
        h('p', { class: 'reading' }, verse.transliteration),
        h('p', { class: 'translation' }, `Sens : « ${verse.meaning} »`),
        verificationBadge(verse),
        audioButton(verse),
      ),
      warning(),
      h(
        'div',
        { class: 'stack' },
        next &&
          h(
            'button',
            {
              class: 'btn btn-primary',
              type: 'button',
              onclick: () => showWord(verseIndex + 1, 0),
            },
            `Verset ${next.ayah} →`,
          ),
        h('button', { class: 'btn', type: 'button', onclick: showList }, 'Tous les versets'),
      ),
      sourceCredit(),
    );
  }

  showList();
}
