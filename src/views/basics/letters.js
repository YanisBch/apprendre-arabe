// Écrans des bases sur les lettres (v6) : la hamza, les lettres solaires et lunaires
// (leçon, classement, transformation avec ال) et les sons proches (leçon, exercice).

import { FORM_LABELS, getLetter } from '../../content/alphabet.js';
import {
  getPairLetter,
  getSoundPair,
  hamzaForms,
  soundPairIds,
  soundPairs,
  sunMoonIds,
  sunMoonLetters,
  sunMoonPool,
  sunMoonRule,
} from '../../content/basics.js';
import { audioButton, hasAudio } from '../../components/audioButton.js';
import { append, arabic, h, replace } from '../../components/dom.js';
import { richText } from '../../components/richText.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import { buildPairQuestion } from '../../core/basics/soundPairs.js';
import {
  SUN_MOON_LABELS,
  buildClassificationQuestion,
  buildTransformationQuestion,
  wordsForLetter,
} from '../../core/basics/sunMoon.js';
import { addArticle } from '../../core/grammar/article.js';
import { canPractice, getStates, recordItemAnswer } from '../../core/progress.js';
import { FORMS } from '../../core/quiz.js';
import { shuffle } from '../../core/random.js';
import { planSession } from '../../core/spacedRepetition.js';
import { canReadWords } from '../../core/unlocks.js';
import { getProgress, updateProgress } from '../../store.js';
import { renderLocked } from '../locked.js';
import { runSession } from './session.js';

/** Nombre de questions par série. */
export const BASICS_QUESTIONS_PER_SESSION = 10;

/** Nombre de mots par série pour les exercices en deux étapes. */
export const TWO_STEP_QUESTIONS_PER_SESSION = 6;

/** Lien vers un exercice, ou bouton désactivé avec le motif du blocage. */
function exerciseLink(href, label, lockedReason) {
  return lockedReason
    ? [
        h('button', { class: 'btn', type: 'button', disabled: true }, label),
        h('p', { class: 'muted' }, lockedReason),
      ]
    : h('a', { class: 'btn btn-primary', href }, label);
}

/** Paragraphes mêlant français et arabe. @param {string[]} paragraphs */
function paragraphs(list) {
  return list.map((text) => h('p', null, ...richText(text)));
}

/** Exemple : texte arabe, translittération et sens. */
function exampleLine(example, extra = null) {
  return h(
    'li',
    { class: 'example-line' },
    arabic('span', example.text, { class: 'vocalized-inline' }),
    h('span', { class: 'translit' }, example.transliteration),
    example.translation && h('span', { class: 'muted' }, `« ${example.translation} »`),
    extra,
  );
}

// ---------- La hamza ----------

/** @type {import('../../router.js').View} */
export function hamzaView(container) {
  append(
    container,
    h(
      'section',
      { class: 'card stack' },
      h('h1', null, 'La hamza (ء)'),
      h(
        'p',
        null,
        'La hamza note un coup de glotte. Elle n’est pas comptée parmi les 28 lettres de base, mais on la lit partout dans le Coran. Elle s’écrit seule ou posée sur un support : alif, wāw ou yā’.',
      ),
      h('p', { class: 'muted' }, 'Le choix du support suit une règle détaillée dans la grammaire.'),
      h('a', { class: 'btn', href: '#/grammaire/regle/hamza' }, 'Règle du support de la hamza'),
    ),
    hamzaForms.map((form) =>
      h(
        'section',
        { class: 'card', 'aria-labelledby': `hamza-${form.id}` },
        h(
          'div',
          { class: 'letter-hero' },
          arabic('span', form.char, { class: 'big-letter', 'aria-hidden': 'true' }),
          h('h2', { id: `hamza-${form.id}`, class: 'name-fr' }, form.name.fr),
          arabic('p', form.name.ar, { class: 'name-ar' }),
          verificationBadge(form),
        ),
        h('p', null, `Support : ${form.support}.`),
        h('p', null, form.note),
        h(
          'ul',
          { class: 'forms', dir: 'rtl' },
          FORMS.map((position) =>
            h(
              'li',
              null,
              form.forms[position]
                ? arabic('span', form.forms[position], { 'aria-hidden': 'true' })
                : h('span', { 'aria-hidden': 'true' }, '—'),
              h(
                'span',
                { class: 'label', dir: 'ltr' },
                form.forms[position]
                  ? FORM_LABELS[position]
                  : `${FORM_LABELS[position]} : n’existe pas`,
              ),
            ),
          ),
        ),
        h('p', null, form.pronunciation),
        h(
          'ul',
          { class: 'example-list' },
          exampleLine(form.example, verificationBadge(form.example)),
        ),
        audioButton(form),
      ),
    ),
  );
}

