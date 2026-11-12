// Classement solaire / lunaire et transformation avec ال (v6).
import { describe, expect, it } from 'vitest';
import alphabet from '../../data/alphabet.json';
import nounsData from '../../data/grammar/nouns.json';
import sunMoonData from '../../data/sunMoon.json';
import { seededRandom } from '../../test-utils/seededRandom.js';
import {
  HAMZA_CHARS,
  MOON_LETTERS,
  SUN_LETTERS,
  buildClassificationQuestion,
  buildSunMoonPool,
  buildTransformationQuestion,
  classifyChar,
  classifyWord,
  firstLetterId,
  isTransformationCorrect,
  pronunciationDistractors,
  wordsForLetter,
} from './sunMoon.js';

const { letters } = alphabet;
const pool = buildSunMoonPool(sunMoonData.letters, nounsData.nouns, letters);
const word = (text, transliteration, type = classifyWord(text)) => ({
  letterId: firstLetterId(text, letters),
  type,
  indefinite: { text, transliteration },
  translation: '',
  source: 'test',
});

describe('classement des lettres', () => {
  it('14 lettres solaires et 14 lunaires, sans recouvrement', () => {
    expect([...SUN_LETTERS]).toHaveLength(14);
    expect([...MOON_LETTERS]).toHaveLength(14);
    expect([...SUN_LETTERS].filter((c) => MOON_LETTERS.includes(c))).toEqual([]);
  });

  it('les deux listes couvrent exactement les 28 lettres de l’alphabet', () => {
    expect([...SUN_LETTERS, ...MOON_LETTERS].sort()).toEqual(letters.map((l) => l.char).sort());
  });

  it.each([...'تثدذرزسشصضطظلن'])('%s est solaire', (char) => {
    expect(classifyChar(char)).toBe('sun');
  });

  it.each([...'ابجحخعغفقكمهوي'])('%s est lunaire', (char) => {
    expect(classifyChar(char)).toBe('moon');
  });

  it.each([...HAMZA_CHARS])('la hamza (%s) est lunaire', (char) => {
    expect(classifyChar(char)).toBe('moon');
  });

  it('un caractère qui n’est pas une lettre n’a pas de catégorie', () => {
    expect(classifyChar('َ')).toBeNull();
    expect(classifyChar('a')).toBeNull();
    expect(classifyChar('ة')).toBeNull();
  });

  it('un mot est classé d’après sa première lettre, signes ignorés', () => {
    expect(classifyWord('شَمْسٌ')).toBe('sun');
    expect(classifyWord('قَمَرٌ')).toBe('moon');
    expect(classifyWord('نُورٌ')).toBe('sun');
    expect(classifyWord('أَرْضٌ')).toBe('moon');
    expect(classifyWord('')).toBeNull();
  });

  it('une hamza initiale compte comme un alif', () => {
    expect(firstLetterId('إِيمَانٌ', letters)).toBe('alif');
    expect(firstLetterId('أَرْضٌ', letters)).toBe('alif');
    expect(firstLetterId('شَمْسٌ', letters)).toBe('shin');
  });
});

describe('sunMoon.json est cohérent avec la règle', () => {
  it('chaque lettre a la catégorie donnée par la règle', () => {
    for (const entry of sunMoonData.letters) {
      const char = letters.find((l) => l.id === entry.letterId).char;
      expect(entry.type, entry.letterId).toBe(classifyChar(char));
    }
  });

  it('chaque exemple commence par sa lettre', () => {
    for (const entry of sunMoonData.letters) {
      expect(firstLetterId(entry.example.indefinite.text, letters), entry.letterId).toBe(
        entry.letterId,
      );
    }
  });

  it('les noms de la grammaire (v3) sont classés comme la règle le prévoit', () => {
    for (const noun of nounsData.nouns) {
      expect(classifyWord(noun.indefinite.text), noun.id).toBe(noun.articleType);
    }
  });

  it('la réserve de mots couvre les 28 lettres', () => {
    for (const letter of letters) {
      expect(wordsForLetter(pool, letter.id).length, letter.id).toBeGreaterThan(0);
    }
    expect(pool.every((w) => w.letterId && ['sun', 'moon'].includes(w.type))).toBe(true);
  });
});

