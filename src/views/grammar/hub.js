// Page du module Grammaire : indicateur, exercices et liste des 9 règles.

import { ruleIds, rules, rulesForMode } from '../../content/grammar.js';
import { h } from '../../components/dom.js';
import { computeCollectionStats, getStates, letterStatus } from '../../core/progress.js';
import { canPracticeRules, canStudyGrammar } from '../../core/unlocks.js';
import { getProgress } from '../../store.js';
import { renderHub } from '../hub.js';

const STATUS_LABELS = { new: 'pas encore vue', learning: 'en cours', mastered: 'maîtrisée' };
const READING_REQUIRED =
  'Débloquez d’abord la lecture : découvrez la fatḥa, la ḍamma, la kasra et le sukūn.';

/** @type {import('../../router.js').View} */
export function grammarHubView(container) {
  const progress = getProgress();
  const states = getStates(progress, 'grammar');
  const open = canStudyGrammar(progress);
  const modeLock = (mode, label) => {
    if (!open) return READING_REQUIRED;
    return canPracticeRules(progress, rulesForMode(mode))
      ? null
      : `Lisez d’abord l’explication d’une règle travaillée ici (${label}).`;
  };

  renderHub(container, {
    title: 'Grammaire',
    intro: 'Les bases de grammaire utiles pour lire le Coran.',
    meterLabel: 'Grammaire',
    stats: computeCollectionStats(progress, 'grammar', ruleIds, Date.now()),
    entries: [
      {
        href: '#/grammaire/regle',
        label: 'Explication',
        description: 'Une règle, puis deux exemples.',
        lockedReason: open ? null : READING_REQUIRED,
      },
      {
        href: '#/grammaire/application',
        label: 'Application',
        description: 'Transformer un mot : ajouter l’article, mettre à l’indéfini.',
        lockedReason: modeLock('application', 'article ou tanwīn'),
      },
      {
        href: '#/grammaire/identification',
        label: 'Identification',
        description:
          'Repérer le genre, le nombre, la lettre solaire ou lunaire, la hamza, un pronom.',
        lockedReason: modeLock('identification', 'article, hamza, genre, nombre ou pronoms'),
      },
      {
        href: '#/grammaire/pause',
        label: 'Lecture en pause',
        description: 'Lire un mot en liaison, puis en s’arrêtant à la fin.',
        lockedReason: modeLock('pause', 'pause ou tā’ marbūṭa'),
      },
      // v7 : iʿrāb
      {
        href: '#/grammaire/accord',
        label: 'Accord : désinence et fonction',
        description: 'Choisir la voyelle finale d’un nom selon sa fonction (sujet, complément…).',
        lockedReason: open ? null : READING_REQUIRED,
      },
      {
        href: '#/grammaire/modes',
        label: 'Modes du verbe',
        description: 'Indicatif, subjonctif, jussif : les reconnaître dans des versets.',
        lockedReason: open ? null : READING_REQUIRED,
      },
    ],
    extra: h(
      'section',
      { class: 'card', 'aria-labelledby': 'rules-title' },
      h('h2', { id: 'rules-title' }, 'Les 9 règles'),
      h(
        'ol',
        { class: 'rule-list' },
        rules.map((rule) => {
          const status = letterStatus(states[rule.id]);
          return h(
            'li',
            { dataset: { status } },
            open
              ? h('a', { href: `#/grammaire/regle/${rule.id}` }, rule.title)
              : h('span', null, rule.title),
            h('span', { class: 'rule-status' }, STATUS_LABELS[status]),
          );
        }),
      ),
    ),
  });
}
