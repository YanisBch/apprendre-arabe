// Page « Comprendre » (v12) : part des mots du Coran déjà compris, exercices de sens et
// sourates expliquées mot à mot. Accessible sans condition : la translittération est toujours
// donnée, on peut donc commencer à comprendre avant de savoir lire couramment.

import { arabic, h, replace } from '../../components/dom.js';
import {
  affixKeys,
  lexicon,
  quranWordCount,
  surahVerseKeys,
  surahs,
  wordKeys,
} from '../../content/comprehension.js';
import {
  countUnderstood,
  formatPercent,
  meaningStatus,
  quranCoverage,
  wordKey,
} from '../../core/comprehension.js';
import { getProgress } from '../../store.js';

const STATUS_LABELS = { new: 'pas encore vu', learning: 'en cours', mastered: 'compris' };

/** @type {import('../../router.js').View} */
export function comprehensionHubView(container) {
  const progress = getProgress();
  const coverage = quranCoverage(progress, lexicon, quranWordCount);
  const reachable = Math.floor((lexicon.reduce((n, e) => n + e.count, 0) / quranWordCount) * 100);

  const exercise = (href, label, description, done, total, primary) =>
    h(
      'div',
      { class: 'hub-entry' },
      h('a', { class: primary ? 'btn btn-primary' : 'btn', href }, label),
      h('p', { class: 'muted' }, `${description} ${done} compris sur ${total}.`),
    );

  replace(
    container,
    h(
      'section',
      { class: 'card mastery' },
      h('h1', null, 'Comprendre le Coran'),
      h('p', { class: 'mastery-percent' }, formatPercent(coverage)),
      h('p', null, 'des mots du Coran compris'),
      h(
        'div',
        {
          class: 'progress-bar',
          role: 'progressbar',
          'aria-label': 'Part des mots du Coran compris',
          'aria-valuemin': 0,
          'aria-valuemax': 100,
          'aria-valuenow': coverage,
        },
        h('span', { style: `width: ${coverage}%` }),
      ),
      h(
        'p',
        { class: 'muted small' },
        `Les ${lexicon.length} mots de ce module couvrent environ ${reachable} % du texte. Un mot est compris après deux bonnes réponses sans erreur. Comprendre un verset demande aussi la grammaire et le contexte.`,
      ),
    ),
    h(
      'section',
      { class: 'card stack', 'aria-label': 'Exercices' },
      exercise(
        '#/comprendre/mots',
        'Apprendre les mots fréquents',
        'Du plus fréquent au moins fréquent.',
        countUnderstood(progress, wordKeys),
        lexicon.length,
        true,
      ),
      exercise(
        '#/comprendre/morceaux',
        'Reconnaître les morceaux collés',
        '« Et », « pour », « ton », « nous »… se collent au mot en arabe.',
        countUnderstood(progress, affixKeys),
        affixKeys.length,
        false,
      ),
    ),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'surahs-title' },
      h('h2', { id: 'surahs-title' }, 'Les sourates, mot à mot'),
      h(
        'ul',
        { class: 'surah-list' },
        surahs.map((surah) => {
          const keys = surahVerseKeys(surah);
          const done = countUnderstood(progress, keys);
          return h(
            'li',
            null,
            h(
              'a',
              { href: `#/comprendre/sourate/${surah.number}` },
              h(
                'span',
                null,
                h('strong', null, `${surah.number}. ${surah.name.transliteration}`),
                h('span', { class: 'muted small' }, surah.name.fr),
                h(
                  'span',
                  { class: 'small surah-count', dataset: { done: String(done === keys.length) } },
                  done === keys.length
                    ? '✓ Tous les versets compris'
                    : `${done} verset${done > 1 ? 's' : ''} compris sur ${keys.length}`,
                ),
              ),
              arabic('span', surah.name.ar, { class: 'surah-list-ar' }),
            ),
          );
        }),
      ),
    ),
    h(
      'details',
      { class: 'card' },
      h('summary', null, `Voir les ${lexicon.length} mots et leur sens`),
      h(
        'ul',
        { class: 'lesson-items lexicon-list' },
        lexicon.map((e) => {
          const status = meaningStatus(progress, wordKey(e.id));
          return h(
            'li',
            { dataset: { status } },
            arabic('span', e.text, { class: 'vocalized-inline' }),
            h('span', { class: 'translit' }, e.transliteration),
            h('span', null, e.meaning),
            h('span', { class: 'lexicon-status small' }, STATUS_LABELS[status]),
          );
        }),
      ),
    ),
  );
}
