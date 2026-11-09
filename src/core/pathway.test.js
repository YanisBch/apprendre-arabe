// Parcours (v4) : états des étapes, déblocage, seuil, pourcentages, acquisitions.
import { describe, expect, it } from 'vitest';
import {
  STEP_STATUS,
  acquisitionSource,
  applyPlacement,
  computeGlobalPercent,
  computeStepStats,
  computeStepViews,
  isThresholdReached,
  placementValidated,
  recordAcquisitions,
  resolveSteps,
  shouldOfferPlacement,
  skipPlacement,
} from './pathway.js';
import { createEmptyProgress, markItemSeen } from './progress.js';
import { MASTERY_LEVEL } from './spacedRepetition.js';

const NOW = 1_700_000_000_000;
const LETTERS = ['a', 'b', 'c', 'd', 'e'];
const SIGNS = ['s1', 's2'];

/** Un petit parcours de test : lettres → signes → mots, puis une étape future. */
const STEPS = resolveSteps(
  [
    {
      id: 'lettres',
      titre: 'Lettres',
      objectif: 'Vous saurez lire.',
      prerequis: [],
      seuil: 80,
      dureeEstimee: 10,
      disponible: true,
      contenu: { type: 'letters', ids: 'all' },
    },
    {
      id: 'signes',
      titre: 'Signes',
      objectif: 'Vous saurez lire.',
      prerequis: ['lettres'],
      seuil: 80,
      dureeEstimee: 10,
      disponible: true,
      contenu: { type: 'harakat', ids: 'all' },
    },
    {
      id: 'mots',
      titre: 'Mots',
      objectif: 'Vous saurez lire.',
      prerequis: ['signes'],
      seuil: 50,
      dureeEstimee: 10,
      disponible: true,
      contenu: { type: 'words', ids: ['m1', 'm2'] },
    },
    {
      id: 'futur',
      titre: 'Futur',
      objectif: 'Vous saurez lire.',
      prerequis: ['mots'],
      seuil: 80,
      dureeEstimee: 10,
      disponible: false,
      contenu: { type: 'fatiha', ids: 'all' },
    },
  ],
  { letters: LETTERS, harakat: SIGNS, words: ['m1', 'm2', 'm3'], fatiha: ['1'] },
);

const state = (level, dueAt = NOW + 1) => ({
  level,
  dueAt,
  correct: level,
  wrong: 0,
  lastReviewedAt: NOW - 1,
});

/** Progression où `levels` donne le niveau de chaque élément, par collection. */
function progressWith(levels) {
  const progress = createEmptyProgress();
  for (const [collection, items] of Object.entries(levels)) {
    progress[collection] = Object.fromEntries(
      Object.entries(items).map(([id, level]) => [id, state(level)]),
    );
  }
  return progress;
}

const mastered = (ids) => Object.fromEntries(ids.map((id) => [id, MASTERY_LEVEL]));
const statuses = (progress) =>
  Object.fromEntries(computeStepViews(progress, STEPS, NOW).map((v) => [v.step.id, v.status]));

describe('resolveSteps', () => {
  it('traduit les champs et résout « all » en identifiants', () => {
    expect(STEPS[0]).toMatchObject({
      id: 'lettres',
      title: 'Lettres',
      threshold: 80,
      available: true,
      collection: 'letters',
      itemIds: LETTERS,
    });
  });

  it('une étape sur un contenu non suivi n’a pas de collection', () => {
    expect(STEPS[3].collection).toBeNull();
  });
});

