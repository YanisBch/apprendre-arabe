// Tests du moteur de règles de grammaire (exemples écrits à la main ;
// le contenu de nouns.json est vérifié séparément).
import { describe, expect, it } from 'vitest';
import { joinClusters, splitClusters } from './arabic.js';
import {
  SUN_LETTER_IDS,
  SUN_LETTERS,
  addArticle,
  hasArticle,
  isSunLetter,
  letterAfterArticle,
  removeTanwin,
} from './article.js';
import { toIndefinite } from './tanwin.js';
import { PAUSE_RULES, pauseReading, pauseRule } from './pause.js';
import { expectedHamzaForm, findHamza } from './hamza.js';
import { articleDistractors, readingDistractors, tanwinDistractors } from './distractors.js';
import alphabet from '../../data/alphabet.json';

const n = (s) => s.normalize('NFC');

describe('lettres solaires et lunaires', () => {
  it('14 solaires et 14 lunaires', () => {
    expect(SUN_LETTER_IDS).toHaveLength(14);
    expect([...SUN_LETTERS]).toHaveLength(14);
    const sun = alphabet.letters.filter((l) => SUN_LETTER_IDS.includes(l.id));
    expect(sun.map((l) => l.char).join('')).toBe(SUN_LETTERS);
    expect(alphabet.letters.filter((l) => !isSunLetter(l.char))).toHaveLength(14);
  });

  it('la hamza et l’alif sont lunaires', () => {
    ['ا', 'أ', 'إ', 'ء'].forEach((c) => expect(isSunLetter(c)).toBe(false));
  });
});

describe('découpage en groupes lettre + signes', () => {
  it('est réversible', () => {
    ['الشَّمْسُ', 'كِتَابٌ', 'رَبِّ'].forEach((w) =>
      expect(joinClusters(splitClusters(w))).toBe(n(w)),
    );
  });
});

describe('addArticle', () => {
  it('lettre lunaire : lām avec sukūn', () => {
    expect(addArticle({ text: 'كِتَابٌ', transliteration: 'kitābun' })).toEqual({
      text: n('الْكِتَابُ'),
      transliteration: 'al-kitābu',
      sun: false,
    });
  });

  it('lettre solaire : assimilation et shadda', () => {
    expect(addArticle({ text: 'شَمْسٌ', transliteration: 'šamsun' })).toEqual({
      text: n('الشَّمْسُ'),
      transliteration: 'aš-šamsu',
      sun: true,
    });
  });

  it('mot commençant par un lām (solaire)', () => {
    expect(addArticle({ text: 'لَيْلٌ', transliteration: 'laylun' }).text).toBe(n('اللَّيْلُ'));
  });

  it('mot commençant par une hamza (lunaire)', () => {
    expect(addArticle({ text: 'أَرْضٌ', transliteration: 'arḍun' })).toEqual({
      text: n('الْأَرْضُ'),
      transliteration: 'al-arḍu',
      sun: false,
    });
  });

  it('fatḥatān : l’alif final disparaît', () => {
    expect(addArticle({ text: 'كِتَابًا', transliteration: 'kitāban' }).text).toBe(n('الْكِتَابَ'));
  });

  it('nom sans tanwīn (duel) : seul l’article s’ajoute', () => {
    expect(addArticle({ text: 'جَنَّتَانِ', transliteration: 'ǧannatāni' })).toEqual({
      text: n('الْجَنَّتَانِ'),
      transliteration: 'al-ǧannatāni',
      sun: false,
    });
  });

  it('removeTanwin signale l’absence de tanwīn', () => {
    expect(removeTanwin('مُؤْمِنُونَ').hadTanwin).toBe(false);
  });

  it('repère l’article et la lettre qui le suit', () => {
    expect(hasArticle('الشَّمْسُ')).toBe(true);
    expect(hasArticle('شَمْسٌ')).toBe(false);
    expect(letterAfterArticle('الشَّمْسُ')).toBe('ش');
  });
});

describe('toIndefinite', () => {
  it('lunaire et solaire', () => {
    expect(toIndefinite({ text: 'الْكِتَابُ', transliteration: 'al-kitābu' })).toEqual({
      text: n('كِتَابٌ'),
      transliteration: 'kitābun',
    });
    expect(toIndefinite({ text: 'الشَّمْسُ', transliteration: 'aš-šamsu' })).toEqual({
      text: n('شَمْسٌ'),
      transliteration: 'šamsun',
    });
  });

  it('fatḥa : ajoute l’alif, sauf après ة', () => {
    expect(toIndefinite({ text: 'الْكِتَابَ', transliteration: 'al-kitāba' }).text).toBe(
      n('كِتَابًا'),
    );
    expect(toIndefinite({ text: 'الْجَنَّةَ', transliteration: 'al-ǧannata' }).text).toBe(
      n('جَنَّةً'),
    );
  });

  it('est l’inverse de addArticle', () => {
    ['كِتَابٌ', 'شَمْسٌ', 'جَنَّةٌ', 'أَرْضٌ', 'نُورٍ', 'لَيْلٌ'].forEach((text) => {
      const definite = addArticle({ text, transliteration: 'x' });
      expect(toIndefinite({ ...definite, transliteration: 'al-x' }).text).toBe(n(text));
    });
  });

  it('refuse un mot sans article', () => {
    expect(() => toIndefinite({ text: 'كِتَابٌ', transliteration: 'kitābun' })).toThrow();
  });
});

