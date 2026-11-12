// Contenu des bases (v6) : exemples des lettres, hamza, lettres solaires / lunaires et
// sons proches. Ces tests protègent le contenu contre les erreurs de saisie.
import { describe, expect, it } from 'vitest';
import alphabet from './alphabet.json';
import hamzaData from './hamza.json';
import harakatData from './harakat.json';
import soundPairsData from './soundPairs.json';
import sunMoonData from './sunMoon.json';
import lessons from './vowelLessons.json';
import {
  findLetterGaps,
  formatLetterGaps,
  missingLetterFields,
} from '../core/basics/letterAudit.js';
import { SUN_LETTERS } from '../core/grammar/article.js';
import { splitClusters } from '../core/grammar/arabic.js';

const { letters } = alphabet;
const isNfc = (text) => text === text.normalize('NFC');
const PENDING = { status: 'à valider', reviewedBy: null, date: null };

/** Vérifie la provenance d'une entrée nouvelle : tout reste « à valider ». */
function expectPending(entry) {
  expect(entry.source).toBeTruthy();
  expect(entry.licence.status).toBe('à valider');
  expect(entry.validation).toEqual(PENDING);
}

/** Audio en attente : chemin provisoire, source et licence vides ou « à valider ». */
function expectAudioPlaceholder(entry) {
  expect(entry.audio).toMatch(/^audio\/.+\.mp3$/);
  expect(entry.audioMeta.licence.status).toBe('à valider');
}

describe('alphabet.json : lettres complètes (v6)', () => {
  it('aucune lettre ne manque de formes, de noms, de prononciation ou d’exemple', () => {
    expect(findLetterGaps(letters)).toEqual([]);
    expect(formatLetterGaps([])).toContain('complètes');
  });

  it('l’audit signale les champs manquants', () => {
    const incomplete = {
      ...letters[1],
      example: undefined,
      forms: { ...letters[1].forms, medial: '' },
    };
    expect(missingLetterFields(incomplete)).toEqual([
      'forms.medial',
      'example.text',
      'example.transliteration',
      'example.translation',
    ]);
    expect(formatLetterGaps(findLetterGaps([incomplete]))).toContain('ba : forms.medial');
  });

  it.each(letters.map((l) => [l.id, l]))('%s : l’exemple contient la lettre, en NFC', (_id, l) => {
    const { example } = l;
    expect(isNfc(example.text)).toBe(true);
    const bases = splitClusters(example.text).map((c) => c.base);
    if (example.position === 'initial') expect(bases[0]).toBe(l.char);
    else expect(bases).toContain(l.char);
    expect(example.transliteration).toMatch(/^[^\s]+$/);
    expectPending(example);
  });
});

describe('hamza.json', () => {
  const { forms } = hamzaData;

  it('les 5 formes : ء أ إ ؤ ئ', () => {
    expect(forms.map((f) => f.char)).toEqual(['ء', 'أ', 'إ', 'ؤ', 'ئ']);
    expect(new Set(forms.map((f) => f.id)).size).toBe(5);
  });

  it.each(forms.map((f) => [f.char, f]))('%s : champs, formes et exemple', (_c, f) => {
    expect(f.name.ar).toBeTruthy();
    expect(f.name.fr).toBeTruthy();
    expect(f.pronunciation.length).toBeGreaterThan(10);
    expect(Object.keys(f.forms)).toEqual(['isolated', 'initial', 'medial', 'final']);
    expect(f.forms.isolated).toBe(f.char);
    expect(Object.values(f.forms).some((x) => x === null) ? f.note : true).toBeTruthy();
    expect(f.example.text).toContain(f.char);
    expect(isNfc(f.example.text)).toBe(true);
    expect(f.grammarRuleId).toBe('hamza');
    expectAudioPlaceholder(f);
    expectPending(f);
    expectPending(f.example);
  });

  it('la hamza ne fait pas partie des 28 lettres', () => {
    expect(letters).toHaveLength(28);
    expect(letters.map((l) => l.char)).not.toContain('ء');
  });
});

describe('sunMoon.json', () => {
  const { rule, letters: entries } = sunMoonData;

  it('une entrée par lettre, dans l’ordre de l’alphabet', () => {
    expect(entries.map((e) => e.letterId)).toEqual(letters.map((l) => l.id));
  });

  it('14 solaires et 14 lunaires, comme la règle de grammaire (v3)', () => {
    expect(entries.filter((e) => e.type === 'sun')).toHaveLength(14);
    expect(entries.filter((e) => e.type === 'moon')).toHaveLength(14);
    expect(rule.sunLetters).toBe(SUN_LETTERS);
    const charOf = (id) => letters.find((l) => l.id === id).char;
    expect(
      entries
        .filter((e) => e.type === 'sun')
        .map((e) => charOf(e.letterId))
        .join(''),
    ).toBe(SUN_LETTERS);
    expect(
      entries
        .filter((e) => e.type === 'moon')
        .map((e) => charOf(e.letterId))
        .join(''),
    ).toBe(rule.moonLetters);
  });

  it('la règle est nouvelle : à valider', () => {
    expect(rule.explanation.length).toBeGreaterThanOrEqual(3);
    expect(rule.grammarRuleIds).toEqual(['article_sun', 'article_moon']);
    expectPending(rule);
  });

  it.each(entries.map((e) => [e.letterId, e]))(
    '%s : exemple coranique à valider, avec sa référence',
    (_id, e) => {
      const { example } = e;
      expect(isNfc(example.indefinite.text)).toBe(true);
      expect(example.translation).toBeTruthy();
      expect(example.quran.verbatim).toBe(false);
      expect(example.quran.references).toHaveLength(1);
      expect(example.quran.references[0]).toMatch(/^\d{1,3}:\d{1,3}$/);
      expectPending(example);
    },
  );
});

