// Réglages (v8) : thème (comme l'appareil, clair, sombre), taille du texte arabe, et rappel des
// raccourcis clavier. Les réglages sont enregistrés avec la progression.
// v10 : s'y ajoute « Ma progression » (statistiques, sauvegarde, test de positionnement,
// réinitialisation), qui n'est plus sur l'accueil.

import { verses } from '../content/fatiha.js';
import { arabic, h, replace } from '../components/dom.js';
import {
  ARABIC_SCALES,
  THEMES,
  applyPreferences,
  formatScale,
  getArabicScale,
  getTheme,
  setTheme,
  stepArabicScale,
} from '../core/preferences.js';
import { SHORTCUTS } from '../core/shortcuts.js';
import { navigate } from '../router.js';
import { getProgress, resetProgress, updateProgress } from '../store.js';

/** @type {import('../router.js').View} */
export function settingsView(container) {
  function render() {
    const progress = getProgress();
    const theme = getTheme(progress);
    const scale = getArabicScale(progress);
    const change = (updater) => {
      updateProgress(updater);
      applyPreferences(getProgress());
      render();
    };

    replace(
      container,
      h('h1', null, 'Réglages'),
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'theme-title' },
        h('h2', { id: 'theme-title' }, 'Thème'),
        h('p', { class: 'muted' }, 'Le thème sombre repose les yeux pendant les longues lectures.'),
        h(
          'div',
          { class: 'rate-selector', role: 'group', 'aria-labelledby': 'theme-title' },
          Object.entries(THEMES).map(([id, label]) =>
            h(
              'button',
              {
                class: 'rate-option',
                type: 'button',
                'aria-pressed': String(theme === id),
                onclick: () => change((p) => setTheme(p, id)),
              },
              label,
            ),
          ),
        ),
      ),
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'size-title' },
        h('h2', { id: 'size-title' }, 'Taille du texte arabe'),
        h(
          'div',
          { class: 'row wrap' },
          h(
            'button',
            {
              class: 'btn',
              type: 'button',
              disabled: scale === ARABIC_SCALES[0],
              'aria-label': 'Texte arabe plus petit',
              onclick: () => change((p) => stepArabicScale(p, -1)),
            },
            'A−',
          ),
          h('p', { class: 'repeat-count', 'aria-live': 'polite' }, formatScale(scale)),
          h(
            'button',
            {
              class: 'btn',
              type: 'button',
              disabled: scale === ARABIC_SCALES.at(-1),
              'aria-label': 'Texte arabe plus grand',
              onclick: () => change((p) => stepArabicScale(p, 1)),
            },
            'A+',
          ),
        ),
        arabic('p', verses[0].textUthmani, { class: 'settings-preview vocalized' }),
        h(
          'p',
          { class: 'muted' },
          'S’applique à tout le texte arabe des écrans (lettres, mots, versets).',
        ),
      ),
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'keys-title' },
        h('h2', { id: 'keys-title' }, 'Raccourcis clavier'),
        h(
          'p',
          { class: 'muted' },
          'Sur ordinateur, dans les écrans « Écouter et répéter » et « Lecture libre ».',
        ),
        h(
          'dl',
          { class: 'shortcuts' },
          SHORTCUTS.map((s) => [
            h(
              'dt',
              null,
              s.keys.flatMap((k, i) => [i > 0 && ' ou ', h('kbd', null, k)]),
            ),
            h('dd', null, s.label),
          ]),
        ),
      ),
      // v10 : ce qui touche aux données quitte l'accueil pour les réglages.
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': 'data-title' },
        h('h2', { id: 'data-title' }, 'Ma progression'),
        h('a', { class: 'btn', href: '#/statistiques' }, 'Mes statistiques'),
        h('a', { class: 'btn', href: '#/sauvegarde' }, 'Exporter ou importer ma progression'),
        h('a', { class: 'btn', href: '#/positionnement' }, 'Test de positionnement'),
        h(
          'button',
          {
            class: 'btn btn-danger',
            type: 'button',
            onclick: () => {
              if (
                window.confirm('Effacer toute votre progression ? Cette action est définitive.')
              ) {
                resetProgress();
                applyPreferences(getProgress());
                navigate('/');
              }
            },
          },
          'Réinitialiser ma progression',
        ),
      ),
    );
  }
  render();
}
