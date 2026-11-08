import { describe, expect, it } from 'vitest';
import {
  buildApplicationQuestion,
  buildIdentificationQuestion,
  buildPauseQuestion,
  maskHamza,
} from './questions.js';
import { pauseReading } from './pause.js';
import nounsData from '../../data/grammar/nouns.json';
import pronounsData from '../../data/grammar/pronouns.json';
import { seededRandom } from '../../test-utils/seededRandom.js';

const { nouns } = nounsData;
const { pronouns } = pronounsData;
const SEEDS = Array.from({ length: 25 }, (_, i) => i);

/** Vérifications communes à toute question à choix. */
function expectWellFormed(q, count) {
  expect(q.choices).toHaveLength(count);
  expect(new Set(q.choices.map((c) => c.id)).size).toBe(count);
  expect(q.choices.map((c) => c.id)).toContain(q.correctId);
  expect(q.instruction).toBeTruthy();
  expect(q.explanation).toBeTruthy();
}

describe('application', () => {
  it.each(['article_sun', 'article_moon', 'tanwin'])(
    '%s : 4 propositions dont la bonne',
    (ruleId) => {
      SEEDS.forEach((seed) => {
        const q = buildApplicationQuestion(ruleId, nouns, seededRandom(seed));
        expectWellFormed(q, 4);
        expect(q.ruleId).toBe(ruleId);
      });
    },
  );

  it('article solaire : la bonne réponse porte une shadda', () => {
    const q = buildApplicationQuestion('article_sun', nouns, seededRandom(3));
    expect(q.correctId).toContain('ّ');
    const noun = nouns.find((n) => n.indefinite.text === q.subject.text);
    expect(q.correctId).toBe(noun.definite.text);
  });

  it('tanwīn : ne propose que des noms qui prennent le tanwīn', () => {
    SEEDS.forEach((seed) => {
      const q = buildApplicationQuestion('tanwin', nouns, seededRandom(seed));
      const noun = nouns.find((n) => n.definite.text === q.subject.text);
      expect(noun.takesTanwin).toBe(true);
      expect(q.correctId).toBe(noun.indefinite.text);
    });
  });
});

describe('identification', () => {
  const data = { nouns, pronouns };
  const expected = { article_sun: 2, article_moon: 2, gender: 2, number: 3, hamza: 4, pronouns: 4 };
  it.each(Object.entries(expected))('%s : %i propositions', (ruleId, count) => {
    SEEDS.forEach((seed) => {
      const q = buildIdentificationQuestion(ruleId, data, seededRandom(seed));
      expectWellFormed(q, count);
    });
  });

  it('solaire / lunaire : réponse conforme au type de la règle', () => {
    SEEDS.forEach((seed) => {
      expect(buildIdentificationQuestion('article_sun', data, seededRandom(seed)).correctId).toBe(
        'sun',
      );
      expect(buildIdentificationQuestion('article_moon', data, seededRandom(seed)).correctId).toBe(
        'moon',
      );
    });
  });

  it('genre : uniquement sur des noms au singulier', () => {
    SEEDS.forEach((seed) => {
      const q = buildIdentificationQuestion('gender', data, seededRandom(seed));
      const noun = nouns.find((n) => n.indefinite.text === q.subject.text);
      expect(noun.number).toBe('singular');
      expect(q.correctId).toBe(noun.gender);
    });
  });

  it('hamza : le mot affiché masque le support', () => {
    expect(maskHamza('مُؤْمِنٌ')).toBe('مُءْمِنٌ'.normalize('NFC'));
    expect(maskHamza('أَرْضٌ')).toBe('ءَرْضٌ'.normalize('NFC'));
    expect(maskHamza('كِتَابٌ')).toBe('كِتَابٌ');
  });

  it('refuse une règle sans identification', () => {
    expect(() => buildIdentificationQuestion('tanwin', data)).toThrow();
  });
});

describe('lecture en pause', () => {
  it.each(['pause', 'ta_marbuta'])('%s : deux étapes, 4 propositions chacune', (ruleId) => {
    SEEDS.forEach((seed) => {
      const q = buildPauseQuestion(ruleId, nouns, seededRandom(seed));
      expect(q.liaison.correctId).toBe(q.word.transliteration);
      expect(q.pause.correctId).toBe(pauseReading(q.word));
      for (const step of [q.liaison, q.pause]) {
        expect(step.choices).toHaveLength(4);
        expect(new Set(step.choices.map((c) => c.id)).size).toBe(4);
        expect(step.choices.map((c) => c.id)).toContain(step.correctId);
      }
    });
  });

  it('tā’ marbūṭa : uniquement des mots en ة, lus en « h » en pause', () => {
    SEEDS.forEach((seed) => {
      const q = buildPauseQuestion('ta_marbuta', nouns, seededRandom(seed));
      expect(q.word.text).toContain('ة');
      expect(q.pause.correctId).toMatch(/h$/);
    });
  });

  it('pause : jamais de ة', () => {
    SEEDS.forEach((seed) => {
      expect(buildPauseQuestion('pause', nouns, seededRandom(seed)).word.text).not.toContain('ة');
    });
  });
});
