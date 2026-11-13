// Explication d'une règle : le texte de la règle, puis deux exemples.
// Afficher la fiche marque la règle comme découverte (elle entre dans les révisions).

import { irabPanel } from '../../components/irabPanel.js';
import { splitQuranWords } from '../../core/quranText.js';
import { getRule, getRuleNeighbors, rules } from '../../content/grammar.js';
import { audioButton } from '../../components/audioButton.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import { append, arabic, h } from '../../components/dom.js';
import { highlightedText } from '../../components/highlightedText.js';
import { simplifiedText } from '../../components/simplifiedText.js';
import { richText } from '../../components/richText.js';
import { markItemSeen } from '../../core/progress.js';
import { canStudyGrammar } from '../../core/unlocks.js';
import { navigate } from '../../router.js';
import { getProgress, updateProgress } from '../../store.js';
import { renderLocked } from '../locked.js';

const MODE_LINKS = {
  application: ['#/grammaire/application', 'Application'],
  identification: ['#/grammaire/identification', 'Identification'],
  pause: ['#/grammaire/pause', 'Lecture en pause'],
};

/**
 * Sans identifiant : première règle non encore vue.
 * @type {import('../../router.js').View}
 */
export function ruleStartView() {
  const states = getProgress().grammar ?? {};
  const next = rules.find((r) => !states[r.id]) ?? rules[0];
  navigate(`/grammaire/regle/${next.id}`);
}

/** Un exemple : arabe, translittération, traduction, note, audio et provenance. */
function exampleCard(example, index) {
  return h(
    'section',
    { class: 'card example-card' },
    h(
      'div',
      { class: 'exercise-head' },
      h('h2', null, `Exemple ${index + 1}`),
      verificationBadge(example),
    ),
    example.kind === 'verse'
      ? [highlightedText(example.textUthmani, example.focus), simplifiedText(example.text)]
      : arabic('p', example.text, { class: 'example-text vocalized' }),
    h('p', { class: 'reading center' }, example.transliteration),
    h('p', { class: 'translation center' }, `« ${example.translation} »`),
    h('p', null, richText(example.note)),
    // v7 : iʿrāb de certains mots du verset, dans un encart discret sous chaque mot.
    example.wordsIrab &&
      h(
        'div',
        { class: 'words-irab' },
        example.wordsIrab.map((w) =>
          h(
            'div',
            { class: 'word-irab' },
            arabic('p', splitQuranWords(example.textUthmani ?? example.text)[w.index], {
              class: 'vocalized-inline word-irab-text',
            }),
            irabPanel({ irab: w.irab }),
          ),
        ),
      ),
    audioButton(example, { loop: example.kind === 'verse' }),
    h(
      'p',
      { class: 'muted source-credit' },
      `Source : ${example.kind === 'verse' ? `${example.sourceUthmani} ; ` : ''}${example.source}`,
    ),
  );
}

/** @type {import('../../router.js').View} */
export function ruleView(container, { id }) {
  if (!canStudyGrammar(getProgress())) {
    renderLocked(container, 'Grammaire', {
      message:
        'La grammaire se débloque avec la lecture : découvrez la fatḥa, la ḍamma, la kasra et le sukūn.',
      href: '#/harakat/decouverte',
      linkLabel: 'Découvrir les harakāt',
    });
    return;
  }
  const rule = getRule(id);
  if (!rule) {
    navigate('/grammaire');
    return;
  }
  updateProgress((p) => markItemSeen(p, 'grammar', rule.id, Date.now()));
  const { previous, next } = getRuleNeighbors(rule.id);

  append(
    container,
    h('p', { class: 'muted' }, `Règle ${rule.order} sur ${rules.length}`),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'rule-title' },
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', { id: 'rule-title' }, rule.title),
        verificationBadge(rule),
      ),
      h('p', { class: 'rule-summary' }, richText(rule.summary)),
      rule.explanation.map((paragraph) => h('p', null, richText(paragraph))),
    ),
    rule.examples.map(exampleCard),
    h(
      'section',
      { class: 'card stack' },
      h('h2', null, 'S’entraîner'),
      rule.modes.map((mode) =>
        h('a', { class: 'btn', href: MODE_LINKS[mode][0] }, MODE_LINKS[mode][1]),
      ),
    ),
    h(
      'nav',
      { class: 'pager', 'aria-label': 'Règles voisines' },
      previous
        ? h('a', { class: 'btn', href: `#/grammaire/regle/${previous.id}` }, '← Précédente')
        : h('span'),
      next
        ? h('a', { class: 'btn btn-primary', href: `#/grammaire/regle/${next.id}` }, 'Suivante →')
        : h('a', { class: 'btn btn-primary', href: '#/grammaire' }, 'Terminer'),
    ),
  );
}
