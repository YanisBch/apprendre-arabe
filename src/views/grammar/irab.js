// Exercices d'iʿrāb (v7) : accord de la désinence selon la fonction, et modes du verbe
// (indicatif, subjonctif, jussif) reconnus dans des versets.
// Les réponses sont enregistrées dans la collection « irab » (répétition espacée) et les
// éléments ratés entrent dans « Revoir les erreurs ».

import {
  accordCases,
  accordFunctions,
  accordItemIds,
  accordItemNouns,
  accordRule,
  availableMoods,
  lookupVerse,
  moodItemIds,
  moodsReady,
  verbMoodsRule,
  versesToImport,
} from '../../content/irab.js';
import { arabic, h, replace } from '../../components/dom.js';
import { richText } from '../../components/richText.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import { buildAccordQuestion } from '../../core/grammar/accord.js';
import { MOODS, buildMoodQuestion } from '../../core/grammar/verbMoods.js';
import { getStates, recordItemAnswer } from '../../core/progress.js';
import { planSession } from '../../core/spacedRepetition.js';
import { canStudyGrammar } from '../../core/unlocks.js';
import { getProgress, updateProgress } from '../../store.js';
import { renderLocked } from '../locked.js';
import { runSession } from '../basics/session.js';

/** Nombre de questions par série. */
export const IRAB_QUESTIONS_PER_SESSION = 10;

const BACK = { href: '#/grammaire', label: 'Retour à la grammaire' };
const LOCKED = {
  message: 'Débloquez d’abord la lecture : découvrez la fatḥa, la ḍamma, la kasra et le sukūn.',
  href: '#/harakat/decouverte',
  linkLabel: 'Découvrir les harakāt',
};

/** Règle repliée au-dessus d'un exercice. */
function ruleSummary(rule) {
  return h(
    'details',
    { class: 'card rule-summary' },
    h('summary', null, rule.title, ' ', verificationBadge(rule)),
    rule.explanation.map((p) => h('p', null, ...richText(p))),
  );
}

/** @param {string[]} ids */
function plan(ids) {
  return planSession(
    getStates(getProgress(), 'irab'),
    ids,
    IRAB_QUESTIONS_PER_SESSION,
    Date.now(),
  ).map((x) => x.id);
}

/** @param {string} id @param {boolean} success */
function record(id, success) {
  updateProgress((p) => recordItemAnswer(p, 'irab', id, success, Date.now()));
}

// ---------- Accord ----------

/** @type {import('../../router.js').View} */
export function accordView(container) {
  if (!canStudyGrammar(getProgress())) {
    renderLocked(container, 'Accord', LOCKED);
    return;
  }
  const fnOf = (itemId) => accordFunctions.find((f) => `accord:${f.id}` === itemId);
  runSession(container, {
    title: 'Accord : désinence et fonction',
    plan: () => plan(accordItemIds),
    build: (itemId) => {
      const q = buildAccordQuestion(fnOf(itemId), accordItemNouns, accordCases);
      return {
        subject: q.subject,
        steps: [{ instruction: q.instruction, choices: q.choices, correctId: q.correctId }],
        explanation: q.explanation,
      };
    },
    record,
    describe: (itemId) => `${fnOf(itemId).label} (${fnOf(itemId).term})`,
    back: BACK,
    intro: ruleSummary(accordRule),
  });
}

// ---------- Modes du verbe ----------

/** Le verset, le verbe en surbrillance et sa particule soulignée. */
function verseWithFocus(question) {
  const line = arabic('p', '', { class: 'verse-text vocalized mood-verse' });
  question.words.forEach((word, i) => {
    if (i > 0) line.append(' ');
    const cls =
      i === question.focus
        ? 'segment is-current'
        : i === question.markerIndex
          ? 'segment is-marker'
          : 'segment';
    line.append(h('span', { class: cls }, word));
  });
  return h(
    'section',
    { class: 'card center', 'aria-label': 'Verset' },
    line,
    h('p', { class: 'muted' }, `Coran ${question.ref} · texte Tanzil, reproduit sans modification`),
  );
}

/** @type {import('../../router.js').View} */
export function verbMoodsView(container) {
  if (!canStudyGrammar(getProgress())) {
    renderLocked(container, 'Modes du verbe', LOCKED);
    return;
  }
  if (!moodsReady) {
    replace(
      container,
      h('h1', null, 'Modes du verbe'),
      ruleSummary(verbMoodsRule),
      h(
        'section',
        { class: 'card stack' },
        h('h2', null, 'Exercice pas encore disponible'),
        h(
          'p',
          null,
          `L’exercice utilise des verbes tirés de versets qui ne sont pas encore dans l’application. Leur texte n’est jamais saisi à la main : il doit être importé depuis Tanzil (${versesToImport.length} versets : ${versesToImport.join(', ')}).`,
        ),
        h('p', { class: 'muted' }, 'Marche à suivre : README, section « Importer des versets ».'),
        h(
          'p',
          { class: 'muted' },
          `Déjà disponibles : ${availableMoods.length} verbe(s), à l’${MOODS.indicatif.label.toLowerCase()} seulement.`,
        ),
        h('a', { class: 'btn', href: BACK.href }, BACK.label),
      ),
    );
    return;
  }
  const itemOf = (itemId) => availableMoods.find((i) => `mode:${i.id}` === itemId);
  runSession(container, {
    title: 'Modes du verbe',
    plan: () => plan(moodItemIds),
    build: (itemId) => {
      const q = buildMoodQuestion(itemOf(itemId), lookupVerse);
      return {
        subjectNode: verseWithFocus(q),
        steps: [{ instruction: q.instruction, choices: q.choices, correctId: q.correctId }],
        explanation: q.explanation,
      };
    },
    record,
    describe: (itemId) => `Coran ${itemOf(itemId).ref}, mot ${itemOf(itemId).wordIndex + 1}`,
    back: BACK,
    intro: ruleSummary(verbMoodsRule),
  });
}
