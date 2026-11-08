import { describe, expect, it } from 'vitest';
import {
  ALL_FORMS_FROM_LEVEL,
  FORMS,
  MAX_SIMILAR_DISTRACTORS,
  buildChoices,
  buildMatchingRound,
  buildRecognitionQuestion,
  pickForm,
} from './quiz.js';
import alphabet from '../data/alphabet.json';
import { seededRandom } from '../test-utils/seededRandom.js';

const { letters } = alphabet;
const byId = (id) => letters.find((l) => l.id === id);

describe('pickForm', () => {
  it('affiche la forme isolée pour une lettre peu connue', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      expect(pickForm(ALL_FORMS_FROM_LEVEL - 1, seededRandom(seed))).toBe('isolated');
    }
  });

  it('propose les quatre formes ensuite', () => {
    const seen = new Set();
    const random = seededRandom(5);
    for (let i = 0; i < 100; i += 1) seen.add(pickForm(ALL_FORMS_FROM_LEVEL, random));
    expect([...seen].sort()).toEqual([...FORMS].sort());
  });
});

describe('buildChoices', () => {
  it('renvoie 4 propositions distinctes contenant la bonne réponse', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const target = letters[seed % letters.length];
      const choices = buildChoices(target, letters, 4, seededRandom(seed));
      expect(choices).toHaveLength(4);
      expect(new Set(choices.map((c) => c.id)).size).toBe(4);
      expect(choices).toContain(target);
    }
  });

  it('inclut des lettres de forme semblable comme distracteurs', () => {
    const target = byId('ba');
    const choices = buildChoices(target, letters, 4, seededRandom(3));
    const similar = choices.filter((c) => target.similarTo.includes(c.id));
    expect(similar).toHaveLength(MAX_SIMILAR_DISTRACTORS);
  });

  it('fonctionne pour une lettre sans lettre semblable', () => {
    const choices = buildChoices(byId('mim'), letters, 4, seededRandom(1));
    expect(choices).toHaveLength(4);
  });
});

describe('buildRecognitionQuestion', () => {
  it('affiche la forme choisie de la lettre cible', () => {
    const target = byId('jim');
    const question = buildRecognitionQuestion(target, letters, 5, seededRandom(2));
    expect(question.letter).toBe(target);
    expect(question.displayed).toBe(target.forms[question.form]);
    expect(question.choices).toContain(target);
  });
});

describe('buildMatchingRound', () => {
  it('associe chaque lettre à sa translittération', () => {
    const subset = ['ba', 'ta', 'tha', 'nun'].map(byId);
    const round = buildMatchingRound(subset, seededRandom(4));
    expect(round.left).toHaveLength(4);
    expect(round.right).toHaveLength(4);
    round.left.forEach((item) => {
      const pair = round.right.find((r) => r.id === item.id);
      expect(pair.text).toBe(byId(item.id).transliteration);
      expect(item.text).toBe(byId(item.id).char);
    });
  });
});
