// Liste des éléments à revoir (v5).
import { describe, expect, it } from 'vitest';
import {
  MISTAKE_EXIT_STREAK,
  applyMistakeAnswer,
  initialMistakes,
  isValidMistakes,
  itemKey,
  parseItemKey,
} from './mistakes.js';
import { createEmptyProgress, recordItemAnswer } from './progress.js';

const NOW = 1_794_300_000_000;
const state = (level, wrong, lastReviewedAt = 7) => ({
  level,
  dueAt: 3,
  correct: 0,
  wrong,
  lastReviewedAt,
});

describe('clés', () => {
  it('« collection:identifiant », dans les deux sens', () => {
    expect(itemKey('letters', 'ba')).toBe('letters:ba');
    expect(parseItemKey('words:ya_ayyuha')).toEqual({ collection: 'words', id: 'ya_ayyuha' });
  });
});

describe('applyMistakeAnswer', () => {
  it('une erreur met l’élément dans la liste', () => {
    expect(applyMistakeAnswer({}, 'letters', 'ba', false, NOW)).toEqual({
      'letters:ba': { since: NOW, streak: 0 },
    });
  });

  it('une nouvelle erreur remet la série à zéro sans changer la date de départ', () => {
    const list = { 'letters:ba': { since: 1, streak: 1 } };
    expect(applyMistakeAnswer(list, 'letters', 'ba', false, NOW)).toEqual({
      'letters:ba': { since: 1, streak: 0 },
    });
  });

  it(`l’élément sort après ${MISTAKE_EXIT_STREAK} bonnes réponses d’affilée`, () => {
    let list = applyMistakeAnswer({}, 'words', 'min', false, NOW);
    list = applyMistakeAnswer(list, 'words', 'min', true, NOW);
    expect(list['words:min']).toEqual({ since: NOW, streak: 1 });
    list = applyMistakeAnswer(list, 'words', 'min', true, NOW);
    expect(list).toEqual({});
  });

  it('une bonne réponse sur un élément absent ne change rien (même objet)', () => {
    const list = { 'letters:ta': { since: 1, streak: 0 } };
    expect(applyMistakeAnswer(list, 'letters', 'ba', true, NOW)).toBe(list);
  });

  it('la grammaire n’est pas concernée', () => {
    const list = {};
    expect(applyMistakeAnswer(list, 'grammar', 'article_moon', false, NOW)).toBe(list);
  });

  it('ne modifie pas la liste reçue', () => {
    const list = Object.freeze({ 'letters:ba': Object.freeze({ since: 1, streak: 1 }) });
    expect(() => applyMistakeAnswer(list, 'letters', 'ba', true, NOW)).not.toThrow();
    expect(list).toEqual({ 'letters:ba': { since: 1, streak: 1 } });
  });
});

describe('recordItemAnswer tient la liste à jour', () => {
  it('erreur puis deux bonnes réponses', () => {
    let p = recordItemAnswer(createEmptyProgress(), 'letters', 'ba', false, NOW);
    expect(Object.keys(p.mistakes)).toEqual(['letters:ba']);
    p = recordItemAnswer(p, 'letters', 'ba', true, NOW + 1);
    p = recordItemAnswer(p, 'letters', 'ba', true, NOW + 2);
    expect(p.mistakes).toEqual({});
    expect(p.letters.ba.wrong).toBe(1);
  });

  it('bonne réponse hors liste : le champ n’est pas touché', () => {
    const before = createEmptyProgress();
    const after = recordItemAnswer(before, 'letters', 'ba', true, NOW);
    expect(after.mistakes).toBe(before.mistakes);
  });
});

describe('initialMistakes (migration depuis la v4)', () => {
  it('retient les éléments ratés encore au niveau 1 ou moins', () => {
    const data = {
      letters: { ba: state(1, 2), ta: state(3, 1), tha: state(0, 0) },
      harakat: { shadda: state(0, 1, null) },
      words: { min: state(1, 1) },
      grammar: { article_moon: state(0, 4) },
    };
    expect(initialMistakes(data)).toEqual({
      'letters:ba': { since: 7, streak: 0 },
      'harakat:shadda': { since: 3, streak: 0 }, // jamais répondu : date d'échéance
      'words:min': { since: 7, streak: 0 },
    });
  });

  it('tolère des collections absentes', () => {
    expect(initialMistakes({ letters: {} })).toEqual({});
  });
});

describe('isValidMistakes', () => {
  it.each([
    [{}, true],
    [{ 'letters:ba': { since: 1, streak: 0 } }, true],
    [[], false],
    [null, false],
    [{ ba: { since: 1, streak: 0 } }, false],
    [{ 'letters:ba': { since: 'hier', streak: 0 } }, false],
    [{ 'letters:ba': { since: 1, streak: -1 } }, false],
    [{ 'letters:ba': { since: 1, streak: 0.5 } }, false],
  ])('%j → %s', (value, expected) => {
    expect(isValidMistakes(value)).toBe(expected);
  });
});