describe('états et déblocage', () => {
  it('au départ : la première étape est à faire, les suivantes verrouillées', () => {
    expect(statuses(createEmptyProgress())).toEqual({
      lettres: STEP_STATUS.TODO,
      signes: STEP_STATUS.LOCKED,
      mots: STEP_STATUS.LOCKED,
      futur: STEP_STATUS.SOON,
    });
  });

  it('un élément découvert suffit pour passer « en cours »', () => {
    const progress = markItemSeen(createEmptyProgress(), 'letters', 'a', NOW);
    expect(statuses(progress).lettres).toBe(STEP_STATUS.IN_PROGRESS);
  });

  it('un élément hors de l’étape ne la fait pas passer « en cours »', () => {
    const progress = markItemSeen(createEmptyProgress(), 'words', 'm3', NOW);
    expect(statuses(progress).mots).toBe(STEP_STATUS.LOCKED);
  });

  it('le seuil atteint rend l’étape acquise et débloque la suivante', () => {
    const progress = progressWith({ letters: mastered(['a', 'b', 'c', 'd']) });
    expect(statuses(progress)).toMatchObject({
      lettres: STEP_STATUS.ACQUIRED,
      signes: STEP_STATUS.TODO,
      mots: STEP_STATUS.LOCKED,
    });
  });

  it('verrouillée l’emporte sur acquise si un prérequis manque', () => {
    const progress = progressWith({ words: mastered(['m1', 'm2']) });
    const views = computeStepViews(progress, STEPS, NOW);
    expect(views[2].status).toBe(STEP_STATUS.LOCKED);
    expect(views[2].acquiredBy).toBe('seuil');
    expect(views[2].missingPrerequisites).toEqual(['signes']);
  });

  it('une étape future reste « bientôt disponible », prérequis acquis ou non', () => {
    const progress = progressWith({
      letters: mastered(LETTERS),
      harakat: mastered(SIGNS),
      words: mastered(['m1', 'm2']),
    });
    expect(statuses(progress).futur).toBe(STEP_STATUS.SOON);
  });

  it('indique les prérequis manquants', () => {
    const views = computeStepViews(createEmptyProgress(), STEPS, NOW);
    expect(views[1].missingPrerequisites).toEqual(['lettres']);
    expect(views[0].missingPrerequisites).toEqual([]);
  });
});

describe('seuil et pourcentage', () => {
  it('exactement 80 % atteint le seuil', () => {
    const progress = progressWith({ letters: mastered(['a', 'b', 'c', 'd']) }); // 4/5
    expect(isThresholdReached(progress, STEPS[0])).toBe(true);
    expect(computeStepStats(progress, STEPS[0], NOW).percent).toBe(80);
  });

  it('juste en dessous de 80 % ne l’atteint pas', () => {
    const progress = progressWith({ letters: { ...mastered(['a', 'b', 'c']), d: 3, e: 3 } });
    expect(isThresholdReached(progress, STEPS[0])).toBe(false);
    expect(computeStepStats(progress, STEPS[0], NOW).percent).toBe(60);
  });

  it('le pourcentage est arrondi à l’inférieur (79,x % ne s’affiche pas 80 %)', () => {
    const ids = Array.from({ length: 1000 }, (_, i) => `l${i}`);
    const [big] = resolveSteps([{ ...rawOf(STEPS[0]), contenu: { type: 'letters', ids: 'all' } }], {
      letters: ids,
    });
    const progress = progressWith({ letters: mastered(ids.slice(0, 799)) });
    expect(computeStepStats(progress, big, NOW).percent).toBe(79);
    expect(isThresholdReached(progress, big)).toBe(false);
  });

  it('seul le niveau de maîtrise compte (un élément découvert ne compte pas)', () => {
    const progress = progressWith({ letters: { a: MASTERY_LEVEL - 1, b: 0, c: 0, d: 0, e: 0 } });
    expect(computeStepStats(progress, STEPS[0], NOW)).toMatchObject({ seen: 5, mastered: 0 });
  });

  it('une étape sans élément n’atteint jamais son seuil et vaut 0 %', () => {
    const [empty] = resolveSteps([{ ...rawOf(STEPS[0]), contenu: { type: 'letters', ids: [] } }], {
      letters: [],
    });
    expect(isThresholdReached(createEmptyProgress(), empty)).toBe(false);
    expect(computeStepStats(createEmptyProgress(), empty, NOW).percent).toBe(0);
  });

  it('compte les éléments à réviser', () => {
    const progress = createEmptyProgress();
    progress.letters = { a: state(1, NOW - 1), b: state(1, NOW + 10) };
    expect(computeStepStats(progress, STEPS[0], NOW).due).toBe(1);
  });

  it('respecte le seuil propre à l’étape', () => {
    const progress = progressWith({ words: mastered(['m1']) }); // 1/2 = 50 %
    expect(isThresholdReached(progress, STEPS[2])).toBe(true);
  });
});

