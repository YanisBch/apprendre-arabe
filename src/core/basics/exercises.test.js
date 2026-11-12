// Sons proches, voyelles, dictée des voyelles et erreurs fréquentes (v6).
import { describe, expect, it } from 'vitest';
import alphabet from '../../data/alphabet.json';
import hamzaData from '../../data/hamza.json';
import harakatData from '../../data/harakat.json';
import soundPairsData from '../../data/soundPairs.json';
import wordsData from '../../data/words.json';
import { seededRandom } from '../../test-utils/seededRandom.js';
import { buildPairQuestion, pairChoiceIds, relatedLetterIds } from './soundPairs.js';
import {
  MARK_OPTIONS,
  assembleVocalization,
  buildCorrectionQuestion,
  buildVocalizationDictation,
  checkVocalization,
  isCorrectionCorrect,
  marksKey,
  typicalErrors,
} from './vocalization.js';
import {
  SHORT_VOWEL_IDS,
  buildLengthQuestion,
  buildVowelQuestion,
  shortLongPairs,
  shortVowelTable,
} from './vowels.js';

const { letters } = alphabet;
const { harakat } = harakatData;
const { pairs } = soundPairsData;
const { words } = wordsData;
const hamza = hamzaData.forms.find((f) => f.id === 'hamza');
const getLetter = (id) => (id === 'hamza' ? hamza : letters.find((l) => l.id === id));
const letter = (id) => letters.find((l) => l.id === id);
const pair = (id) => pairs.find((p) => p.id === id);

describe('sons proches', () => {
  it('ث est proposée en troisième avec ص / س (elle est confondue avec س)', () => {
    expect(relatedLetterIds(pair('sad-sin'), pairs)).toEqual(['tha']);
    expect(relatedLetterIds(pair('tha-sin'), pairs)).toEqual(['sad']);
  });

  it('sans lettre voisine, seules les deux lettres de la paire sont proposées', () => {
    expect(relatedLetterIds(pair('qaf-kaf'), pairs)).toEqual([]);
    expect(pairChoiceIds(pair('qaf-kaf'), pairs, seededRandom(1)).sort()).toEqual(['kaf', 'qaf']);
  });

  it.each(pairs.map((p) => [p.id, p]))('%s : 2 ou 3 propositions, dont la paire', (_id, p) => {
    for (let seed = 0; seed < 5; seed += 1) {
      const ids = pairChoiceIds(p, pairs, seededRandom(seed));
      expect(ids.length).toBeGreaterThanOrEqual(2);
      expect(ids.length).toBeLessThanOrEqual(3);
      expect(ids).toEqual(expect.arrayContaining(p.letters));
    }
  });

  it('mode audio : la lettre à entendre est une lettre de la paire, parmi les propositions', () => {
    for (let seed = 0; seed < 10; seed += 1) {
      const q = buildPairQuestion(pair('ayn-hamza'), {
        allPairs: pairs,
        getLetter,
        mode: 'audio',
        random: seededRandom(seed),
      });
      expect(['ayn', 'hamza']).toContain(q.correctId);
      expect(q.audioOf.id).toBe(q.correctId);
      expect(q.choices.map((c) => c.id)).toContain(q.correctId);
      expect(q).toMatchObject({ collection: 'soundPairs', itemId: 'ayn-hamza' });
    }
  });

  it('mode lecture : la translittération désigne un des deux mots de la paire minimale', () => {
    for (let seed = 0; seed < 10; seed += 1) {
      const p = pair('sad-sin');
      const q = buildPairQuestion(p, {
        allPairs: pairs,
        getLetter,
        mode: 'reading',
        random: seededRandom(seed),
      });
      const target = p.minimalPair.find((w) => w.letterId === q.correctId);
      expect(q.instruction).toContain(target.transliteration);
      expect(q.choices).toHaveLength(2);
      expect(q.audioOf).toBeNull();
      expect(q.explanation).toContain(p.tip);
    }
  });
});

describe('voyelles brèves', () => {
  it('donne un exemple des 3 voyelles sur chaque lettre de base (27, sans l’alif)', () => {
    const table = shortVowelTable(letters, harakat);
    expect(table).toHaveLength(27);
    expect(table.find((row) => row.letterId === 'alif')).toBeUndefined();
    const ba = table.find((row) => row.letterId === 'ba');
    expect(ba.examples.map((e) => e.transliteration)).toEqual(['ba', 'bu', 'bi']);
    expect(ba.examples.map((e) => e.text)).toEqual(['بَ', 'بُ', 'بِ']);
  });

  it('identifier puis lire : les deux étapes ont une seule bonne réponse cohérente', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const q = buildVowelQuestion(letter('kaf'), harakat, seededRandom(seed));
      expect(SHORT_VOWEL_IDS).toContain(q.identify.correctId);
      expect(q.itemId).toBe(q.identify.correctId);
      const expected = { fatha: 'ka', damma: 'ku', kasra: 'ki' }[q.identify.correctId];
      expect(q.read.correctId).toBe(expected);
      expect(q.read.choices.map((c) => c.id).sort()).toEqual(['ka', 'ki', 'ku']);
    }
  });

  it('refuse l’alif, qui ne porte pas de voyelle à ce stade', () => {
    expect(() => buildVowelQuestion(letter('alif'), harakat)).toThrow();
  });
});

