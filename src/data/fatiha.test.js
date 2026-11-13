// Vérifie le fichier fatiha.json, et surtout que le texte coranique n'a subi
// AUCUNE modification par rapport à la source (Tanzil, texte « Simple » v1.1).
// Les empreintes ci-dessous ont été calculées sur le fichier téléchargé depuis
// tanzil.net le 2026-11-08 : si un test échoue, le texte a été altéré.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import data from './fatiha.json';
import wordsData from './words.json';

const SOURCE_SHA256 = {
  1: '2e09e3328384d3102bb02102606527c612df771f3b86ffd244f6abe1c83de6a4',
  2: 'f0d8c0de8bacf529b3e51853fc3a90c2375068a557798c5032a2d1593431f95e',
  3: 'f060c47b93f0cd6b00d34781347a497802f70296e6fe5bf19371cd0bc2395fd1',
  4: '6f6ba24f8e1f558295c59d1fc532edaf8bfecb9820ea73a3c58a13869b2e73d4',
  5: 'c44ba775d0ba7689a0d97e83a27cd9b5d917cb569f98013518018b591b42c015',
  6: '968163245a327a0a15fa63bfe7c825f23562f0b1c409b03b2b9750f362b27fd0',
};

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const { verses } = data;

describe('fatiha.json', () => {
  it('cite sa source et sa licence', () => {
    expect(data.source.name).toBe('Tanzil Project');
    expect(data.source.url).toBe('https://tanzil.net');
    expect(data.source.license).toBe('Creative Commons Attribution 3.0');
    expect(data.source.notice.join('\n')).toContain('CHANGING IT IS NOT ALLOWED');
  });

  it('contient les versets 1 à 6 de la sourate 1', () => {
    expect(verses.map((v) => [v.surah, v.ayah])).toEqual([1, 2, 3, 4, 5, 6].map((a) => [1, a]));
  });

  it.each(verses.map((v) => [v.ayah, v]))('verset %i : texte identique à la source', (ayah, v) => {
    expect(sha256(v.text)).toBe(SOURCE_SHA256[ayah]);
  });

  it.each(verses.map((v) => [v.ayah, v]))(
    'verset %i : les mots reconstituent le verset',
    (_a, v) => {
      expect(v.words.map((w) => w.text).join(' ')).toBe(v.text);
    },
  );

  it.each(verses.map((v) => [v.ayah, v]))('verset %i : champs pédagogiques renseignés', (_a, v) => {
    expect(v.transliteration).toBe(v.words.map((w) => w.transliteration).join(' '));
    v.words.forEach((w) => expect(w.note).toBeTruthy());
    expect(v.meaning).toBeTruthy();
    expect(v.audio).toBe(`audio/fatiha/001-${String(v.ayah).padStart(3, '0')}.mp3`);
  });

  it('marque chaque verset comme « à valider » tant qu’il n’a pas été relu', () => {
    verses.forEach((v) => {
      expect(['à valider', 'validé']).toContain(v.validation.status);
      if (v.validation.status === 'validé') {
        expect(v.validation.reviewedBy).toBeTruthy();
        expect(v.validation.date).toBeTruthy();
      }
    });
  });
});

// v9 : un mot du verset peut être relié à un mot du vocabulaire (`wordId`) pour partager son
// état de maîtrise (décision 76). Le lien doit désigner un mot qui existe et qui s'écrit avec
// les mêmes lettres (sans les signes ni l'article al-).
describe('liens vers le vocabulaire (wordId)', () => {
  const skeleton = (text) =>
    text
      .normalize('NFC')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/^ال/, '');
  const vocabulary = new Map(wordsData.words.map((w) => [w.id, w]));
  const linked = verses.flatMap((v) => v.words.filter((w) => w.wordId));

  it('5 mots reliés, chacun à un mot existant, écrit avec les mêmes lettres', () => {
    expect(linked.map((w) => w.wordId)).toEqual(['rahim', 'rabbi', 'rahim', 'nabudu', 'sirat']);
    for (const w of linked) {
      const word = vocabulary.get(w.wordId);
      expect(word, w.wordId).toBeTruthy();
      expect(skeleton(w.text), w.wordId).toBe(skeleton(word.text));
    }
  });
});
