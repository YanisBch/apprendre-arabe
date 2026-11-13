// Écrans des bases sur les voyelles (v6) : leçon (voyelles brèves sur chaque lettre,
// voyelles longues, brève ou longue, signes d'appui), identifier et lire une voyelle,
// dictée des voyelles, erreurs fréquentes.

import { getLetter, letters } from '../../content/alphabet.js';
import { vowelLessons } from '../../content/basics.js';
import { getHaraka, harakat } from '../../content/harakat.js';
import { getWord, wordIds, words } from '../../content/words.js';
import { notedWordIds } from '../../core/notebook.js';
import { audioButton } from '../../components/audioButton.js';
import { append, arabic, h, replace } from '../../components/dom.js';
import { verificationBadge } from '../../components/verificationBadge.js';
import {
  assembleVocalization,
  buildCorrectionQuestion,
  buildVocalizationDictation,
  checkVocalization,
} from '../../core/basics/vocalization.js';
import {
  LONG_OF,
  SHORT_VOWEL_IDS,
  buildLengthQuestion,
  buildVowelQuestion,
  shortLongPairs,
  shortVowelTable,
} from '../../core/basics/vowels.js';
import { canCarryHaraka } from '../../core/harakat.js';
import { getStates, recordItemAnswer } from '../../core/progress.js';
import { shuffle } from '../../core/random.js';
import { planSession } from '../../core/spacedRepetition.js';
import { MIN_HARAKAT_FOR_EXERCISES, canPracticeHarakat, canReadWords } from '../../core/unlocks.js';
import { getProgress, updateProgress } from '../../store.js';
import { renderLocked } from '../locked.js';
import { BASICS_QUESTIONS_PER_SESSION, TWO_STEP_QUESTIONS_PER_SESSION } from './letters.js';
import { runSession } from './session.js';

/** Nombre de mots par série de dictée. */
export const DICTATION_WORDS_PER_SESSION = 5;

/** Les six syllabes travaillées : trois voyelles brèves et leurs longues. */
const VOWEL_ITEM_IDS = [...SHORT_VOWEL_IDS, ...Object.values(LONG_OF)];

const BACK_TO_HARAKAT = { href: '#/harakat', label: 'Retour aux harakāt' };

const READING_LOCKED = {
  message: 'Découvrez d’abord fatḥa, ḍamma, kasra et sukūn.',
  href: '#/harakat/decouverte',
  linkLabel: 'Découvrir les harakāt',
};

/** Exemple : texte arabe, translittération, sens et note éventuelle. */
function exampleItem(example) {
  return h(
    'li',
    { class: 'example-line' },
    arabic('span', example.text, { class: 'vocalized-inline' }),
    h('span', { class: 'translit' }, example.transliteration),
    h('span', { class: 'muted' }, `« ${example.translation} »`),
    example.note && h('span', { class: 'example-note' }, example.note),
  );
}

// ---------- Leçon ----------