describe('lecture en pause', () => {
  const cases = [
    ['رَحْمَةٌ', 'raḥmatun', 'raḥmah', PAUSE_RULES.TA_MARBUTA],
    ['الصَّلَاةَ', 'aṣ-ṣalāta', 'aṣ-ṣalāh', PAUSE_RULES.TA_MARBUTA],
    ['كِتَابًا', 'kitāban', 'kitābā', PAUSE_RULES.FATHATAN],
    ['كِتَابٌ', 'kitābun', 'kitāb', PAUSE_RULES.TANWIN],
    ['نُورٍ', 'nūrin', 'nūr', PAUSE_RULES.TANWIN],
    ['الرَّحِيمِ', 'ar-raḥīmi', 'ar-raḥīm', PAUSE_RULES.SHORT_VOWEL],
    ['جَنَّتَانِ', 'ǧannatāni', 'ǧannatān', PAUSE_RULES.SHORT_VOWEL],
    ['هُوَ', 'huwa', 'huw', PAUSE_RULES.SHORT_VOWEL],
    ['مِنْ', 'min', 'min', PAUSE_RULES.UNCHANGED],
    ['أَنَا', 'anā', 'anā', PAUSE_RULES.UNCHANGED],
  ];
  it.each(cases)('%s (%s) → %s', (text, transliteration, expected, rule) => {
    expect(pauseRule(text)).toBe(rule);
    expect(pauseReading({ text, transliteration })).toBe(expected);
  });
});

describe('hamza', () => {
  const cases = [
    ['أَرْضٌ', 'أ', 'initial'],
    ['إِيمَانٌ', 'إ', 'initial'],
    ['مُؤْمِنٌ', 'ؤ', 'medial'],
    ['بِئْرٌ', 'ئ', 'medial'],
    ['سُؤَالٌ', 'ؤ', 'medial'],
    ['سَمَاءٌ', 'ء', 'final'],
    ['شَيْءٌ', 'ء', 'final'],
  ];
  it.each(cases)('%s : %s (%s)', (text, form, position) => {
    expect(findHamza(text)).toMatchObject({ form, position });
    expect(expectedHamzaForm(text)).toBe(form);
  });

  it('renvoie null sans hamza', () => {
    expect(findHamza('كِتَابٌ')).toBeNull();
    expect(expectedHamzaForm('كِتَابٌ')).toBeNull();
  });
});

describe('distracteurs', () => {
  it('article : 3 erreurs typiques, distinctes de la bonne réponse', () => {
    ['كِتَابٌ', 'شَمْسٌ', 'جَنَّةٌ', 'أَرْضٌ', 'نُورٌ'].forEach((text) => {
      const wrong = articleDistractors({ text, transliteration: 'x' });
      expect(wrong).toHaveLength(3);
      expect(wrong).not.toContain(addArticle({ text, transliteration: 'x' }).text);
      expect(new Set(wrong).size).toBe(3);
    });
  });

  it('article : propose l’assimilation inversée et le tanwīn conservé', () => {
    const wrong = articleDistractors({ text: 'كِتَابٌ', transliteration: 'kitābun' });
    expect(wrong).toContain(n('الكِّتَابُ'));
    expect(wrong).toContain(n('الْكِتَابٌ'));
  });

  it('tanwīn : 3 erreurs typiques', () => {
    const wrong = tanwinDistractors({ text: 'الشَّمْسُ', transliteration: 'aš-šamsu' });
    expect(wrong).toHaveLength(3);
    expect(wrong).toContain(n('شَمْسُ'));
    expect(wrong).toContain(n('الشَّمْسٌ'));
    expect(wrong).not.toContain(n('شَمْسٌ'));
  });

  it('lecture : 3 lectures erronées en liaison et en pause', () => {
    [
      ['رَحْمَةٌ', 'raḥmatun'],
      ['كِتَابٌ', 'kitābun'],
      ['الرَّحِيمِ', 'ar-raḥīmi'],
      ['كِتَابًا', 'kitāban'],
    ].forEach(([text, transliteration]) => {
      for (const mode of ['liaison', 'pause']) {
        const wrong = readingDistractors({ text, transliteration }, mode);
        expect(wrong).toHaveLength(3);
        const correct =
          mode === 'pause' ? pauseReading({ text, transliteration }) : transliteration;
        expect(wrong).not.toContain(correct);
      }
    });
  });
});
