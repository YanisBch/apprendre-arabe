// Module « Comprendre » (v12) : calculs, questions et cohérence du contenu.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  buildAffixQuestion,
  buildSurahQuiz,
  buildVerseQuestion,
  buildWordQuestion,
  countUnderstood,
  formatPercent,
  meaningStatus,
  quranCoverage,
  sameRoot,
  splitAffix,
  wordKey,
} from './comprehension.js';
import { createEmptyProgress, recordItemAnswer } from './progress.js';
import { splitQuranWords } from './quranText.js';
import { seededRandom } from '../test-utils/seededRandom.js';
import { affixes, lexicon, quranWordCount, surahs, wordKeys } from '../content/comprehension.js';
import surahsData from '../data/comprehension/surahs.json';
import fatiha from '../data/fatiha.json';
import rulesData from '../data/grammar/rules.json';

const NOW = 1_700_000_000_000;
const answer = (p, key, ...results) =>
  results.reduce((acc, ok) => recordItemAnswer(acc, 'meaning', key, ok, NOW), p);
const SEEDS = Array.from({ length: 25 }, (_, i) => i + 1);

/** Quatre propositions distinctes, dont la bonne. */
function expectValid(q) {
  expect(q.choices).toHaveLength(4);
  expect(new Set(q.choices.map((c) => c.id)).size).toBe(4);
  expect(new Set(q.choices.map((c) => c.label)).size).toBe(4);
  expect(q.choices.filter((c) => c.id === q.correctId)).toHaveLength(1);
}

describe('état et pourcentage', () => {
  it('compris après deux bonnes réponses ; une erreur fait redescendre', () => {
    const p = createEmptyProgress();
    const key = wordKey('min');
    expect(meaningStatus(p, key)).toBe('new');
    expect(meaningStatus(answer(p, key, true), key)).toBe('learning');
    expect(meaningStatus(answer(p, key, true, true), key)).toBe('mastered');
    expect(meaningStatus(answer(p, key, true, true, false), key)).toBe('learning');
  });

  it('le pourcentage ne compte que les mots compris', () => {
    const p = createEmptyProgress();
    const small = [
      { id: 'min', count: 30 },
      { id: 'fi', count: 20 },
    ];
    expect(quranCoverage(p, small, 1000)).toBe(0);
    const known = answer(answer(p, wordKey('min'), true, true), wordKey('fi'), true);
    expect(quranCoverage(known, small, 1000)).toBe(3);
    expect(countUnderstood(known, wordKeys)).toBe(1);
    expect(formatPercent(4.1)).toBe('4,1 %');
  });

  it('une réponse ne touche ni la lecture, ni les erreurs, ni la maîtrise des mots', () => {
    const p = createEmptyProgress();
    const after = answer(p, wordKey('min'), false);
    expect({ ...after, meaning: {} }).toEqual(p);
  });
});

describe('contenu', () => {
  it('lexique : trié par fréquence, sans doublon de sens ni d’identifiant', () => {
    const counts = lexicon.map((e) => e.count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(new Set(lexicon.map((e) => e.id)).size).toBe(lexicon.length);
    expect(new Set(lexicon.map((e) => e.meaning)).size).toBe(lexicon.length);
    expect(counts.reduce((a, b) => a + b, 0)).toBeLessThan(quranWordCount);
    for (const e of lexicon) expect(e.text).toBe(e.text.normalize('NFC'));
  });

  it('chaque verset garde son empreinte et a un sens par mot', () => {
    const ids = new Set(lexicon.map((e) => e.id));
    for (const verse of surahsData.surahs.flatMap((s) => s.verses)) {
      const hash = createHash('sha256').update(verse.textUthmani, 'utf8').digest('hex');
      expect(hash, verse.id).toBe(verse.quran.sha256Uthmani);
      expect(splitQuranWords(verse.textUthmani), verse.id).toHaveLength(verse.words.length);
      expect(verse.meaning, verse.id).toBeTruthy();
      for (const w of verse.words) {
        expect(w.meaning, verse.id).toBeTruthy();
        if (w.lexiconId) expect(ids, verse.id).toContain(w.lexiconId);
      }
    }
  });

  it('les versets déjà importés depuis Tanzil sont identiques', () => {
    const known = new Map(
      [...fatiha.verses, ...rulesData.rules.flatMap((r) => r.examples)]
        .filter((e) => e.textUthmani)
        .map((e) => [e.quran.references[0], e.textUthmani]),
    );
    const shared = surahs.flatMap((s) => s.verses).filter((v) => known.has(v.quran.references[0]));
    expect(shared).toHaveLength(7); // 1:1 à 1:6 et 112:4
    for (const v of shared) expect(v.textUthmani).toBe(known.get(v.quran.references[0]));
  });

  it('les mots de même racine forment une famille', () => {
    const ilm = lexicon.find((e) => e.id === 'ilm');
    expect(sameRoot(ilm, lexicon).map((e) => e.id)).toEqual(['alima', 'alim', 'alam']);
    expect(sameRoot({ id: 'min', root: null }, lexicon)).toEqual([]);
  });
});

describe('questions', () => {
  it.each(SEEDS)('mots et morceaux (tirage %i)', (seed) => {
    const random = seededRandom(seed);
    for (const e of lexicon) {
      const q = buildWordQuestion(e, lexicon, seed % 3, random);
      expectValid(q);
      const others = q.choices.filter((c) => c.id !== e.id);
      for (const c of others) {
        const other = lexicon.find((x) => x.id === c.id);
        expect(other.near.some((n) => e.near.includes(n))).toBe(false);
      }
    }
    for (const a of affixes) expectValid(buildAffixQuestion(a, affixes, random));
  });

  it.each(SEEDS)('sourates (tirage %i)', (seed) => {
    const random = seededRandom(seed);
    for (const surah of surahs) {
      const quiz = buildSurahQuiz(surah, surahs, random);
      quiz.forEach(expectValid);
      expect(quiz.filter((q) => q.key)).toHaveLength(surah.verses.length);
    }
  });

  it('deux versets de même texte ne sont jamais opposés (109:3 et 109:5)', () => {
    const surah = surahs.find((s) => s.number === 109);
    for (const seed of SEEDS) {
      const q = buildVerseQuestion(surah.verses[2], surah, surahs, seededRandom(seed));
      expect(q.choices.map((c) => c.id)).not.toContain('109-5');
    }
  });

  it('le découpage d’un mot ne change pas son texte', () => {
    for (const a of affixes) {
      const parts = splitAffix(a.example.text, a.example.parts, a.position);
      expect(parts.map((p) => p.text).join('')).toBe(a.example.text);
      expect(parts.some((p) => p.on)).toBe(true);
    }
    expect(() => splitAffix('كتاب', ['و'], 'devant')).toThrow(/introuvable/);
  });
});
