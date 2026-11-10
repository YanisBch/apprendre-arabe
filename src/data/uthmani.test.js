// Texte coranique en graphie ʿUthmānī (v5) : vérifie qu'il n'a subi AUCUNE modification par
// rapport à la source (Tanzil, texte « Uthmani » v1.1). Les empreintes ci-dessous ont été
// calculées directement sur les lignes du fichier téléchargé depuis tanzil.net le 2026-11-10,
// et non à partir du JSON : si un test échoue, le texte a été altéré (y compris par une
// normalisation Unicode, qui changerait la plupart des versets de ce texte).
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import fatiha from './fatiha.json';
import rulesData from './grammar/rules.json';
import { splitQuranWords } from '../core/quranText.js';

const SOURCE_SHA256 = {
  '1:1': '1ad501ee473ec3953c6d669513e2ae2550ad333577aef0f156926b52f6972b61',
  '1:2': '463f13295bc7d90e0ea221942d7b39359a137da8686420b58f63d0774eebda09',
  '1:3': '29fdcd850fbbaf0e4b6bb93077b4fb2c6cdbcc2d8d1826a3b8f24131bc7621c5',
  '1:4': 'f19e0a517a68a043e08be6066abc107fff347f785c2ec1efe8b7364663923ee2',
  '1:5': 'c44ba775d0ba7689a0d97e83a27cd9b5d917cb569f98013518018b591b42c015',
  '1:6': 'e257cf2a178fab0948da4af9d74b8b6152ba03a5d8c0e7179f46203cd3864c39',
  '91:2': 'd8a4c9c825fe8056d828a97eea2616cb6b69248a56798754d778c9471f28e5d3',
  '112:4': '501757e7e551d18bc11deafa6e6fc4e5290fc31931b59ac5d12d89716efe273d',
  '2:43': 'fdc95670a2f3284162b189efc668692b824042929d2efaaa6e9fa9501fa4755e',
  '55:46': 'dbba0c88766d3e93db50b6c6b9abc733bc17a92bb875a82833b6b5d85d662476',
  '3:2': '6c0a08730d3e5d7601a33bad48ed76b679d13dd404bfe82eaac418c69be5876b',
  '15:9': 'cfa6371977fee9d42be59d95a0231196e0068b3161ba28a341bf011b4b7667ca',
};
const SOURCE_FILE_SHA256 = '7f30c647331a61100ebf24a80507dc0fcdd9f2df97f1312b5b2dfcb982a7f326';

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const verses = fatiha.verses.map((v) => [`${v.surah}:${v.ayah}`, v]);
const examples = rulesData.rules.flatMap((r) =>
  r.examples.filter((e) => e.kind === 'verse').map((e) => [r.id, e.quran.references[0], e]),
);

describe('al-Fātiḥa en graphie ʿUthmānī', () => {
  it('cite sa source, sa version, sa date d’import et la notice de droits', () => {
    const s = fatiha.sourceUthmani;
    expect(s).toMatchObject({
      name: 'Tanzil Project',
      url: 'https://tanzil.net',
      text: 'Uthmani',
      textVersion: '1.1',
      license: 'Creative Commons Attribution 3.0',
      retrievedAt: '2026-11-10',
      fileSha256: SOURCE_FILE_SHA256,
    });
    const notice = s.notice.join('\n');
    expect(notice).toContain('Tanzil Quran Text (Uthmani, Version 1.1)');
    expect(notice).toContain('CHANGING IT IS NOT ALLOWED');
  });

  it.each(verses)('%s : texte identique à la source', (reference, v) => {
    expect(sha256(v.textUthmani)).toBe(SOURCE_SHA256[reference]);
    expect(v.quran.sha256Uthmani).toBe(SOURCE_SHA256[reference]);
  });

  it.each(verses)('%s : le texte simplifié n’a pas changé', (_reference, v) => {
    expect(sha256(v.text)).toBe(v.quran.sha256);
  });

  it.each(verses)('%s : autant de mots que dans la lecture mot par mot', (_reference, v) => {
    expect(splitQuranWords(v.textUthmani)).toHaveLength(v.words.length);
  });
});

describe('exemples de grammaire en graphie ʿUthmānī', () => {
  it.each(examples)('%s (%s) : texte identique à la source', (_id, reference, e) => {
    expect(sha256(e.textUthmani)).toBe(SOURCE_SHA256[reference]);
    expect(e.quran.sha256Uthmani).toBe(SOURCE_SHA256[reference]);
    expect(e.sourceUthmani).toBe(
      `Tanzil Project, texte « Uthmani » 1.1 (tanzil.net), Coran ${reference}`,
    );
  });

  it.each(examples)('%s (%s) : les mots mis en évidence existent', (_id, _reference, e) => {
    const count = splitQuranWords(e.textUthmani).length;
    expect(count).toBe(e.text.split(' ').length);
    for (const index of e.focus) expect(index).toBeLessThan(count);
  });

  it('tous les versets cités ont leur empreinte de référence', () => {
    const cited = new Set([...verses.map(([r]) => r), ...examples.map(([, r]) => r)]);
    expect([...cited].sort()).toEqual(Object.keys(SOURCE_SHA256).sort());
  });
});