/** @type {import('../../router.js').View} */
export function vowelsLessonView(container) {
  const progress = getProgress();
  const shortVowels = SHORT_VOWEL_IDS.map(getHaraka);
  const kaf = getLetter(vowelLessons.shortLong.letterId);
  const table = shortVowelTable(letters, harakat);
  const link = (href, label, locked) =>
    locked
      ? h('button', { class: 'btn', type: 'button', disabled: true, title: locked }, label)
      : h('a', { class: 'btn btn-primary', href }, label);

  append(
    container,
    h(
      'section',
      { class: 'card stack' },
      h('h1', null, 'Voyelles et signes d’appui'),
      h(
        'p',
        null,
        'Les bases de la lecture : les trois voyelles brèves, les voyelles longues, puis les signes qui s’ajoutent aux lettres (sukūn, shadda, tanwīn).',
      ),
      h(
        'div',
        { class: 'row wrap' },
        link(
          '#/harakat/lire',
          'Identifier et lire',
          canPracticeHarakat(progress)
            ? null
            : `Découvrez au moins ${MIN_HARAKAT_FOR_EXERCISES} signes.`,
        ),
        link(
          '#/harakat/dictee',
          'Dictée des voyelles',
          canReadWords(progress) ? null : READING_LOCKED.message,
        ),
        link(
          '#/harakat/erreurs',
          'Erreurs fréquentes',
          canReadWords(progress) ? null : READING_LOCKED.message,
        ),
      ),
    ),

    // Voyelles brèves
    h(
      'section',
      { class: 'card stack', 'aria-labelledby': 'short-title' },
      h('h2', { id: 'short-title' }, 'Les trois voyelles brèves'),
      verificationBadge(vowelLessons.shortVowels),
      h('p', null, vowelLessons.shortVowels.intro),
      h(
        'ul',
        { class: 'vowel-cards' },
        shortVowels.map((v) =>
          h(
            'li',
            null,
            arabic('span', v.example.text, { class: 'vowel-big', 'aria-hidden': 'true' }),
            h('strong', null, `${v.name.fr} `),
            arabic('span', v.name.ar),
            h('span', { class: 'muted' }, ` · ${v.position}`),
            h('span', null, ` · ${v.sound}`),
          ),
        ),
      ),
      h(
        'details',
        null,
        h('summary', null, 'Les trois voyelles sur chaque lettre (27 lettres)'),
        h(
          'table',
          { class: 'vowel-table' },
          h(
            'thead',
            null,
            h(
              'tr',
              null,
              h('th', { scope: 'col' }, 'Lettre'),
              shortVowels.map((v) => h('th', { scope: 'col' }, v.name.fr)),
            ),
          ),
          h(
            'tbody',
            null,
            table.map((row) =>
              h(
                'tr',
                null,
                h('th', { scope: 'row' }, arabic('span', row.char), ` ${row.name}`),
                row.examples.map((e) =>
                  h(
                    'td',
                    null,
                    arabic('span', e.text, { class: 'vocalized-inline' }),
                    h('span', { class: 'translit' }, e.transliteration),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),

    // Voyelles longues
    h(
      'section',
      { class: 'card stack', 'aria-labelledby': 'long-title' },
      h('h2', { id: 'long-title' }, 'Les voyelles longues : alif, wāw, yā’'),
      vowelLessons.longVowels.map((v) => {
        const letter = getLetter(v.letterId);
        return h(
          'article',
          { class: 'stack' },
          h('h3', null, arabic('span', letter.char), ` ${letter.name.fr}`),
          verificationBadge(v),
          h('p', null, h('strong', null, 'Comme lettre : '), v.asLetter),
          h('p', null, h('strong', null, 'Comme signe : '), v.asSign),
          h('ul', { class: 'example-list' }, v.examples.map(exampleItem)),
        );
      }),
    ),

    // Brève ou longue
    h(
      'section',
      { class: 'card stack', 'aria-labelledby': 'shortlong-title' },
      h('h2', { id: 'shortlong-title' }, 'Brève ou longue ?'),
      verificationBadge(vowelLessons.shortLong),
      h('p', null, vowelLessons.shortLong.intro),
      h(
        'ul',
        { class: 'example-list' },
        shortLongPairs(kaf, harakat).map((pair) =>
          h(
            'li',
            { class: 'example-line' },
            arabic('span', pair.short.text, { class: 'vocalized-inline' }),
            h('span', { class: 'translit' }, pair.short.transliteration),
            ' / ',
            arabic('span', pair.long.text, { class: 'vocalized-inline' }),
            h('span', { class: 'translit' }, pair.long.transliteration),
          ),
        ),
      ),
      h(
        'ul',
        { class: 'example-list' },
        vowelLessons.shortLong.wordPairs.flatMap((p) => [
          exampleItem(p.short),
          exampleItem(p.long),
        ]),
      ),
    ),

    // Signes d'appui
    vowelLessons.supportSigns.map((sign) =>
      h(
        'section',
        { class: 'card stack', 'aria-labelledby': `sign-${sign.id}` },
        h('h2', { id: `sign-${sign.id}` }, sign.title),
        verificationBadge(sign),
        h('p', null, sign.explanation),
        h('ul', { class: 'example-list' }, sign.examples.map(exampleItem)),
        sign.sunMoonLink &&
          h('a', { class: 'btn', href: '#/alphabet/solaires' }, 'Les lettres solaires et lunaires'),
      ),
    ),
  );
}

// ---------- Identifier et lire ----------

/** Lettres supports : celles déjà découvertes (au moins 4), sinon toutes. */
function carrierLetters() {
  const seen = getStates(getProgress(), 'letters');
  const known = letters.filter((l) => seen[l.id] && canCarryHaraka(l));
  return known.length >= 4 ? known : letters.filter(canCarryHaraka);
}

/** @type {import('../../router.js').View} */
export function vowelReadingView(container) {
  if (!canPracticeHarakat(getProgress())) {
    renderLocked(container, 'Identifier et lire', {
      message: `Découvrez au moins ${MIN_HARAKAT_FOR_EXERCISES} signes pour débloquer cet exercice.`,
      href: '#/harakat/decouverte',
      linkLabel: 'Découvrir les harakāt',
    });
    return;
  }
  runSession(container, {
    title: 'Identifier et lire',
    plan: () =>
      planSession(
        getStates(getProgress(), 'harakat'),
        VOWEL_ITEM_IDS,
        BASICS_QUESTIONS_PER_SESSION,
        Date.now(),
      ).map((x) => x.id),
    build: (harakaId) => {
      const [letter] = shuffle(carrierLetters());
      if (SHORT_VOWEL_IDS.includes(harakaId)) {
        const q = buildVowelQuestion(letter, harakat, Math.random, harakaId);
        return {
          subject: { text: q.text },
          steps: [
            { ...q.identify, answerText: getHaraka(q.identify.correctId).name.fr },
            { ...q.read, answerText: q.read.correctId },
          ],
          explanation: q.explanation,
        };
      }
      const q = buildLengthQuestion(letter, harakat, Math.random, harakaId);
      return {
        subject: { text: q.text },
        steps: [{ instruction: q.instruction, choices: q.choices, correctId: q.correctId }],
        explanation: q.explanation,
      };
    },
    record: (harakaId, success) =>
      updateProgress((p) => recordItemAnswer(p, 'harakat', harakaId, success, Date.now())),
    describe: (harakaId) => getHaraka(harakaId).name.fr,
    back: BACK_TO_HARAKAT,
  });
}

// ---------- Erreurs fréquentes ----------

/** Mots de la prochaine série, choisis par répétition espacée. */
function planWords(size) {
  // v8 : les mots qui portent une note de prononciation (ou une lettre notée) d'abord.
  const progress = getProgress();
  return planSession(getStates(progress, 'words'), wordIds, size, Date.now(), {
    priorityIds: notedWordIds(progress, words),
  }).map((x) => x.id);
}

/** @param {string} id @param {boolean} success */
function recordWord(id, success) {
  updateProgress((p) => recordItemAnswer(p, 'words', id, success, Date.now()));
}

/** @type {import('../../router.js').View} */
export function correctionView(container) {
  if (!canReadWords(getProgress())) {
    renderLocked(container, 'Erreurs fréquentes', READING_LOCKED);
    return;
  }
  runSession(container, {
    title: 'Erreurs fréquentes',
    plan: () => planWords(TWO_STEP_QUESTIONS_PER_SESSION),
    build: (wordId) => {
      const q = buildCorrectionQuestion(getWord(wordId));
      return {
        subject: { text: q.wrongText, translation: q.translation },
        steps: [
          {
            ...q.locate,
            answerText: q.locate.choices.find((c) => c.id === q.locate.correctId).label,
          },
          q.fix,
        ],
        explanation: q.explanation,
      };
    },
    record: recordWord,
    describe: (wordId) => {
      const word = getWord(wordId);
      return `${word.text} (${word.transliteration})`;
    },
    back: BACK_TO_HARAKAT,
  });
}

// ---------- Dictée des voyelles ----------

/** @type {import('../../router.js').View} */
export function vocalizationDictationView(container) {
  if (!canReadWords(getProgress())) {
    renderLocked(container, 'Dictée des voyelles', READING_LOCKED);
    return;
  }
  let plan = planWords(DICTATION_WORDS_PER_SESSION);
  const session = { index: 0, score: 0, missed: [] };

  function showWord() {
    const word = getWord(plan[session.index]);
    const dictation = buildVocalizationDictation(word);
    /** @type {Record<number, string>} */
    const answers = {};
    const isLast = session.index + 1 >= plan.length;

    const preview = arabic('p', '', { class: 'example-text vocalized', 'aria-live': 'polite' });
    const feedback = h('p', { class: 'feedback', role: 'status', 'aria-live': 'polite' });
    const checkButton = h(
      'button',
      { class: 'btn btn-primary', type: 'button', disabled: true },
      'Vérifier',
    );
    const nextButton = h(
      'button',
      { class: 'btn btn-primary', type: 'button', hidden: true },
      isLast ? 'Voir le résultat' : 'Mot suivant',
    );
    const toFill = dictation.slots.filter((s) => !s.fixed);

    const refresh = () => {
      preview.textContent = assembleVocalization(dictation, answers);
      checkButton.disabled = toFill.some((s) => !(s.index in answers));
    };

    const slotGroups = dictation.slots.map((slot) => {
      if (slot.fixed) {
        return h(
          'div',
          { class: 'slot slot-fixed' },
          h('p', { class: 'muted' }, `Lettre ${slot.index + 1}`),
          arabic('span', slot.base, { class: 'choice-arabic' }),
          h('p', { class: 'muted' }, 'sans signe'),
        );
      }
      const buttons = slot.options.map((option) =>
        h(
          'button',
          {
            class: 'btn choice',
            type: 'button',
            'aria-pressed': 'false',
            'aria-label': `${option.label}`,
            dataset: { key: option.key },
            onclick: () => {
              answers[slot.index] = option.key;
              buttons.forEach((b) =>
                b.setAttribute('aria-pressed', String(b === buttonOf(option.key))),
              );
              refresh();
            },
          },
          arabic('span', option.text, { class: 'choice-arabic' }),
        ),
      );
      const buttonOf = (key) => buttons.find((b) => b.dataset.key === key);
      return h(
        'div',
        {
          class: 'slot',
          role: 'group',
          'aria-label': `Lettre ${slot.index + 1}`,
          dataset: { index: String(slot.index) },
        },
        h('p', { class: 'muted' }, `Lettre ${slot.index + 1}`),
        h('div', { class: 'slot-options' }, buttons),
      );
    });

    checkButton.addEventListener('click', () => {
      const result = checkVocalization(dictation, answers);
      recordWord(word.id, result.correct);
      if (result.correct) session.score += 1;
      else session.missed.push(word);
      for (const group of slotGroups) {
        const index = Number(group.dataset.index);
        if (Number.isNaN(index)) continue;
        group.dataset.result = result.wrong.includes(index) ? 'wrong' : 'correct';
        group.querySelectorAll('button').forEach((b) => (b.disabled = true));
      }
      feedback.dataset.result = result.correct ? 'correct' : 'wrong';
      feedback.replaceChildren(
        result.correct
          ? 'Bravo ! '
          : `${result.wrong.length} lettre${result.wrong.length > 1 ? 's' : ''} à revoir (en rouge). On écrit : `,
        arabic('span', word.text, { class: 'vocalized-inline' }),
        ` (${word.transliteration}).`,
      );
      checkButton.hidden = true;
      nextButton.hidden = false;
      nextButton.focus();
    });

    nextButton.addEventListener('click', () => {
      session.index += 1;
      if (session.index < plan.length) showWord();
      else showResults();
    });

    replace(
      container,
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Dictée des voyelles'),
        h('p', { class: 'muted' }, `${session.index + 1} / ${plan.length}`),
      ),
      h(
        'p',
        { class: 'instruction' },
        'Écoutez ou lisez le mot, puis choisissez le signe de chaque lettre (de droite à gauche).',
      ),
      h(
        'section',
        { class: 'card center', 'aria-label': 'Mot dicté' },
        h('p', { class: 'reading' }, word.transliteration),
        h('p', { class: 'translation' }, `« ${word.translation} »`),
        audioButton(word),
      ),
      h('div', { class: 'slots', dir: 'rtl' }, slotGroups),
      h(
        'section',
        { class: 'card center', 'aria-label': 'Votre mot' },
        h('p', { class: 'muted' }, 'Votre mot :'),
        preview,
      ),
      checkButton,
      feedback,
      nextButton,
    );
    refresh();
  }

  function showResults() {
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        h('p', { class: 'mastery-percent' }, `${session.score} / ${plan.length}`),
        session.missed.length > 0 && [
          h('p', null, 'Mots à revoir (ils reviendront plus souvent) :'),
          h(
            'ul',
            { class: 'results-list' },
            session.missed.map((w) =>
              h('li', null, arabic('span', w.text), ` (${w.transliteration})`),
            ),
          ),
        ],
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: () => {
              plan = planWords(DICTATION_WORDS_PER_SESSION);
              Object.assign(session, { index: 0, score: 0, missed: [] });
              showWord();
            },
          },
          'Nouvelle série',
        ),
        h('a', { class: 'btn', href: BACK_TO_HARAKAT.href }, BACK_TO_HARAKAT.label),
      ),
    );
  }

  if (plan.length === 0) {
    renderLocked(container, 'Dictée des voyelles', READING_LOCKED);
    return;
  }
  showWord();
}