describe('transformation avec ال', () => {
  it.each([
    ['شَمْسٌ', 'šamsun', 'الشَّمْسُ', 'aš-šamsu'],
    ['قَمَرٌ', 'qamarun', 'الْقَمَرُ', 'al-qamaru'],
    ['نُورٌ', 'nūrun', 'النُّورُ', 'an-nūru'],
    ['لَيْلٌ', 'laylun', 'اللَّيْلُ', 'al-laylu'],
    ['إِنْسَانٌ', 'insānun', 'الْإِنْسَانُ', 'al-insānu'],
    ['ضَالِّينَ', 'ḍāllīna', 'الضَّالِّينَ', 'aḍ-ḍāllīna'],
  ])('%s → %s', (text, transliteration, expectedText, expectedReading) => {
    const q = buildTransformationQuestion(word(text, transliteration), seededRandom(1));
    expect(q.writing.correctId).toBe(expectedText.normalize('NFC'));
    expect(q.reading.correctId).toBe(expectedReading);
  });

  it('l’article fait disparaître le tanwīn, à l’écrit comme à l’oral', () => {
    const q = buildTransformationQuestion(word('كِتَابٌ', 'kitābun'), seededRandom(2));
    expect(q.writing.correctId).not.toMatch(/[ًٌٍ]/);
    expect(q.reading.correctId).toBe('al-kitābu');
  });

  it('chaque exemple de sunMoon.json se transforme : shadda si solaire, sukūn si lunaire', () => {
    for (const entry of sunMoonData.letters) {
      const q = buildTransformationQuestion(
        { ...entry, indefinite: entry.example.indefinite, translation: '' },
        seededRandom(3),
      );
      const afterArticle = q.writing.correctId.slice(2);
      if (entry.type === 'sun') {
        expect(afterArticle, entry.letterId).toMatch(/^.[^ْ]*ّ/u);
        expect(q.reading.correctId, entry.letterId).toMatch(/^a(.)-\1/u);
      } else {
        expect(q.writing.correctId[2], entry.letterId).toBe('ْ');
        expect(q.reading.correctId, entry.letterId).toMatch(/^al-/);
      }
    }
  });

  it('propose 4 formes écrites et des prononciations distinctes, dont la bonne', () => {
    for (const w of pool) {
      const q = buildTransformationQuestion(w, seededRandom(4));
      const written = q.writing.choices.map((c) => c.id);
      const readings = q.reading.choices.map((c) => c.id);
      expect(written).toContain(q.writing.correctId);
      expect(new Set(written).size).toBe(written.length);
      expect(readings).toContain(q.reading.correctId);
      expect(new Set(readings).size).toBe(readings.length);
      expect(readings.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('les prononciations erronées reprennent les erreurs typiques', () => {
    expect(pronunciationDistractors({ text: 'شَمْسٌ', transliteration: 'šamsun' })).toEqual([
      'al-šamsu',
      'aš-šamsun',
      'a-šamsu',
    ]);
    expect(pronunciationDistractors({ text: 'قَمَرٌ', transliteration: 'qamarun' })).toEqual([
      'aq-qamaru',
      'al-qamarun',
      'a-qamaru',
    ]);
  });

  it('n’est réussie que si l’écriture et la prononciation sont justes', () => {
    const q = buildTransformationQuestion(word('شَمْسٌ', 'šamsun'), seededRandom(5));
    const { correctId: w } = q.writing;
    const { correctId: r } = q.reading;
    expect(isTransformationCorrect(q, w, r)).toBe(true);
    expect(isTransformationCorrect(q, w, 'al-šamsu')).toBe(false);
    expect(isTransformationCorrect(q, 'الْشَمْسُ', r)).toBe(false);
  });
});

describe('exercice de classement', () => {
  it('demande la catégorie du mot, et l’enregistre sur sa première lettre', () => {
    const q = buildClassificationQuestion(word('شَمْسٌ', 'šamsun'));
    expect(q).toMatchObject({ collection: 'sunMoon', itemId: 'shin', correctId: 'sun' });
    expect(q.choices.map((c) => c.id)).toEqual(['sun', 'moon']);
    expect(q.explanation).toContain('الشَّمْسُ'.normalize('NFC'));
  });

  it('une lunaire : le lām se prononce', () => {
    const q = buildClassificationQuestion(word('قَمَرٌ', 'qamarun'));
    expect(q.correctId).toBe('moon');
    expect(q.explanation).toContain('se prononce');
  });
});
