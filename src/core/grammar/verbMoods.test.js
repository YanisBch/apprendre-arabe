// Modes du verbe (v7). Logique testée sur des phrases inventées ; les exercices réels sont
// contrôlés sur le texte coranique dès qu'il est présent (fatiha.json, rules.json, verses.json).
import { describe, expect, it } from 'vitest';
import fatiha from '../../data/fatiha.json';
import rulesData from '../../data/grammar/rules.json';
import verbMoods from '../../data/grammar/verbMoods.json';
import versesData from '../../data/verses.json';
import {
  MOODS,
  MOOD_SIGNS,
  availableMoodItems,
  buildMoodQuestion,
  checkMoodItem,
  coversAllMoods,
  explainMood,
  hasSign,
  skeleton,
  verseLookup,
} from './verbMoods.js';

const lookup = verseLookup({
  fatiha: fatiha.verses,
  ruleExamples: rulesData.rules.flatMap((r) => r.examples),
  verses: versesData.verses,
});

// Phrases inventées (non coraniques) pour tester la logique.
const FAKE = 'لَمْ يَكْتُبْ وَلَنْ يَكْتُبُوا مَا يَكْتُبُونَ';
const item = (patch) => ({
  id: 't',
  ref: 'x',
  wordIndex: 1,
  skeleton: 'يكتب',
  mood: 'jussif',
  sign: 'sukun',
  marker: { wordIndex: 0, skeleton: 'لم', label: 'lam' },
  ...patch,
});

describe('squelette et signe final', () => {
  it('retire voyelles, shadda, tatwīl, alif suscrit et signes de pause', () => {
    expect(skeleton('يَكْتُبُونَ')).toBe('يكتبون');
    expect(skeleton('حَتَّىٰ')).toBe('حتى');
    expect(skeleton('لَّن')).toBe('لن');
    expect(skeleton('ٱلرَّحْمَـٰنِ')).toBe('ٱلرحمن');
  });

  it.each([
    ['يَكْتُبُ', 'damma', true],
    ['يَكْتُبَ', 'fatha', true],
    ['يَكْتُبْ', 'sukun', true],
    ['يَكْتُبُونَ', 'nun', true],
    ['يَكْتُبُوا', 'nun_dropped', true],
    ['يَكْتُبُ', 'sukun', false],
    ['يَكُن', 'sukun', false], // nūn sans sukūn écrit (assimilé au mot suivant)
  ])('%s : %s → %s', (word, sign, expected) => {
    expect(hasSign(word, sign)).toBe(expected);
  });
});

describe('contrôle d’un exercice sur le texte', () => {
  it('accepte un exercice cohérent', () => {
    expect(checkMoodItem(item(), FAKE)).toEqual([]);
    expect(
      checkMoodItem(
        item({
          wordIndex: 3,
          skeleton: 'يكتبوا',
          mood: 'subjonctif',
          sign: 'nun_dropped',
          marker: { wordIndex: 2, skeleton: 'ولن', label: 'lan' },
        }),
        FAKE,
      ),
    ).toEqual([]);
  });

  it('détecte un mauvais mot, un mauvais signe, une particule absente', () => {
    expect(checkMoodItem(item({ wordIndex: 2 }), FAKE)[0]).toMatch(/est « ولن »/);
    expect(checkMoodItem(item({ sign: 'fatha' }), FAKE)[0]).toMatch(/signe attendu absent/);
    expect(checkMoodItem(item({ marker: { wordIndex: 2, skeleton: 'لم' } }), FAKE)[0]).toMatch(
      /particule/,
    );
    expect(checkMoodItem(item({ wordIndex: 9 }), FAKE)[0]).toMatch(/pas de mot/);
  });
});

describe('verbMoods.json', () => {
  it('chaque exercice a un mode, un signe et une règle à valider', () => {
    for (const i of verbMoods.items) {
      expect(MOODS[i.mood], i.id).toBeDefined();
      expect(MOOD_SIGNS[i.sign], i.id).toBeDefined();
      expect(i.validation.status).toBe('à valider');
      expect(i.mood !== 'indicatif' || i.marker === null || i.marker.skeleton === 'لا').toBe(true);
    }
    expect(verbMoods.rule.validation.status).toBe('à valider');
    expect(new Set(verbMoods.items.map((i) => i.id)).size).toBe(verbMoods.items.length);
  });

  it('chaque verset cité est soit déjà présent, soit à importer', () => {
    const toImport = new Set(versesData.verses.map((v) => v.ref));
    for (const i of verbMoods.items)
      expect(lookup(i.ref) !== null || toImport.has(i.ref), i.ref).toBe(true);
  });

  it('les exercices dont le verset est présent sont cohérents avec le texte coranique', () => {
    for (const i of verbMoods.items) {
      const verse = lookup(i.ref);
      if (verse) expect(checkMoodItem(i, verse.text), i.id).toEqual([]);
    }
  });

  it('avant l’import, seuls les exercices d’al-Fātiḥa sont disponibles (indicatif seul)', () => {
    const available = availableMoodItems(verbMoods.items, lookup);
    expect(available.map((i) => i.id)).toEqual(expect.arrayContaining(['1-5-a', '1-5-b']));
    if (!versesData.verses.some((v) => v.text)) expect(coversAllMoods(available)).toBe(false);
  });
});

describe('question', () => {
  it('surligne le verbe et sa particule, en graphie ʿUthmānī quand elle se découpe pareil', () => {
    const q = buildMoodQuestion(
      verbMoods.items.find((i) => i.id === '1-5-a'),
      lookup,
    );
    expect(q).toMatchObject({
      collection: 'irab',
      itemId: 'mode:1-5-a',
      focus: 1,
      markerIndex: null,
      correctId: 'indicatif',
    });
    expect(q.words).toHaveLength(4);
    expect(q.words[1]).toBe(fatiha.verses[4].textUthmani.split(' ')[1]);
    expect(q.choices.map((c) => c.id)).toEqual(['indicatif', 'subjonctif', 'jussif']);
  });

  it('explication construite à partir de la particule et du signe', () => {
    expect(explainMood(item())).toBe('Après lam, le verbe est au jussif (majzūm) : sukūn final.');
    expect(explainMood(item({ mood: 'indicatif', sign: 'damma', marker: null }))).toMatch(
      /^Sans particule/,
    );
  });
});
