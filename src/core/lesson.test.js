// Leçon courte (v10, décision 77) : taille et composition, étape choisie, éléments ratés,
// bilan de fin de leçon. Sur le vrai parcours et le vrai contenu.
import { describe, expect, it } from 'vitest';
import {
  LESSON_MAX_ITEMS,
  LESSON_MIN_ITEMS,
  buildLessonSteps,
  buildRetrySteps,
  chooseLessonTarget,
  lessonSize,
  missedIds,
  planLesson,
  planLessonItems,
  summarizeLesson,
} from './lesson.js';
import { buildLessonQuestion } from './lessonQuestions.js';
import { applyPlacement, computeStepViews } from './pathway.js';
import { createEmptyProgress, recordItemAnswer, recordSelfAssessment } from './progress.js';
import { MASTERY_LEVEL, NEW_ITEMS_PER_SESSION } from './spacedRepetition.js';
import { HARAKAT_REQUIRED_FOR_READING } from './unlocks.js';
import { letters } from '../content/alphabet.js';
import { nouns, pronouns, rules } from '../content/grammar.js';
import { harakat } from '../content/harakat.js';
import { steps } from '../content/parcours.js';
import { words } from '../content/words.js';
import { seededRandom } from '../test-utils/seededRandom.js';

const NOW = 1_700_000_000_000;
const RULE_MODES = { ruleModes: Object.fromEntries(rules.map((r) => [r.id, r.modes])) };
const CONTENT = { letters, harakat, words, rules, nouns, pronouns };
const IDS = Array.from({ length: 30 }, (_, i) => `e${i}`);
const stepIds = (stepId) => steps.find((s) => s.id === stepId).itemIds;

const state = (level, due = false) => ({
  level,
  dueAt: due ? NOW - 1 : NOW + 1_000_000,
  correct: level,
  wrong: 0,
  lastReviewedAt: NOW - 10,
});

/** États : `due` éléments à réviser, puis `fresh` éléments à jour, pris au début de la liste. */
const statesOf = (ids, due, fresh = 0) =>
  Object.fromEntries([
    ...ids.slice(0, due).map((id) => [id, state(1, true)]),
    ...ids.slice(due, due + fresh).map((id) => [id, state(3, false)]),
  ]);

/** Progression construite à partir de listes d'identifiants, avec un niveau et un état « dû ». */
function build(spec) {
  const progress = createEmptyProgress();
  for (const [collection, entries] of Object.entries(spec)) {
    for (const [list, level, due] of entries) {
      for (const id of list) progress[collection][id] = state(level, due);
    }
  }
  return progress;
}

const target = (progress, options) =>
  chooseLessonTarget(progress, computeStepViews(progress, steps, NOW), RULE_MODES, options);

describe('taille d’une leçon', () => {
  it('entre 5 et 8 éléments', () => {
    expect([LESSON_MIN_ITEMS, LESSON_MAX_ITEMS]).toEqual([5, 8]);
    expect(lessonSize(0, 0)).toBe(5);
    expect(lessonSize(2, 1)).toBe(5);
    expect(lessonSize(2, 4)).toBe(6);
    expect(lessonSize(2, 6)).toBe(8);
    expect(lessonSize(2, 40)).toBe(8);
  });

  it('quel que soit l’état de la progression, une leçon compte 5 à 8 éléments distincts', () => {
    for (let due = 0; due <= 20; due += 1) {
      for (const fresh of [0, 1, 3, 9]) {
        const items = planLessonItems(statesOf(IDS, due, fresh), IDS, NOW, {
          random: seededRandom(due * 10 + fresh),
        });
        expect(items.length, `${due} dus, ${fresh} à jour`).toBeGreaterThanOrEqual(5);
        expect(items.length, `${due} dus, ${fresh} à jour`).toBeLessThanOrEqual(8);
        expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
      }
    }
  });

  it('peu de révisions dues : 5 éléments ; beaucoup : 8', () => {
    expect(planLessonItems(statesOf(IDS, 1, 9), IDS, NOW)).toHaveLength(5);
    expect(planLessonItems(statesOf(IDS, 4, 6), IDS, NOW)).toHaveLength(6);
    expect(planLessonItems(statesOf(IDS, 15), IDS, NOW)).toHaveLength(8);
  });
});

