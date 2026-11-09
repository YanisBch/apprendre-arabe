// Test de positionnement (v4) : quelques questions par étape, pour marquer comme
// acquises les étapes que l'apprenant connaît déjà.
//
// - 2 questions par étape disponible (10 au total avec 5 étapes), tirées du contenu
//   existant avec les générateurs de questions des exercices ;
// - une étape est validée si toutes ses questions sont justes ;
// - le test s'arrête à la première étape échouée : aucune étape n'est validée
//   si ses prérequis ne le sont pas.
// Les réponses ne sont pas enregistrées dans la répétition espacée.
// Choix pédagogiques : docs/decisions-pedagogiques.md (décision 43).

import { buildHarakaQuestion } from './harakat.js';
import { buildRecognitionQuestion } from './quiz.js';
import { buildReadingChoices } from './reading.js';
import {
  buildApplicationQuestion,
  buildIdentificationQuestion,
  buildPauseQuestion,
} from './grammar/questions.js';
import { shuffle } from './random.js';

/** Nombre de questions posées pour chaque étape. */
export const PLACEMENT_QUESTIONS_PER_STEP = 2;

/**
 * @typedef {object} PlacementQuestion
 * @property {string} stepId
 * @property {string} instruction
 * @property {{ text: string, transliteration?: string, translation?: string }} subject
 * @property {Array<{ id: string, label: string, arabic?: boolean }>} choices
 * @property {string} correctId
 *
 * @typedef {object} PlacementContent
 * @property {any[]} letters
 * @property {any[]} harakat
 * @property {any[]} words
 * @property {any[]} rules
 * @property {any[]} nouns
 * @property {any[]} pronouns
 */

/**
 * Étapes couvertes par le test : les étapes disponibles, dans l'ordre du parcours.
 * @param {import('./pathway.js').Step[]} steps
 */
export function placementSteps(steps) {
  return steps.filter((s) => s.available && s.collection);
}

/** @param {any[]} items @param {string[]} ids */
const onlyIds = (items, ids) => items.filter((item) => ids.includes(item.id));

/**
 * Une question de grammaire, dans le premier mode de la règle tiré au hasard.
 * @param {any} rule
 * @param {PlacementContent} content
 * @param {() => number} random
 * @returns {Omit<PlacementQuestion, 'stepId'>}
 */
function grammarQuestion(rule, content, random) {
  const [mode] = shuffle(rule.modes, random);
  if (mode === 'application') return buildApplicationQuestion(rule.id, content.nouns, random);
  if (mode === 'identification') {
    return buildIdentificationQuestion(rule.id, content, random);
  }
  const { word, pause } = buildPauseQuestion(rule.id, content.nouns, random);
  return {
    instruction: 'Comment se lit ce mot en pause, quand on s’arrête dessus ?',
    subject: { text: word.text, translation: word.translation },
    choices: pause.choices,
    correctId: pause.correctId,
  };
}

/**
 * Prépare les questions d'une étape, sur des éléments distincts tirés au hasard.
 * @param {import('./pathway.js').Step} step
 * @param {PlacementContent} content
 * @param {() => number} [random]
 * @returns {PlacementQuestion[]}
 */
export function buildPlacementQuestions(step, content, random = Math.random) {
  const count = PLACEMENT_QUESTIONS_PER_STEP;
  const targets = (items) => shuffle(onlyIds(items, step.itemIds), random).slice(0, count);
  let questions;
  switch (step.collection) {
    case 'letters':
      questions = targets(content.letters).map((letter) => {
        const q = buildRecognitionQuestion(letter, content.letters, 0, random);
        return {
          instruction: 'Quelle est cette lettre ?',
          subject: { text: q.displayed },
          choices: q.choices.map((c) => ({
            id: c.id,
            label: `${c.name.fr} · ${c.transliteration}`,
          })),
          correctId: letter.id,
        };
      });
      break;
    case 'harakat':
      questions = targets(content.harakat).map((haraka) => {
        const q = buildHarakaQuestion(haraka, content.harakat, content.letters, random);
        return {
          instruction: 'Quel signe porte cette lettre ?',
          subject: { text: q.text },
          choices: q.choices.map((c) => ({ id: c.id, label: `${c.name.fr} · ${c.soundLabel}` })),
          correctId: haraka.id,
        };
      });
      break;
    case 'words':
      questions = targets(content.words).map((word) => ({
        instruction: 'Comment se lit ce mot ?',
        subject: { text: word.text },
        choices: buildReadingChoices(word, content.words, 4, random).map((t) => ({
          id: t,
          label: t,
        })),
        correctId: word.transliteration,
      }));
      break;
    case 'grammar':
      questions = targets(content.rules).map((rule) => grammarQuestion(rule, content, random));
      break;
    default:
      throw new Error(`Étape sans test de positionnement : ${step.id}`);
  }
  return questions.map(({ instruction, subject, choices, correctId }) => ({
    stepId: step.id,
    instruction,
    subject,
    choices,
    correctId,
  }));
}

/**
 * Étapes validées par le test, à partir des réponses données pour chaque étape.
 * On parcourt les étapes dans l'ordre et on s'arrête à la première qui n'est pas
 * entièrement réussie, ou dont un prérequis n'a pas été validé.
 * @param {import('./pathway.js').Step[]} steps
 * @param {Record<string, boolean[]>} answers - réussite de chaque question, par étape
 * @returns {string[]}
 */
export function evaluatePlacement(steps, answers) {
  const validated = [];
  for (const step of placementSteps(steps)) {
    const results = answers[step.id] ?? [];
    const passed = results.length >= PLACEMENT_QUESTIONS_PER_STEP && results.every(Boolean);
    const ready = step.prerequisites.every((id) => validated.includes(id));
    if (!passed || !ready) break;
    validated.push(step.id);
  }
  return validated;
}

/**
 * Indique si le test doit continuer après les réponses données à une étape.
 * @param {boolean[]} results
 */
export function shouldContinuePlacement(results) {
  return results.every(Boolean);
}
