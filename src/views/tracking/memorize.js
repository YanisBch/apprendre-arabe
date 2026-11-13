// Mode mémorisation (v8) : les mots du verset sont masqués un par un, à chaque tour, de la fin
// vers le début. On récite, on vérifie (un mot touché se dévoile), puis on masque un mot de
// plus. Au dernier tour, l'apprenant indique s'il a récité sans aide (carnet de révision).

import { surah, verses } from '../../content/fatiha.js';
import { arabic, h, replace } from '../../components/dom.js';
import { isFinalRound, maskedIndices } from '../../core/memorize.js';
import { recordVerseReading } from '../../core/notebook.js';
import { splitQuranWords } from '../../core/quranText.js';
import { navigate } from '../../router.js';
import { updateProgress } from '../../store.js';

/** @type {import('../../router.js').View} */
export function memorizeView(container, { id } = {}) {
  const verse = verses.find((v) => v.id === id) ?? null;
  if (!verse) {
    navigate(`/lecture/memoriser/${verses[0].id}`);
    return;
  }
  const words = splitQuranWords(verse.textUthmani ?? verse.text);
  let round = 0;
  const revealed = new Set();

  function render() {
    const masked = maskedIndices(words.length, round);
    const line = arabic('p', '', { class: 'verse-text vocalized memorize-verse' });
    words.forEach((word, i) => {
      if (i > 0) line.append(' ');
      if (!masked.has(i) || revealed.has(i)) {
        line.append(
          h('span', { class: revealed.has(i) ? 'segment is-revealed' : 'segment' }, word),
        );
        return;
      }
      line.append(
        h(
          'button',
          {
            class: 'masked-word',
            type: 'button',
            'aria-label': `Mot ${i + 1} masqué : toucher pour le voir`,
            onclick: () => {
              revealed.add(i);
              render();
            },
          },
          // Le mot reste dans le bouton, invisible, pour garder sa largeur.
          h('span', { 'aria-hidden': 'true' }, word),
        ),
      );
    });

    const final = isFinalRound(words.length, round);
    replace(
      container,
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Mémoriser'),
        h('p', { class: 'muted' }, `${surah.name.fr} · verset ${verse.ayah}`),
      ),
      h(
        'p',
        { class: 'instruction' },
        round === 0
          ? 'Lisez le verset plusieurs fois. À chaque tour, un mot de plus sera masqué, en partant de la fin.'
          : `Tour ${round} : récitez le verset en entier. Touchez un mot masqué pour vérifier.`,
      ),
      h('section', { class: 'card center', 'aria-label': 'Verset' }, line),
      h(
        'section',
        { class: 'card stack' },
        h('p', { class: 'muted' }, `${masked.size} mot(s) masqué(s) sur ${words.length}.`),
        !final &&
          h(
            'button',
            {
              class: 'btn btn-primary',
              type: 'button',
              onclick: () => {
                round += 1;
                revealed.clear();
                render();
              },
            },
            round === 0 ? 'Commencer : masquer un mot' : 'Tour suivant : masquer un mot de plus',
          ),
        final && [
          h('p', null, 'Tout le verset est masqué. L’avez-vous récité sans aide ?'),
          h(
            'div',
            { class: 'row wrap' },
            h(
              'button',
              {
                class: 'btn btn-primary',
                type: 'button',
                onclick: () => finish(revealed.size === 0, revealed.size > 0),
              },
              revealed.size === 0 ? 'Oui, sans aide' : 'Oui, mais j’ai regardé un mot',
            ),
            h(
              'button',
              { class: 'btn', type: 'button', onclick: () => finish(false, false) },
              'Pas encore',
            ),
          ),
        ],
        h(
          'button',
          {
            class: 'btn',
            type: 'button',
            onclick: () => {
              round = 0;
              revealed.clear();
              render();
            },
          },
          'Recommencer',
        ),
        h('a', { class: 'btn', href: `#/lecture/ecouter/${verse.id}` }, 'Revenir à l’écoute'),
      ),
    );
  }

  /**
   * @param {boolean} ok - récité sans aide
   * @param {boolean} peeked - récité, mais avec un coup d'œil (compte comme une aide)
   */
  function finish(ok, peeked) {
    updateProgress((p) => recordVerseReading(p, verse.id, ok, Date.now()));
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, ok ? 'Bravo !' : peeked ? 'Presque !' : 'Ce sera pour la prochaine fois'),
        h(
          'p',
          null,
          ok
            ? 'Le verset reviendra plus tard dans le carnet de révision, pour le garder en mémoire.'
            : peeked
              ? 'Un coup d’œil compte comme une aide : le verset reste à revoir dans le carnet de révision.'
              : 'Le verset reste à revoir dans le carnet de révision.',
        ),
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: () => {
              round = 0;
              revealed.clear();
              render();
            },
          },
          'Recommencer ce verset',
        ),
        h('a', { class: 'btn', href: '#/carnet' }, 'Carnet de révision'),
      ),
    );
  }

  render();
}
