// Test de positionnement (v4) : questions, évaluation, enregistrement.
import { describe, expect, it } from 'vitest';
import {
  PLACEMENT_QUESTIONS_PER_STEP,
  buildPlacementQuestions,
  evaluatePlacement,
  placementSteps,
  shouldContinuePlacement,
} from './placement.js';
import { STEP_STATUS, applyPlacement, computeStepViews } from './pathway.js';
import { createEmptyProgress } from './progress.js';
import { steps } from '../content/parcours.js';
import { letters } from '../content/alphabet.js';
import { harakat } from '../content/harakat.js';
import { words } from '../content/words.js';
import { nouns, pronouns, rules } from '../content/grammar.js';
import { seededRandom } from '../test-utils/seededRandom.js';

const CONTENT = { letters, harakat, words, rules, nouns, pronouns };
const NOW = 1_700_000_000_000;
const AVAILABLE = ['lettres', 'voyelles', 'mots', 'regles', 'grammaire', 'mots_coran'];
const allPass = (ids) =>
  Object.fromEntries(ids.map((id) => [id, Array(PLACEMENT_QUESTIONS_PER_STEP).fill(true)]));

describe('étapes couvertes', () => {
  it('le test porte sur les 6 étapes disponibles, soit 12 questions', () => {
    expect(placementSteps(steps).map((s) => s.id)).toEqual(AVAILABLE);
    expect(placementSteps(steps).length * PLACEMENT_QUESTIONS_PER_STEP).toBe(12);
  });
});

describe('buildPlacementQuestions', () => {
  // Plusieurs tirages pour couvrir les différents modes et éléments.
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    it(`questions valides pour chaque étape (tirage ${seed})`, () => {
      const random = seededRandom(seed);
      for (const step of placementSteps(steps)) {
        const questions = buildPlacementQuestions(step, CONTENT, random);
        expect(questions).toHaveLength(PLACEMENT_QUESTIONS_PER_STEP);
        for (const q of questions) {
          expect(q.stepId).toBe(step.id);
          expect(q.instruction).toMatch(/[?:]$/);
          expect(q.subject.text).toBeTruthy();
          expect(q.choices.length).toBeGreaterThanOrEqual(2);
          const choiceIds = q.choices.map((c) => c.id);
          expect(new Set(choiceIds).size).toBe(choiceIds.length);
          expect(choiceIds).toContain(q.correctId);
        }
      }
    });
  }

  it('les deux questions d’une étape portent sur des éléments différents', () => {
    const random = seededRandom(42);
    for (const step of placementSteps(steps).filter((s) => s.collection !== 'grammar')) {
      const [a, b] = buildPlacementQuestions(step, CONTENT, random);
      expect(a.correctId).not.toBe(b.correctId);
    }
  });

  it('ne prend que des éléments de l’étape', () => {
    const regles = steps.find((s) => s.id === 'regles');
    const grammaire = steps.find((s) => s.id === 'grammaire');
    const random = seededRandom(9);
    for (let i = 0; i < 20; i += 1) {
      const q = buildPlacementQuestions(grammaire, CONTENT, random);
      // Genre, nombre et pronoms ne posent que des questions d'identification.
      for (const question of q) expect(question.instruction).not.toMatch(/pause|article/i);
    }
    expect(regles.itemIds).not.toContain('gender');
  });

  it('la lecture d’un mot ne montre pas sa translittération', () => {
    const mots = steps.find((s) => s.id === 'mots');
    for (const q of buildPlacementQuestions(mots, CONTENT, seededRandom(3))) {
      expect(q.subject).toEqual({ text: expect.any(String) });
    }
  });

  it('refuse une étape sans contenu suivi', () => {
    const versets = steps.find((s) => s.id === 'versets');
    expect(() => buildPlacementQuestions(versets, CONTENT)).toThrow();
  });
});

describe('evaluatePlacement', () => {
  it('tout juste : les 5 étapes sont validées', () => {
    expect(evaluatePlacement(steps, allPass(AVAILABLE))).toEqual(AVAILABLE);
  });

  it('aucune réponse : rien n’est validé', () => {
    expect(evaluatePlacement(steps, {})).toEqual([]);
  });

  it('une erreur sur une étape l’empêche d’être validée et arrête le test', () => {
    const answers = { ...allPass(AVAILABLE), mots: [true, false] };
    expect(evaluatePlacement(steps, answers)).toEqual(['lettres', 'voyelles']);
  });

  it('une étape réussie après une étape échouée n’est pas validée', () => {
    const answers = { ...allPass(AVAILABLE), lettres: [false, true] };
    expect(evaluatePlacement(steps, answers)).toEqual([]);
  });

  it('une étape à moitié répondue n’est pas validée', () => {
    expect(evaluatePlacement(steps, { lettres: [true] })).toEqual([]);
  });

  it('s’arrête dès qu’une réponse est fausse', () => {
    expect(shouldContinuePlacement([true, true])).toBe(true);
    expect(shouldContinuePlacement([true, false])).toBe(false);
  });
});

describe('effet sur le parcours', () => {
  it('les étapes validées passent « acquises », la suivante « à faire »', () => {
    const validated = evaluatePlacement(steps, { ...allPass(AVAILABLE), regles: [false, false] });
    const progress = applyPlacement(createEmptyProgress(), validated, NOW);
    const status = Object.fromEntries(
      computeStepViews(progress, steps, NOW).map((v) => [v.step.id, v.status]),
    );
    expect(status).toEqual({
      lettres: STEP_STATUS.ACQUIRED,
      voyelles: STEP_STATUS.ACQUIRED,
      mots: STEP_STATUS.ACQUIRED,
      regles: STEP_STATUS.TODO,
      grammaire: STEP_STATUS.LOCKED,
      // « Mots du Coran » ne dépend que de « Lire des mots » : elle s'ouvre aussi.
      mots_coran: STEP_STATUS.TODO,
      versets: STEP_STATUS.SOON,
    });
  });

  it('aucune donnée de répétition espacée n’est créée', () => {
    const progress = applyPlacement(createEmptyProgress(), AVAILABLE, NOW);
    expect(progress.letters).toEqual({});
    expect(progress.harakat).toEqual({});
    expect(progress.words).toEqual({});
    expect(progress.grammar).toEqual({});
  });
});
