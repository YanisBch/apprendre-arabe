// Reconnaissance des harakāt : une lettre vocalisée s'affiche, l'apprenant
// identifie le signe parmi 4 propositions. Les signes mal reconnus reviennent
// plus souvent (répétition espacée).

import { letters } from '../../content/alphabet.js';
import { harakat, getHaraka } from '../../content/harakat.js';
import { arabic, h, replace } from '../../components/dom.js';
import { choiceQuestion } from '../../components/choiceQuestion.js';
import { buildHarakaQuestion, canCarryHaraka } from '../../core/harakat.js';
import { getStates, recordItemAnswer } from '../../core/progress.js';
import { pickLetters } from '../../core/spacedRepetition.js';
import { MIN_HARAKAT_FOR_EXERCISES, canPracticeHarakat } from '../../core/unlocks.js';
import { getProgress, updateProgress } from '../../store.js';
import { renderLocked } from '../locked.js';

/** Nombre de questions par série. */
export const HARAKA_QUESTIONS_PER_SESSION = 10;

/** En dessous de ce nombre de lettres découvertes, on utilise tout l'alphabet. */
const MIN_KNOWN_CARRIERS = 4;

/** Lettres support : celles déjà découvertes, sinon tout l'alphabet. */
function carrierPool(progress) {
  const known = letters.filter((l) => progress.letters[l.id] && canCarryHaraka(l));
  return known.length >= MIN_KNOWN_CARRIERS ? known : letters;
}

/** @type {import('../../router.js').View} */
export function harakaRecognitionView(container) {
  if (!canPracticeHarakat(getProgress())) {
    renderLocked(container, 'Reconnaissance des harakāt', {
      message: `Cet exercice se débloque quand vous avez découvert au moins ${MIN_HARAKAT_FOR_EXERCISES} signes.`,
      href: '#/harakat/decouverte',
      linkLabel: 'Découvrir les signes',
    });
    return;
  }

  const session = { index: 0, score: 0, mistakes: [], previousId: null };

  function showQuestion() {
    const progress = getProgress();
    const [harakaId] = pickLetters(getStates(progress, 'harakat'), 1, Date.now(), {
      exclude: session.previousId ? [session.previousId] : [],
    });
    session.previousId = harakaId;
    // Les propositions ne contiennent que des signes déjà découverts.
    const states = getStates(progress, 'harakat');
    const known = harakat.filter((x) => states[x.id]);
    const question = buildHarakaQuestion(getHaraka(harakaId), known, carrierPool(progress));
    const isLast = session.index + 1 >= HARAKA_QUESTIONS_PER_SESSION;

    replace(
      container,
      h(
        'div',
        { class: 'exercise-head' },
        h('h1', null, 'Reconnaissance'),
        h('p', { class: 'muted' }, `${session.index + 1} / ${HARAKA_QUESTIONS_PER_SESSION}`),
      ),
      h(
        'section',
        { class: 'card', 'aria-label': 'Question' },
        h('p', { class: 'muted' }, `Quel signe porte la lettre ${question.letter.name.fr} ?`),
        arabic('p', question.text, { class: 'question-letter vocalized' }),
      ),
      ...choiceQuestion({
        choices: question.choices.map((c) => ({
          id: c.id,
          content: [h('span', null, c.name.fr), h('span', { class: 'translit' }, c.soundLabel)],
        })),
        correctId: question.haraka.id,
        onAnswer: (_choiceId, isCorrect) => {
          updateProgress((p) => recordItemAnswer(p, 'harakat', harakaId, isCorrect, Date.now()));
          if (isCorrect) session.score += 1;
          else session.mistakes.push(question.haraka);
        },
        feedback: (isCorrect) =>
          isCorrect
            ? `Bravo ! ${question.text} se lit « ${question.transliteration} ».`
            : `C’était ${question.haraka.name.fr} : ${question.text} se lit « ${question.transliteration} ».`,
        nextLabel: isLast ? 'Voir le résultat' : 'Question suivante',
        onNext: () => {
          session.index += 1;
          if (session.index < HARAKA_QUESTIONS_PER_SESSION) showQuestion();
          else showResults();
        },
      }),
    );
  }

  function showResults() {
    const unique = [...new Map(session.mistakes.map((m) => [m.id, m])).values()];
    replace(
      container,
      h(
        'section',
        { class: 'card stack' },
        h('h1', null, 'Résultat'),
        h('p', { class: 'mastery-percent' }, `${session.score} / ${HARAKA_QUESTIONS_PER_SESSION}`),
        unique.length > 0
          ? [
              h('p', null, 'Signes à revoir (ils reviendront plus souvent) :'),
              h(
                'ul',
                { class: 'results-list' },
                unique.map((m) =>
                  h(
                    'li',
                    null,
                    arabic('span', m.example.text, { class: 'vocalized-inline' }),
                    ` — ${m.name.fr} (${m.soundLabel}) `,
                    h('a', { href: `#/harakat/decouverte/${m.id}` }, 'revoir la fiche'),
                  ),
                ),
              ),
            ]
          : h('p', null, 'Aucune erreur, excellent !'),
        h(
          'button',
          {
            class: 'btn btn-primary',
            type: 'button',
            onclick: () => {
              Object.assign(session, { index: 0, score: 0, mistakes: [], previousId: null });
              showQuestion();
            },
          },
          'Nouvelle série',
        ),
        h('a', { class: 'btn', href: '#/harakat' }, 'Retour aux harakāt'),
      ),
    );
  }

  showQuestion();
}