describe('mélange nouveautés et révisions', () => {
  it('au tout début : que des nouveautés, dans l’ordre du programme', () => {
    const items = planLessonItems({}, IDS, NOW, { random: seededRandom(1) });
    expect(items).toEqual(IDS.slice(0, 5).map((id) => ({ id, isNew: true })));
  });

  it('ensuite : 2 nouveautés au plus, le reste en révisions', () => {
    const states = statesOf(IDS, 5, 5);
    const items = planLessonItems(states, IDS, NOW, { random: seededRandom(2) });
    const news = items.filter((i) => i.isNew);
    const reviews = items.filter((i) => !i.isNew);
    expect(news.map((i) => i.id)).toEqual(IDS.slice(10, 10 + NEW_ITEMS_PER_SESSION));
    expect(reviews).toHaveLength(items.length - NEW_ITEMS_PER_SESSION);
    expect(reviews.length).toBeGreaterThan(0);
    for (const item of reviews) expect(states[item.id]).toBeTruthy();
  });

  it('tout est déjà vu : que des révisions', () => {
    const ids = IDS.slice(0, 12);
    const items = planLessonItems(statesOf(ids, 3, 9), ids, NOW, { random: seededRandom(3) });
    expect(items.every((i) => !i.isNew)).toBe(true);
    expect(items).toHaveLength(5);
  });

  it('les révisions dues sont tirées en priorité (répétition espacée)', () => {
    let dueDrawn = 0;
    let freshDrawn = 0;
    for (let seed = 1; seed <= 40; seed += 1) {
      const states = statesOf(IDS, 10, 10);
      const items = planLessonItems(states, IDS, NOW, { maxNew: 0, random: seededRandom(seed) });
      dueDrawn += items.filter((i) => IDS.indexOf(i.id) < 10).length;
      freshDrawn += items.filter((i) => IDS.indexOf(i.id) >= 10).length;
    }
    expect(dueDrawn).toBeGreaterThan(freshDrawn * 3);
  });

  it('les éléments prioritaires (notes) ouvrent la leçon', () => {
    const items = planLessonItems(statesOf(IDS, 6, 6), IDS, NOW, {
      random: seededRandom(4),
      priorityIds: ['e9'],
    });
    expect(items[0]).toEqual({ id: 'e9', isNew: false });
  });

  it('étape plus petite que le minimum : les mêmes éléments reviennent', () => {
    const ids = ['a', 'b', 'c'];
    const items = planLessonItems({}, ids, NOW, { random: seededRandom(5) });
    expect(items).toEqual([
      { id: 'a', isNew: true },
      { id: 'b', isNew: true },
      { id: 'c', isNew: true },
      { id: 'a', isNew: false, repeat: true },
      { id: 'b', isNew: false, repeat: true },
    ]);
    const later = planLessonItems(statesOf(ids, 3), ids, NOW, { random: seededRandom(5) });
    expect(later).toHaveLength(5);
    expect(new Set(later.map((i) => i.id))).toEqual(new Set(ids));
  });
});

describe('déroulé', () => {
  it('une nouveauté est présentée à sa place, puis interrogée en fin de leçon', () => {
    const steps5 = buildLessonSteps([
      { id: 'a', isNew: false },
      { id: 'n1', isNew: true },
      { id: 'n2', isNew: true },
      { id: 'b', isNew: false },
    ]);
    expect(steps5.map((s) => `${s.kind}:${s.id}`)).toEqual([
      'question:a',
      'intro:n1',
      'intro:n2',
      'question:b',
      'question:n1',
      'question:n2',
    ]);
  });

  it('chaque élément de la leçon est interrogé au moins une fois', () => {
    const items = planLessonItems(statesOf(IDS, 3, 3), IDS, NOW, { random: seededRandom(6) });
    const asked = buildLessonSteps(items)
      .filter((s) => s.kind === 'question')
      .map((s) => s.id);
    expect(new Set(asked)).toEqual(new Set(items.map((i) => i.id)));
  });

  it('mini-session : une question par élément raté, sans fiche', () => {
    expect(buildRetrySteps(['x', 'y'])).toEqual([
      { kind: 'question', id: 'x', isNew: false },
      { kind: 'question', id: 'y', isNew: false },
    ]);
  });
});

