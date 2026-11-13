// Accord de la désinence selon la fonction (v7).
import { describe, expect, it } from 'vitest';
import accordData from '../../data/grammar/irabAccord.json';
import nounsData from '../../data/grammar/nouns.json';
import { seededRandom } from '../../test-utils/seededRandom.js';
import { DESINENCES } from '../irab.js';
import { CASE_VOWELS, accordNouns, buildAccordQuestion, withCaseVowel } from './accord.js';

const nouns = accordNouns(nounsData.nouns);
const { functions, cases } = accordData;

describe('noms utilisables', () => {
  it('seulement des singuliers à déclinaison complète (29 noms)', () => {
    expect(nouns).toHaveLength(29);
    expect(nouns.every((n) => n.number === 'singular' && n.takesTanwin)).toBe(true);
    expect(nouns.map((n) => n.id)).not.toContain('kutub'); // pluriel brisé écarté
  });
});

describe('voyelle finale', () => {
  it.each([
    ['damma', 'الْكِتَابُ', 'al-kitābu'],
    ['fatha', 'الْكِتَابَ', 'al-kitāba'],
    ['kasra', 'الْكِتَابِ', 'al-kitābi'],
  ])('%s : %s', (vowel, text, translit) => {
    const kitab = nouns.find((n) => n.id === 'kitab');
    expect(withCaseVowel(kitab.definite, vowel)).toEqual({
      text: text.normalize('NFC'),
      transliteration: translit,
    });
  });

  it('tā’ marbūṭa et hamza finale portent aussi la voyelle', () => {
    const salah = nouns.find((n) => n.id === 'salah');
    expect(withCaseVowel(salah.definite, 'kasra').text).toBe('الصَّلَاةِ'.normalize('NFC'));
    const sama = nouns.find((n) => n.id === 'sama');
    expect(withCaseVowel(sama.definite, 'fatha')).toEqual({
      text: 'السَّمَاءَ'.normalize('NFC'),
      transliteration: 'as-samāʾa',
    });
  });

  it('la shadda et les autres signes sont conservés', () => {
    for (const n of nouns) {
      for (const vowel of CASE_VOWELS) {
        const form = withCaseVowel(n.definite, vowel).text;
        expect(form.replace(/[َ-ِ]/gu, '')).toBe(
          n.definite.text.normalize('NFC').replace(/[َ-ِ]/gu, ''),
        );
      }
    }
  });
});

describe('questions d’accord', () => {
  it('chaque fonction a un cas et une désinence connus', () => {
    for (const fn of functions) {
      expect(cases[fn.case], fn.id).toBeDefined();
      expect(DESINENCES[cases[fn.case].desinence]).toBeDefined();
      expect(fn.validation.status).toBe('à valider');
    }
    expect(accordData.rule.validation.status).toBe('à valider');
  });

  it.each([
    ['mubtada', 'damma'],
    ['fail', 'damma'],
    ['mafoul', 'fatha'],
    ['majrur_harf', 'kasra'],
    ['mudaf_ilayhi', 'kasra'],
  ])('%s → %s', (fnId, desinence) => {
    const fn = functions.find((f) => f.id === fnId);
    for (let seed = 0; seed < 10; seed += 1) {
      const q = buildAccordQuestion(fn, nouns, cases, seededRandom(seed));
      expect(q).toMatchObject({
        collection: 'irab',
        itemId: `accord:${fnId}`,
        correctId: desinence,
      });
      expect(q.choices.map((c) => c.id).sort()).toEqual(['damma', 'fatha', 'kasra']);
      expect(new Set(q.choices.map((c) => c.label)).size).toBe(3);
      // Le mot affiché n'a pas de voyelle finale : il ne donne pas la réponse.
      expect(q.subject.text).not.toMatch(/[َ-ِ]$/u);
    }
  });
});

describe('« revoir les erreurs » (v7)', async () => {
  const { createEmptyProgress, recordItemAnswer } = await import('../progress.js');
  const { buildReviewQuestion, planReview } = await import('../review.js');
  const { default: fatiha } = await import('../../data/fatiha.json');
  const { default: rulesData } = await import('../../data/grammar/rules.json');
  const { default: verbMoods } = await import('../../data/grammar/verbMoods.json');
  const { availableMoodItems, verseLookup } = await import('./verbMoods.js');
  const lookup = verseLookup({
    fatiha: fatiha.verses,
    ruleExamples: rulesData.rules.flatMap((r) => r.examples),
    verses: [],
  });
  const content = {
    letters: [],
    harakat: [],
    words: [],
    irab: { functions, cases, nouns, moods: availableMoodItems(verbMoods.items, lookup), lookup },
  };

  it('un accord raté revient, sous forme de question d’accord', () => {
    const p = recordItemAnswer(createEmptyProgress(), 'irab', 'accord:mafoul', false, 1);
    expect(planReview(p, content).map((x) => x.id)).toEqual(['accord:mafoul']);
    const q = buildReviewQuestion(
      { collection: 'irab', id: 'accord:mafoul' },
      p,
      content,
      seededRandom(1),
    );
    expect(q.correctId).toBe('fatha');
    expect(q.choices.map((c) => c.label).sort()).toEqual(['fatḥa', 'kasra', 'ḍamma']);
  });

  it('un mode de verbe raté revient avec le verbe seul (et sa particule)', () => {
    const p = recordItemAnswer(createEmptyProgress(), 'irab', 'mode:1-5-a', false, 1);
    const q = buildReviewQuestion(
      { collection: 'irab', id: 'mode:1-5-a' },
      p,
      content,
      seededRandom(1),
    );
    expect(q.correctId).toBe('indicatif');
    expect(q.text).toBe(fatiha.verses[4].textUthmani.split(' ')[1]);
  });

  it('un exercice dont le verset n’est pas importé est ignoré', () => {
    const p = recordItemAnswer(createEmptyProgress(), 'irab', 'mode:112-3-a', false, 1);
    if (!lookup('112:3')) expect(planReview(p, content)).toEqual([]);
  });
});
