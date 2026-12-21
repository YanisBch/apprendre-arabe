// Choix de l'exercice du bouton « Continuer » (v4), sur le vrai parcours.
import { describe, expect, it } from 'vitest';
import { DISCOVERY_DUE_LIMIT, REVIEW_BACKLOG, nextActivity } from './nextActivity.js';
import { applyPlacement, computeStepViews } from './pathway.js';
import { createEmptyProgress } from './progress.js';
import { MASTERY_LEVEL } from './spacedRepetition.js';
import { canReadWords } from './unlocks.js';
import { steps } from '../content/parcours.js';
import { rules } from '../content/grammar.js';

const NOW = 1_700_000_000_000;
const CONTENT = { ruleModes: Object.fromEntries(rules.map((r) => [r.id, r.modes])) };
const ids = (stepId) => steps.find((s) => s.id === stepId).itemIds;

const state = (level, due = false) => ({
  level,
  dueAt: due ? NOW - 1 : NOW + 1_000_000,
  correct: level,
  wrong: 0,
  lastReviewedAt: NOW - 10,
});

/** Progression construite à partir de listes d'identifiants, avec un niveau et un état « dû ». */
function build(spec) {
  const progress = createEmptyProgress();
  for (const [collection, entries] of Object.entries(spec)) {
    progress[collection] = {};
    for (const [list, level, due] of entries) {
      for (const id of list) progress[collection][id] = state(level, due);
    }
  }
  return progress;
}

const next = (progress) => nextActivity(progress, computeStepViews(progress, steps, NOW), CONTENT);
const allLetters = ids('lettres');
const allSigns = ids('voyelles');

describe('nextActivity', () => {
  it('au tout début : découverte de la première lettre', () => {
    expect(next(createEmptyProgress())).toEqual({
      kind: 'learn',
      stepId: 'lettres',
      path: '/decouverte/alif',
      label: 'Découverte d’une nouvelle lettre',
    });
  });

  it('moins de 4 lettres découvertes : on continue la découverte, même avec des révisions dues', () => {
    const progress = build({ letters: [[allLetters.slice(0, 3), 0, true]] });
    expect(next(progress).path).toBe(`/decouverte/${allLetters[3]}`);
  });

  it('peu de révisions dues : on découvre la lettre suivante', () => {
    const progress = build({
      letters: [
        [allLetters.slice(0, 6), 2, false],
        [allLetters.slice(6, 6 + DISCOVERY_DUE_LIMIT - 1), 1, true],
      ],
    });
    expect(next(progress).path).toBe(`/decouverte/${allLetters[10]}`);
  });

  it('beaucoup de révisions dues : on révise avant de découvrir', () => {
    const progress = build({ letters: [[allLetters.slice(0, 10), 1, true]] });
    expect(next(progress)).toMatchObject({ kind: 'learn', path: '/reconnaissance' });
  });

  it('toutes les lettres découvertes, seuil pas atteint : reconnaissance', () => {
    const progress = build({ letters: [[allLetters, 2, false]] });
    expect(next(progress).path).toBe('/reconnaissance');
  });

  it('lettres acquises : on passe aux harakāt', () => {
    const progress = build({ letters: [[allLetters, MASTERY_LEVEL, false]] });
    expect(next(progress)).toMatchObject({
      kind: 'learn',
      stepId: 'voyelles',
      path: '/harakat/decouverte/fatha',
    });
  });

  it('une étape acquise avec beaucoup de révisions passe en premier', () => {
    const progress = build({
      letters: [[allLetters, MASTERY_LEVEL, true]],
      harakat: [[allSigns.slice(0, 2), 1, false]],
    });
    expect(REVIEW_BACKLOG).toBeLessThanOrEqual(allLetters.length);
    expect(next(progress)).toMatchObject({
      kind: 'review',
      stepId: 'lettres',
      path: '/reconnaissance',
    });
  });

  it('quelques révisions sur une étape acquise ne bloquent pas la progression', () => {
    const progress = build({
      letters: [
        [allLetters.slice(0, REVIEW_BACKLOG - 1), MASTERY_LEVEL, true],
        [allLetters.slice(REVIEW_BACKLOG - 1), MASTERY_LEVEL, false],
      ],
    });
    expect(next(progress)).toMatchObject({ kind: 'learn', stepId: 'voyelles' });
  });

  it('étape des mots : lecture guidée', () => {
    const progress = build({
      letters: [[allLetters, MASTERY_LEVEL, false]],
      harakat: [[allSigns, MASTERY_LEVEL, false]],
    });
    expect(next(progress)).toMatchObject({ stepId: 'mots', path: '/lecture/guidee' });
  });

  it('harakāt validées par le positionnement : la lecture s’ouvre (décision 45)', () => {
    const progress = applyPlacement(createEmptyProgress(), ['lettres', 'voyelles'], NOW);
    expect(canReadWords(progress)).toBe(true);
    expect(next(progress)).toMatchObject({ stepId: 'mots', path: '/lecture/guidee' });
  });

  it('règles : explication de la première règle pas encore vue', () => {
    const progress = applyPlacement(createEmptyProgress(), ['lettres', 'voyelles', 'mots'], NOW);
    expect(next(progress)).toMatchObject({
      stepId: 'regles',
      path: '/grammaire/regle/article_moon',
    });
  });

  it('règles toutes vues : exercice de la règle la plus fragile', () => {
    const progress = applyPlacement(
      build({
        grammar: [
          [['article_moon', 'article_sun', 'tanwin', 'hamza', 'ta_marbuta'], 3, false],
          [['pause'], 1, false],
        ],
      }),
      ['lettres', 'voyelles', 'mots'],
      NOW,
    );
    expect(next(progress)).toMatchObject({ stepId: 'regles', path: '/grammaire/pause' });
  });

  it('lecture pas encore ouverte : on renvoie vers les harakāt qui manquent', () => {
    // Lettres et harakāt acquises par le seuil, sans le sukūn : cas rare mais possible.
    const signs = allSigns.filter((id) => id !== 'sukun');
    const progress = build({
      letters: [[allLetters, MASTERY_LEVEL, false]],
      harakat: [[signs, MASTERY_LEVEL, false]],
    });
    expect(next(progress)).toMatchObject({
      stepId: 'mots',
      path: '/harakat/decouverte/sukun',
    });
  });

  it('tout est acquis : révision de l’étape qui a le plus d’éléments à réviser', () => {
    const progress = applyPlacement(
      build({ words: [[ids('mots').slice(0, 3), 2, true]] }),
      ['lettres', 'voyelles', 'mots', 'regles', 'grammaire', 'mots_coran'],
      NOW,
    );
    expect(next(progress)).toMatchObject({
      kind: 'review',
      stepId: 'mots',
      path: '/lecture/guidee',
    });
  });

  it('tout est acquis et rien à réviser : tout est à jour', () => {
    const progress = applyPlacement(
      createEmptyProgress(),
      ['lettres', 'voyelles', 'mots', 'regles', 'grammaire', 'mots_coran'],
      NOW,
    );
    expect(next(progress)).toEqual({
      kind: 'done',
      stepId: null,
      path: null,
      label: 'Tout est à jour',
    });
  });

  it('n’ouvre jamais une étape bientôt disponible', () => {
    const progress = applyPlacement(
      createEmptyProgress(),
      ['lettres', 'voyelles', 'mots', 'regles', 'grammaire', 'mots_coran'],
      NOW,
    );
    expect(next(progress).stepId).not.toBe('versets');
  });
});