// ---------- Lettres solaires et lunaires ----------

/** Une ligne du tableau : la lettre, son exemple avec et sans l'article. */
function sunMoonRow(entry) {
  const letter = getLetter(entry.letterId);
  const { indefinite, translation, quran } = entry.example;
  const definite = addArticle(indefinite);
  return h(
    'li',
    { class: 'sun-moon-row', dataset: { type: entry.type } },
    arabic('span', letter.char, { class: 'sun-moon-letter', 'aria-hidden': 'true' }),
    h(
      'div',
      { class: 'sun-moon-detail' },
      h('p', { class: 'sun-moon-name' }, letter.name.fr),
      h(
        'p',
        null,
        // <bdi> : chaque mot est isolé, la flèche reste entre les deux, de gauche à droite.
        arabic('bdi', indefinite.text, { class: 'vocalized-inline' }),
        ' → ',
        arabic('bdi', definite.text, { class: 'vocalized-inline' }),
      ),
      h('p', { class: 'translit' }, `${indefinite.transliteration} → ${definite.transliteration}`),
      h(
        'p',
        { class: 'muted' },
        `« ${translation} » · mot relevé en ${quran.references.map((r) => `Coran ${r}`).join(', ')} `,
        verificationBadge(entry.example),
      ),
    ),
  );
}

/** @type {import('../../router.js').View} */
export function sunMoonLessonView(container) {
  const progress = getProgress();
  const groups = ['sun', 'moon'].map((type) => sunMoonLetters.filter((e) => e.type === type));
  append(
    container,
    h(
      'section',
      { class: 'card stack' },
      h('h1', null, sunMoonRule.title),
      verificationBadge(sunMoonRule),
      ...paragraphs(sunMoonRule.explanation),
      h(
        'div',
        { class: 'stack' },
        exerciseLink(
          '#/alphabet/solaires/classement',
          'Classer des mots',
          canPractice(progress)
            ? null
            : 'Découvrez au moins 4 lettres pour débloquer cet exercice.',
        ),
        exerciseLink(
          '#/alphabet/solaires/transformation',
          'Ajouter ال et prononcer',
          canReadWords(progress)
            ? null
            : 'Découvrez d’abord fatḥa, ḍamma, kasra et sukūn (module Harakāt).',
        ),
      ),
    ),
    groups.map((entries, i) =>
      h(
        'section',
        { class: 'card', 'aria-labelledby': `group-${i}` },
        h(
          'h2',
          { id: `group-${i}` },
          `Les 14 ${i === 0 ? 'lettres solaires ☀' : 'lettres lunaires ☾'}`,
        ),
        h('ul', { class: 'sun-moon-list' }, entries.map(sunMoonRow)),
      ),
    ),
  );
}

/** Lettres de la prochaine série, choisies par répétition espacée. */
function planSunMoon(size) {
  return planSession(getStates(getProgress(), 'sunMoon'), sunMoonIds, size, Date.now()).map(
    (x) => x.id,
  );
}

/** Un mot qui commence par la lettre, tiré au hasard. */
function pickWord(letterId) {
  return shuffle(wordsForLetter(sunMoonPool, letterId))[0];
}

/** @param {string} id @param {boolean} success */
function recordSunMoon(id, success) {
  updateProgress((p) => recordItemAnswer(p, 'sunMoon', id, success, Date.now()));
}

/** @param {string} letterId */
function describeLetter(letterId) {
  const letter = getLetter(letterId);
  return `${letter.char} ${letter.name.fr}`;
}

/** @type {import('../../router.js').View} */
export function classificationView(container) {
  if (!canPractice(getProgress())) {
    renderLocked(container, 'Classer des mots');
    return;
  }
  runSession(container, {
    title: 'Solaire ou lunaire ?',
    plan: () => planSunMoon(BASICS_QUESTIONS_PER_SESSION),
    build: (letterId) => {
      const q = buildClassificationQuestion(pickWord(letterId));
      return {
        subject: q.subject,
        steps: [{ instruction: q.instruction, choices: q.choices, correctId: q.correctId }],
        explanation: `${SUN_MOON_LABELS[q.correctId]}. ${q.explanation}`,
      };
    },
    record: recordSunMoon,
    describe: describeLetter,
    back: { href: '#/alphabet/solaires', label: 'Retour à la leçon' },
  });
}