describe('soundPairs.json', () => {
  const { pairs } = soundPairsData;
  const known = new Set([...letters.map((l) => l.id), 'hamza']);
  const charOf = (id) => (id === 'hamza' ? 'أ' : letters.find((l) => l.id === id).char);

  it('les 8 paires demandées', () => {
    expect(pairs.map((p) => p.id)).toEqual([
      'sad-sin',
      'dad-dal',
      'tta-ta',
      'zza-dhal',
      'hha-ha',
      'ayn-hamza',
      'qaf-kaf',
      'tha-sin',
    ]);
  });

  it.each(pairs.map((p) => [p.id, p]))(
    '%s : lettres connues, paire minimale cohérente',
    (_id, p) => {
      expect(p.letters).toHaveLength(2);
      p.letters.forEach((id) => expect(known.has(id)).toBe(true));
      expect(p.tip.length).toBeGreaterThan(30);
      expect(p.minimalPair.map((w) => w.letterId)).toEqual(p.letters);
      const [a, b] = p.minimalPair.map((w) => splitClusters(w.text));
      expect(a).toHaveLength(b.length);
      // Les deux mots ne diffèrent que par la lettre de la paire.
      const diff = a.map((c, i) => (c.base === b[i].base ? null : i)).filter((i) => i !== null);
      expect(diff).toHaveLength(1);
      expect(a[diff[0]].base).toBe(charOf(p.letters[0]));
      expect(b[diff[0]].base).toBe(charOf(p.letters[1]));
      p.minimalPair.forEach((w) => expect(isNfc(w.text)).toBe(true));
      expectAudioPlaceholder(p);
      expectPending(p);
    },
  );
});

describe('vowelLessons.json', () => {
  const harakaIds = new Set(harakatData.harakat.map((x) => x.id));
  const letterIds = new Set(letters.map((l) => l.id));
  const allExamples = [
    ...lessons.longVowels.flatMap((v) => v.examples),
    ...lessons.shortLong.wordPairs.flatMap((p) => [p.short, p.long]),
    ...lessons.supportSigns.flatMap((s) => s.examples),
  ];

  it('les trois voyelles longues : alif, wāw, yā’', () => {
    expect(lessons.longVowels.map((v) => v.letterId)).toEqual(['alif', 'waw', 'ya']);
    for (const v of lessons.longVowels) {
      expect(harakaIds.has(v.longId) && harakaIds.has(v.shortId)).toBe(true);
      expect(v.asLetter.length).toBeGreaterThan(30);
      expect(v.asSign.length).toBeGreaterThan(30);
      expect(v.examples.some((e) => e.role === 'longue')).toBe(true);
      expect(v.examples.some((e) => e.role === 'signe')).toBe(true);
      expectPending(v);
    }
  });

  it('wāw et yā’ : un exemple consonne et un exemple voyelle longue', () => {
    for (const v of lessons.longVowels.filter((x) => x.id !== 'alif')) {
      expect(v.examples.map((e) => e.role)).toEqual(
        expect.arrayContaining(['consonne', 'diphtongue', 'longue']),
      );
    }
  });

  it('chaque paire brève / longue ne diffère que par la lettre de prolongation', () => {
    expect(letterIds.has(lessons.shortLong.letterId)).toBe(true);
    for (const { short, long } of lessons.shortLong.wordPairs) {
      const s = splitClusters(short.text).map((c) => c.base);
      const l = splitClusters(long.text).map((c) => c.base);
      expect(l.length).toBe(s.length + 1);
      expect(l.filter((b, i) => b !== s[i])[0]).toMatch(/[اوي]/);
    }
  });

  it('signes d’appui : sukūn en fin de mot, shadda liée aux solaires, trois tanwīn', () => {
    const [sukun, shadda, tanwin] = lessons.supportSigns;
    expect(sukun.examples.every((e) => e.text.endsWith('ْ'))).toBe(true);
    expect(shadda.sunMoonLink).toBe(true);
    expect(shadda.examples.some((e) => e.text.startsWith('ال') && e.text.includes('ّ'))).toBe(true);
    expect(tanwin.harakaIds).toEqual(['fathatan', 'dammatan', 'kasratan']);
    expect(tanwin.examples.map((e) => e.text.match(/[ًٌٍ]/)?.[0])).toEqual(['ٌ', 'ً', 'ٍ']);
    lessons.supportSigns.forEach((s) => {
      expect(harakaIds.has(s.harakaId)).toBe(true);
      expectPending(s);
    });
  });

  it('tous les exemples sont en NFC, avec translittération et sens', () => {
    for (const e of allExamples) {
      expect(isNfc(e.text), e.text).toBe(true);
      expect(e.transliteration).toBeTruthy();
      expect(e.translation).toBeTruthy();
    }
  });

  it('un exemple tiré du Coran porte sa référence et n’est pas une citation', () => {
    for (const e of allExamples.filter((x) => x.quran)) {
      expect(e.quran.verbatim).toBe(false);
      expect(e.quran.references.length).toBeGreaterThan(0);
    }
  });
});
