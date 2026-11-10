// Lecture d'un fichier Tanzil et découpage d'un verset en mots (v5).
import { describe, expect, it } from 'vitest';
import { parseTanzilText, splitQuranWords } from './quranText.js';

const SAMPLE = [
  '1|1|بِسْمِ ٱللَّهِ',
  '2|2|ذَٰلِكَ ٱلْكِتَـٰبُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى',
  '',
  '# PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK',
  '#  Tanzil Quran Text (Uthmani, Version 1.1)  ',
  '#',
].join('\n');

describe('parseTanzilText', () => {
  it('lit les versets « sourate|verset|texte » sans les modifier', () => {
    const { verses } = parseTanzilText(SAMPLE);
    expect([...verses.keys()]).toEqual(['1:1', '2:2']);
    expect(verses.get('1:1')).toBe('بِسْمِ ٱللَّهِ');
  });

  it('garde la notice de droits et en tire le titre', () => {
    const { notice, title } = parseTanzilText(SAMPLE);
    expect(notice).toEqual([
      ' PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK',
      '  Tanzil Quran Text (Uthmani, Version 1.1)',
      '',
    ]);
    expect(title).toBe('Tanzil Quran Text (Uthmani, Version 1.1)');
  });

  it('ne normalise pas le texte (ordre des signes conservé)', () => {
    // lām, shadda puis fatḥa : la normalisation NFC placerait la fatḥa avant la shadda.
    const notNfc = '\u0644\u0651\u064E';
    expect(notNfc.normalize('NFC')).not.toBe(notNfc);
    expect(parseTanzilText(`1|2|${notNfc}`).verses.get('1:2')).toBe(notNfc);
  });
});

describe('splitQuranWords', () => {
  it('découpe aux espaces', () => {
    expect(splitQuranWords('مِن شَرِّ مَا خَلَقَ')).toEqual(['مِن', 'شَرِّ', 'مَا', 'خَلَقَ']);
  });

  it('rattache les signes de pause au mot précédent', () => {
    const verse = parseTanzilText(SAMPLE).verses.get('2:2');
    const words = splitQuranWords(verse);
    expect(words).toEqual(['ذَٰلِكَ', 'ٱلْكِتَـٰبُ', 'لَا', 'رَيْبَ ۛ', 'فِيهِ ۛ', 'هُدًى']);
    expect(words.join(' ')).toBe(verse);
  });

  it('rattache un signe d’ouverture (۞) au premier mot', () => {
    expect(splitQuranWords('۞ وَٱعْلَمُوٓا۟ أَنَّمَا')).toEqual(['۞ وَٱعْلَمُوٓا۟', 'أَنَّمَا']);
  });
});