describe('étape de la leçon', () => {
  it('au tout début : les lettres, 5 nouveautés', () => {
    const progress = createEmptyProgress();
    const t = target(progress);
    expect(t).toMatchObject({ stepId: 'lettres', collection: 'letters', kind: 'learn' });
    const items = planLesson(progress, t, NOW, { random: seededRandom(1) });
    expect(items).toEqual(
      stepIds('lettres')
        .slice(0, 5)
        .map((id) => ({ id, isNew: true })),
    );
  });

  it('suit le choix de « Continuer » : l’étape en cours', () => {
    const progress = build({
      letters: [[stepIds('lettres'), MASTERY_LEVEL, false]],
      harakat: [[stepIds('voyelles').slice(0, 5), 1, true]],
    });
    expect(target(progress)).toMatchObject({ stepId: 'voyelles', collection: 'harakat' });
  });

  it('étape acquise avec beaucoup de révisions : leçon de révision, sans nouveauté', () => {
    const letterIds = stepIds('lettres');
    const progress = build({
      letters: [
        [letterIds.slice(0, 24), MASTERY_LEVEL, true],
        [letterIds.slice(24, 26), 1, false],
      ],
    });
    const t = target(progress);
    expect(t).toMatchObject({ stepId: 'lettres', kind: 'review' });
    const items = planLesson(progress, t, NOW, { random: seededRandom(2) });
    expect(items).toHaveLength(8);
    expect(items.every((i) => !i.isNew)).toBe(true);
  });

  it('étape touchée sur la carte : cette étape, si elle est ouverte', () => {
    const progress = build({
      letters: [[stepIds('lettres'), MASTERY_LEVEL, false]],
      harakat: [[stepIds('voyelles').slice(0, 5), 1, true]],
    });
    expect(target(progress, { stepId: 'lettres' })).toMatchObject({ stepId: 'lettres' });
    // Étape verrouillée ou inconnue : on retombe sur le choix de « Continuer ».
    expect(target(progress, { stepId: 'mots' })).toMatchObject({ stepId: 'voyelles' });
    expect(target(progress, { stepId: 'versets' })).toMatchObject({ stepId: 'voyelles' });
    expect(target(progress, { stepId: 'nimporte' })).toMatchObject({ stepId: 'voyelles' });
  });

  it('lecture pas encore ouverte : la leçon porte sur les signes qui manquent', () => {
    // Harakāt acquises au seuil (9 sur 11), mais le sukūn n'a jamais été découvert.
    const signs = stepIds('voyelles').filter((id) => id !== 'sukun');
    const progress = build({
      letters: [[stepIds('lettres'), MASTERY_LEVEL, false]],
      harakat: [[signs.slice(0, 9), MASTERY_LEVEL, false]],
    });
    const t = target(progress);
    expect(t).toMatchObject({ stepId: 'mots', collection: 'harakat', prerequisite: true });
    expect(t.itemIds).toEqual(HARAKAT_REQUIRED_FOR_READING);
    const items = planLesson(progress, t, NOW, { random: seededRandom(3) });
    expect(items.filter((i) => i.isNew).map((i) => i.id)).toEqual(['sukun']);
    expect(items.length).toBeGreaterThanOrEqual(5);
  });

  it('lecture ouverte par le test de positionnement : leçon de mots', () => {
    const progress = applyPlacement(createEmptyProgress(), ['lettres', 'voyelles'], NOW);
    expect(target(progress)).toMatchObject({
      stepId: 'mots',
      collection: 'words',
      prerequisite: false,
    });
  });

  it('étape Grammaire (3 règles) : 5 éléments quand même', () => {
    const progress = applyPlacement(
      createEmptyProgress(),
      ['lettres', 'voyelles', 'mots', 'regles'],
      NOW,
    );
    const t = target(progress, { stepId: 'grammaire' });
    expect(t).toMatchObject({ stepId: 'grammaire', collection: 'grammar' });
    expect(t.itemIds).toHaveLength(3);
    expect(planLesson(progress, t, NOW, { random: seededRandom(4) })).toHaveLength(5);
  });

  it('tout est acquis et à jour : pas de leçon', () => {
    const progress = build({
      letters: [[stepIds('lettres'), 5, false]],
      harakat: [[stepIds('voyelles'), 5, false]],
      words: [[[...stepIds('mots'), ...stepIds('mots_coran')], 5, false]],
      grammar: [[[...stepIds('regles'), ...stepIds('grammaire')], 5, false]],
    });
    expect(target(progress)).toBeNull();
  });
});

describe('éléments ratés', () => {
  const results = [
    { id: 'a', isCorrect: true },
    { id: 'b', isCorrect: false },
    { id: 'c', isCorrect: false },
    { id: 'b', isCorrect: false },
    { id: 'c', isCorrect: true },
    { id: 'd', isCorrect: true },
  ];

  it('au moins une erreur, chacun une fois, dans l’ordre de la première erreur', () => {
    expect(missedIds(results)).toEqual(['b', 'c']);
  });

  it('aucune erreur : rien à réviser', () => {
    expect(missedIds([{ id: 'a', isCorrect: true }])).toEqual([]);
    expect(missedIds([])).toEqual([]);
  });
});