/** @type {import('../../router.js').View} */
export function transformationView(container) {
  if (!canReadWords(getProgress())) {
    renderLocked(container, 'Ajouter ال et prononcer', {
      message: 'Découvrez d’abord fatḥa, ḍamma, kasra et sukūn.',
      href: '#/harakat/decouverte',
      linkLabel: 'Découvrir les harakāt',
    });
    return;
  }
  runSession(container, {
    title: 'Ajouter ال et prononcer',
    plan: () => planSunMoon(TWO_STEP_QUESTIONS_PER_SESSION),
    build: (letterId) => {
      const q = buildTransformationQuestion(pickWord(letterId));
      return {
        subject: q.subject,
        steps: [
          { ...q.writing, answerText: q.writing.correctId },
          { ...q.reading, answerText: q.reading.correctId },
        ],
        explanation: q.explanation,
      };
    },
    record: recordSunMoon,
    describe: describeLetter,
    back: { href: '#/alphabet/solaires', label: 'Retour à la leçon' },
  });
}

// ---------- Sons proches ----------

/** @type {import('../../router.js').View} */
export function soundPairsLessonView(container) {
  const progress = getProgress();
  append(
    container,
    h(
      'section',
      { class: 'card stack' },
      h('h1', null, 'Les sons proches'),
      h(
        'p',
        null,
        'Huit paires de lettres se ressemblent à l’oreille. Pour chacune : un repère d’articulation et deux mots qui ne diffèrent que par cette lettre.',
      ),
      h(
        'p',
        { class: 'muted' },
        'Les repères sont des approximations à faire confirmer par un enseignant : rien ne remplace l’écoute d’un récitant.',
      ),
      exerciseLink(
        '#/alphabet/sons/exercice',
        'Exercice : distinguer les sons',
        canPractice(progress) ? null : 'Découvrez au moins 4 lettres pour débloquer cet exercice.',
      ),
    ),
    soundPairs.map((pair) => {
      const [a, b] = pair.letters.map(getPairLetter);
      return h(
        'section',
        { class: 'card stack', 'aria-labelledby': `pair-${pair.id}` },
        h(
          'h2',
          { id: `pair-${pair.id}` },
          arabic('span', `${a.char} / ${b.char}`),
          ` · ${a.name.fr} et ${b.name.fr}`,
        ),
        verificationBadge(pair),
        h('p', null, pair.tip),
        h(
          'ul',
          { class: 'example-list' },
          pair.minimalPair.map((w) => exampleLine(w)),
        ),
        h('div', { class: 'row' }, audioButton(a), audioButton(b)),
      );
    }),
  );
}

/** @type {import('../../router.js').View} */
export function soundPairsExerciseView(container) {
  if (!canPractice(getProgress())) {
    renderLocked(container, 'Sons proches');
    return;
  }
  const loading = h('p', { class: 'muted' }, 'Préparation de l’exercice…');
  replace(container, loading);

  const letterIds = [...new Set(soundPairs.flatMap((p) => p.letters))];
  Promise.all(letterIds.map((id) => hasAudio(getPairLetter(id)).then((ok) => [id, ok]))).then(
    (results) => {
      if (!loading.isConnected) return; // l'apprenant a changé d'écran entre-temps
      const available = new Set(results.filter(([, ok]) => ok).map(([id]) => id));
      const modeOf = (pair) =>
        pair.letters.every((id) => available.has(id)) ? 'audio' : 'reading';
      const readingOnly = soundPairs.filter((p) => modeOf(p) === 'reading');
      runSession(container, {
        title: 'Sons proches',
        notice:
          readingOnly.length === 0
            ? null
            : readingOnly.length === soundPairs.length
              ? 'Aucun fichier audio n’est encore disponible : l’exercice se fait par la lecture des paires de mots. Le repère d’articulation est donné après chaque réponse.'
              : 'Certaines lettres n’ont pas encore d’audio : pour elles, l’exercice se fait par la lecture des paires de mots.',
        plan: () =>
          planSession(
            getStates(getProgress(), 'soundPairs'),
            soundPairIds,
            BASICS_QUESTIONS_PER_SESSION,
            Date.now(),
          ).map((x) => x.id),
        build: (pairId) => {
          const pair = getSoundPair(pairId);
          const q = buildPairQuestion(pair, {
            allPairs: soundPairs,
            getLetter: getPairLetter,
            mode: modeOf(pair),
          });
          return {
            subject: q.subject,
            audio: q.audioOf,
            steps: [{ instruction: q.instruction, choices: q.choices, correctId: q.correctId }],
            explanation: q.explanation,
          };
        },
        record: (pairId, success) =>
          updateProgress((p) => recordItemAnswer(p, 'soundPairs', pairId, success, Date.now())),
        describe: (pairId) => {
          const [a, b] = getSoundPair(pairId).letters.map(getPairLetter);
          return `${a.char} / ${b.char} (${a.name.fr} et ${b.name.fr})`;
        },
        back: { href: '#/alphabet/sons', label: 'Retour aux sons proches' },
      });
    },
  );
}
