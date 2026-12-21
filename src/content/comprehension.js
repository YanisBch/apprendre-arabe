// Accès au contenu du module « Comprendre » (v12, src/data/comprehension/) :
//   - lexicon.json  : les mots les plus fréquents du Coran, avec leur sens et leur fréquence ;
//   - affixes.json  : les petits morceaux collés aux mots (et, pour, ton, nous…) ;
//   - surahs.json   : 8 sourates, avec le sens de chaque mot et de chaque verset.
// Le texte des versets vient de Tanzil et ne doit jamais être modifié ni normalisé.

import affixesData from '../data/comprehension/affixes.json';
import lexiconData from '../data/comprehension/lexicon.json';
import surahsData from '../data/comprehension/surahs.json';
import { affixKey, verseKey, wordKey } from '../core/comprehension.js';
import { splitQuranWords } from '../core/quranText.js';

/** Mots du lexique, du plus fréquent au moins fréquent. */
export const lexicon = lexiconData.entries;
/** Nombre total de mots du Coran (pour le pourcentage de mots connus). */
export const quranWordCount = lexiconData.totalWords;
/** Sourates, chaque verset complété par ses mots arabes, découpés dans le texte de Tanzil. */
export const surahs = surahsData.surahs.map((surah) => ({
  ...surah,
  verses: surah.verses.map((verse) => {
    const texts = splitQuranWords(verse.textUthmani);
    return { ...verse, words: verse.words.map((word, i) => ({ ...word, text: texts[i] })) };
  }),
}));
export const textSource = surahsData.source;

const allVerses = surahs.flatMap((s) => s.verses);

/** Morceaux collés, chacun avec le mot du Coran qui lui sert d'exemple. */
export const affixes = affixesData.items.map((item) => {
  const verse = allVerses.find((v) => v.id === item.example.verseId);
  const word = verse.words[item.example.word];
  return {
    ...item,
    example: {
      ...item.example,
      text: word.text,
      transliteration: word.transliteration,
      reference: verse.quran.references[0],
    },
  };
});

export const wordKeys = lexicon.map((e) => wordKey(e.id));
export const affixKeys = affixes.map((a) => affixKey(a.id));

/** @param {string | number} number */
export function getSurah(number) {
  return surahs.find((s) => s.number === Number(number));
}

/** @param {{ verses: Array<{ id: string }> }} surah */
export function surahVerseKeys(surah) {
  return surah.verses.map((v) => verseKey(v.id));
}