describe('bilan de fin de leçon', () => {
  const day = (d, h = 10) => new Date(2026, 10, d, h).getTime();

  it('mots : acquis d’après l’historique, en cours, ratés ; chaque mot dans un seul groupe', () => {
    let p = createEmptyProgress();
    // « min » : 3 bonnes réponses sur 2 jours ; « an » : déclaré connu ; « qul » : une bonne
    // réponse ; « lam » : raté dans la leçon.
    for (const t of [day(10), day(10, 11), day(11)])
      p = recordItemAnswer(p, 'words', 'min', true, t);
    p = recordSelfAssessment(p, 'words:an', true, day(11));
    p = recordItemAnswer(p, 'words', 'an', true, day(11));
    p = recordItemAnswer(p, 'words', 'qul', true, day(11));
    p = recordItemAnswer(p, 'words', 'lam', false, day(11));
    const results = [
      { id: 'min', isCorrect: true },
      { id: 'an', isCorrect: true },
      { id: 'qul', isCorrect: true },
      { id: 'lam', isCorrect: false },
    ];
    expect(summarizeLesson(p, 'words', ['min', 'an', 'qul', 'lam', 'min'], results)).toEqual({
      acquired: ['min', 'an'],
      learning: ['qul'],
      missed: ['lam'],
    });
  });

  it('un mot de haut niveau mais sans historique suffisant reste « en cours »', () => {
    const p = build({ words: [[['min'], 5, false]] });
    expect(summarizeLesson(p, 'words', ['min'], [{ id: 'min', isCorrect: true }])).toEqual({
      acquired: [],
      learning: ['min'],
      missed: [],
    });
  });

  it('lettres, signes, règles : acquis à partir du niveau de maîtrise', () => {
    const p = build({
      letters: [
        [['alif'], MASTERY_LEVEL, false],
        [['ba'], MASTERY_LEVEL - 1, false],
        [['ta'], 1, true],
      ],
    });
    const results = [
      { id: 'alif', isCorrect: true },
      { id: 'ba', isCorrect: true },
      { id: 'ta', isCorrect: false },
      { id: 'ta', isCorrect: true },
    ];
    expect(summarizeLesson(p, 'letters', ['alif', 'ba', 'ta'], results)).toEqual({
      acquired: ['alif'],
      learning: ['ba'],
      missed: ['ta'],
    });
  });

  it('un élément raté puis réussi reste dans « ratés »', () => {
    const p = build({ letters: [[['alif'], MASTERY_LEVEL, false]] });
    const results = [
      { id: 'alif', isCorrect: false },
      { id: 'alif', isCorrect: true },
    ];
    expect(summarizeLesson(p, 'letters', ['alif'], results).missed).toEqual(['alif']);
  });
});

describe('questions de la leçon', () => {
  const progress = createEmptyProgress();
  const cases = [
    ['letters', stepIds('lettres')],
    ['harakat', stepIds('voyelles')],
    ['words', stepIds('mots')],
    ['grammar', [...stepIds('regles'), ...stepIds('grammaire')]],
  ];

  it.each(cases)('%s : une question bien formée pour chaque élément', (collection, ids) => {
    for (const id of ids) {
      for (const seed of [1, 2, 3]) {
        const q = buildLessonQuestion(collection, id, progress, CONTENT, seededRandom(seed));
        expect(q.collection).toBe(collection);
        expect(q.id).toBe(id);
        expect(q.instruction).toBeTruthy();
        expect(q.subject.text, id).toBeTruthy();
        expect(q.choices.length, id).toBeGreaterThanOrEqual(2);
        expect(new Set(q.choices.map((c) => c.id)).size).toBe(q.choices.length);
        expect(
          q.choices.filter((c) => c.id === q.correctId),
          id,
        ).toHaveLength(1);
        // La correction montre toujours du texte arabe et la bonne réponse.
        expect(q.answer.text, id).toMatch(/[؀-ۿ]/);
        expect(q.answer.label || q.answer.explanation, id).toBeTruthy();
      }
    }
  });

  it('mot : la correction donne le mot vocalisé, sa lecture et son sens', () => {
    const q = buildLessonQuestion('words', 'kitab', progress, CONTENT, seededRandom(1));
    const word = words.find((w) => w.id === 'kitab');
    expect(q.answer).toEqual({
      text: word.text,
      label: word.transliteration,
      translation: word.translation,
    });
    expect(q.correctId).toBe(word.transliteration);
    expect(q.choices).toHaveLength(4);
  });

  it('collection sans question de leçon : erreur explicite', () => {
    expect(() => buildLessonQuestion('verses', '1-1', progress, CONTENT)).toThrow(/verses/);
  });
});