describe('acquisitions durables', () => {
  it('enregistre la date de la première acquisition', () => {
    const progress = progressWith({ letters: mastered(['a', 'b', 'c', 'd']) });
    const recorded = recordAcquisitions(progress, STEPS, NOW);
    expect(recorded.pathway.acquired).toEqual({ lettres: NOW });
  });

  it('renvoie le même objet quand rien de nouveau n’est acquis', () => {
    const progress = createEmptyProgress();
    expect(recordAcquisitions(progress, STEPS, NOW)).toBe(progress);
    const once = recordAcquisitions(progressWith({ letters: mastered(LETTERS) }), STEPS, NOW);
    expect(recordAcquisitions(once, STEPS, NOW + 1)).toBe(once);
  });

  it('une étape acquise le reste même si son score redescend', () => {
    let progress = recordAcquisitions(progressWith({ letters: mastered(LETTERS) }), STEPS, NOW);
    progress = { ...progress, letters: { ...progress.letters, a: state(1), b: state(1) } };
    expect(isThresholdReached(progress, STEPS[0])).toBe(false);
    expect(acquisitionSource(progress, STEPS[0])).toBe('seuil');
    expect(statuses(progress)).toMatchObject({
      lettres: STEP_STATUS.ACQUIRED,
      signes: STEP_STATUS.TODO,
    });
    expect(computeStepStats(progress, STEPS[0], NOW).percent).toBe(60);
  });

  it('ne modifie pas la progression d’origine', () => {
    const progress = progressWith({ letters: mastered(LETTERS) });
    const copy = structuredClone(progress);
    recordAcquisitions(progress, STEPS, NOW);
    expect(progress).toEqual(copy);
  });

  it('tolère une progression sans suivi du parcours', () => {
    const old = { ...progressWith({ letters: mastered(LETTERS) }), pathway: undefined };
    expect(recordAcquisitions(old, STEPS, NOW).pathway.acquired).toEqual({ lettres: NOW });
    expect(statuses(old).lettres).toBe(STEP_STATUS.ACQUIRED);
  });
});

describe('pourcentage global', () => {
  it('ne compte que les étapes disponibles, chacune pour le même poids', () => {
    const progress = progressWith({ letters: mastered(LETTERS) }); // 100, 0, 0
    expect(computeGlobalPercent(computeStepViews(progress, STEPS, NOW))).toBe(33);
  });

  it('une étape validée par le positionnement compte pour 100 %', () => {
    const progress = applyPlacement(createEmptyProgress(), ['lettres', 'signes'], NOW);
    const views = computeStepViews(progress, STEPS, NOW);
    expect(views[0].percent).toBe(0);
    expect(computeGlobalPercent(views)).toBe(66);
  });

  it('vaut 0 sans étape disponible', () => {
    expect(computeGlobalPercent([])).toBe(0);
  });
});

describe('test de positionnement (enregistrement)', () => {
  it('est proposé à un nouvel utilisateur', () => {
    expect(shouldOfferPlacement(createEmptyProgress())).toBe(true);
  });

  it('n’est pas proposé d’office à qui a déjà travaillé', () => {
    const progress = markItemSeen(createEmptyProgress(), 'harakat', 'fatha', NOW);
    expect(shouldOfferPlacement(progress)).toBe(false);
  });

  it('n’est plus proposé une fois passé ou écarté', () => {
    expect(shouldOfferPlacement(skipPlacement(createEmptyProgress(), NOW))).toBe(false);
    expect(shouldOfferPlacement(applyPlacement(createEmptyProgress(), [], NOW))).toBe(false);
  });

  it('marque les étapes validées comme acquises, sans données de répétition espacée', () => {
    const progress = applyPlacement(createEmptyProgress(), ['lettres'], NOW);
    expect(acquisitionSource(progress, STEPS[0])).toBe('positionnement');
    expect(statuses(progress)).toMatchObject({
      lettres: STEP_STATUS.ACQUIRED,
      signes: STEP_STATUS.TODO,
    });
    expect(progress.letters).toEqual({});
    expect(progress.pathway.placement).toEqual({ status: 'done', at: NOW, validated: ['lettres'] });
  });

  it('un second test ne retire aucune étape déjà validée', () => {
    let progress = applyPlacement(createEmptyProgress(), ['lettres', 'signes'], NOW);
    progress = applyPlacement(progress, ['lettres'], NOW + 1);
    expect(placementValidated(progress)).toEqual(['lettres', 'signes']);
  });

  it('écarter le test n’efface pas un résultat existant', () => {
    const done = applyPlacement(createEmptyProgress(), ['lettres'], NOW);
    expect(skipPlacement(done, NOW + 1)).toBe(done);
  });

  it('une étape non disponible n’est jamais acquise, même validée', () => {
    const progress = applyPlacement(createEmptyProgress(), ['futur'], NOW);
    expect(acquisitionSource(progress, STEPS[3])).toBeNull();
  });
});

/** Repasse une étape au format de parcours.json (pour fabriquer des variantes). */
function rawOf(step) {
  return {
    id: step.id,
    titre: step.title,
    objectif: step.objective,
    prerequis: step.prerequisites,
    seuil: step.threshold,
    dureeEstimee: step.estimatedMinutes,
    disponible: step.available,
    contenu: { type: step.contentType, ids: step.itemIds },
  };
}