describe('voyelles longues', () => {
  it('paires brève / longue : ka / kā, ku / kū, ki / kī', () => {
    expect(
      shortLongPairs(letter('kaf'), harakat).map((p) => [
        p.short.transliteration,
        p.long.transliteration,
      ]),
    ).toEqual([
      ['ka', 'kā'],
      ['ku', 'kū'],
      ['ki', 'kī'],
    ]);
    expect(shortLongPairs(letter('kaf'), harakat)[0].long.text).toBe('كَا');
  });

  it('la syllabe de même timbre et d’autre longueur est toujours proposée', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const q = buildLengthQuestion(letter('ba'), harakat, seededRandom(seed));
      const ids = q.choices.map((c) => c.id);
      expect(ids).toHaveLength(4);
      expect(new Set(ids).size).toBe(4);
      expect(ids).toContain(q.correctId);
      const counterpart = {
        fatha: 'long_a',
        long_a: 'fatha',
        damma: 'long_u',
        long_u: 'damma',
        kasra: 'long_i',
        long_i: 'kasra',
      }[q.correctId];
      expect(ids).toContain(counterpart);
    }
  });
});

describe('dictée des voyelles', () => {
  it('tous les segments de words.json ont une vocalisation connue', () => {
    const known = new Set(MARK_OPTIONS.map(marksKey));
    for (const w of words) {
      for (const s of w.segments) {
        if (s.marks.length > 0) expect(known.has(marksKey(s.marks)), `${w.id}`).toBe(true);
      }
    }
  });

  it.each(words.map((w) => [w.id, w]))(
    '%s : les bonnes réponses reconstituent le mot',
    (_id, w) => {
      const d = buildVocalizationDictation(w, seededRandom(7));
      const answers = Object.fromEntries(d.slots.map((s) => [s.index, s.correctKey]));
      expect(assembleVocalization(d, answers)).toBe(w.text.normalize('NFC'));
      expect(checkVocalization(d, answers)).toEqual({ correct: true, wrong: [] });
      for (const slot of d.slots.filter((s) => !s.fixed)) {
        expect(slot.options.map((o) => o.key)).toContain(slot.correctKey);
        expect(new Set(slot.options.map((o) => o.key)).size).toBe(slot.options.length);
      }
    },
  );

  it('signale les lettres mal vocalisées, et seulement elles', () => {
    const rabbi = words.find((w) => w.id === 'rabbi');
    const d = buildVocalizationDictation(rabbi, seededRandom(1));
    expect(checkVocalization(d, { 0: 'fatha', 1: 'kasra' })).toEqual({
      correct: false,
      wrong: [1],
    });
  });

  it('les lettres de prolongation sont affichées telles quelles', () => {
    const kitab = words.find((w) => w.id === 'kitab');
    const d = buildVocalizationDictation(kitab, seededRandom(1));
    expect(d.slots[2]).toMatchObject({ base: 'ا', fixed: true, options: [] });
  });
});

describe('erreurs fréquentes', () => {
  it('erreurs typiques : shadda oubliée, tanwīn oublié, sukūn vocalisé', () => {
    expect(typicalErrors(['shadda', 'kasra'])[0]).toBe('kasra');
    expect(typicalErrors(['dammatan'])[0]).toBe('damma');
    expect(typicalErrors(['sukun'])).toEqual(['fatha', 'kasra', 'damma']);
    expect(typicalErrors([])).toEqual([]);
    for (const marks of MARK_OPTIONS) expect(typicalErrors(marks)).not.toContain(marksKey(marks));
  });

  it.each(words.map((w) => [w.id, w]))(
    '%s : une seule lettre est fausse, et on peut la corriger',
    (_id, w) => {
      for (let seed = 0; seed < 5; seed += 1) {
        const q = buildCorrectionQuestion(w, seededRandom(seed));
        expect(q.wrongText).not.toBe(w.text.normalize('NFC'));
        expect(q.locate.choices.map((c) => c.id)).toContain(q.locate.correctId);
        expect(q.fix.choices.map((c) => c.id)).toContain(q.fix.correctId);
        expect(q.fix.choices.map((c) => c.id)).toContain(q.wrongKey);
        expect(new Set(q.fix.choices.map((c) => c.id)).size).toBe(q.fix.choices.length);
        expect(q.fix.correctId).toBe(marksKey(w.segments[q.wrongIndex].marks));
        expect(isCorrectionCorrect(q, q.locate.correctId, q.fix.correctId)).toBe(true);
        expect(isCorrectionCorrect(q, q.locate.correctId, q.wrongKey)).toBe(false);
      }
    },
  );
});
