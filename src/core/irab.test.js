// I'rāb (v5) : forme des analyses, affichage, signalement, et données réelles d'al-Fātiḥa.
import { describe, expect, it } from 'vitest';
import { DESINENCES, IRAB_STATUS, describeIrab, isValidIrab, pendingIrab } from './irab.js';
import fatiha from '../data/fatiha.json';

const base = { fonction: 'Sujet (mubtadaʾ).', desinence: 'damma', statut: 'a_valider' };

describe('isValidIrab', () => {
  it('accepte une analyse complète, avec ou sans note', () => {
    expect(isValidIrab(base)).toBe(true);
    expect(isValidIrab({ ...base, note: 'Non prononcée en pause.', statut: 'valide' })).toBe(true);
  });

  it.each([
    ['désinence inconnue', { ...base, desinence: 'damma_longue' }],
    ['désinence en clair', { ...base, desinence: 'ḍamma' }],
    ['fonction vide', { ...base, fonction: '  ' }],
    ['statut inconnu', { ...base, statut: 'à valider' }],
    ['statut absent', { fonction: base.fonction, desinence: 'damma' }],
    ['note vide', { ...base, note: '' }],
    ['champ en trop', { ...base, cas: 'marfūʿ' }],
    ['tableau', []],
    ['null', null],
  ])('refuse : %s', (_name, irab) => {
    expect(isValidIrab(irab)).toBe(false);
  });

  it('propose exactement les 8 désinences prévues', () => {
    expect(Object.keys(DESINENCES)).toEqual([
      'damma',
      'fatha',
      'kasra',
      'sukun',
      'tanwin_damm',
      'tanwin_fath',
      'tanwin_kasr',
      'mabni',
    ]);
  });
});

describe('describeIrab', () => {
  it('mot sans analyse : rien à afficher', () => {
    expect(describeIrab({ text: 'رَبِّ' })).toBeNull();
  });

  it('libellé de la désinence et mention « à valider »', () => {
    expect(describeIrab({ irab: base })).toEqual({
      fonction: 'Sujet (mubtadaʾ).',
      desinence: 'ḍamma',
      pending: true,
      note: null,
    });
    expect(describeIrab({ irab: { ...base, statut: 'valide', note: 'n' } })).toMatchObject({
      pending: false,
      note: 'n',
    });
  });
});

describe('pendingIrab', () => {
  it('liste les analyses non validées, sous la forme verset#mot', () => {
    const verses = [
      { id: '1-1', words: [{}, { irab: base }] },
      { id: '1-2', words: [{ irab: { ...base, statut: 'valide' } }, { irab: base }] },
    ];
    expect(pendingIrab(verses)).toEqual(['1-1#2', '1-2#2']);
  });
});

describe('al-Fātiḥa : analyses de démonstration', () => {
  const analysed = fatiha.verses.flatMap((v) =>
    v.words.filter((w) => w.irab).map((w) => [v.id, w.text, w.irab]),
  );

  it('3 analyses au plus, toutes « à valider »', () => {
    expect(analysed.length).toBeGreaterThan(0);
    expect(analysed.length).toBeLessThanOrEqual(3);
    for (const [, , irab] of analysed) expect(irab.statut).toBe(IRAB_STATUS.PENDING);
  });

  it.each(analysed)('%s %s : analyse bien formée', (_id, _text, irab) => {
    expect(isValidIrab(irab)).toBe(true);
  });
});
