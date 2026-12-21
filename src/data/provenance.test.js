// Vérifie la provenance du contenu de la v1 et de la v2 (alphabet, harakāt, mots,
// al-Fātiḥa) : source, licence et statut de validation sur chaque entrée, et
// références coraniques des mots d'origine coranique.
// Les tests propres à chaque fichier restent dans leurs fichiers d'origine.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import alphabetData from './alphabet.json';
import harakatData from './harakat.json';
import wordsData from './words.json';
import fatihaData from './fatiha.json';
import nounsData from './grammar/nouns.json';
import { auditContent } from '../core/contentAudit.js';

const PROJECT_SOURCE = 'Rédaction du projet';
const PROJECT_LICENCE = 'Licence du projet (à définir)';

// Mots de words.json marqués comme d'origine coranique : ceux d'al-Fātiḥa et ceux du
// lexique de grammaire (nouns.json), puis (v11) les 57 mots ajoutés. Références indicatives,
// à vérifier (words.test.js vérifie celles dont le verset est présent dans le projet).
const QURANIC_WORDS = {
  rabbi: ['1:2'],
  rahim: ['1:1'],
  din: ['1:4'],
  nabudu: ['1:5'],
  sirat: ['1:6'],
  kitab: ['2:2'],
  nur: ['24:35'],
  shams: ['91:1'],
  rasul: ['2:151'],
  masjid: ['9:108'],
  ilm: ['2:120'],
  // v11 : mots d’al-Fātiḥa, des sourates courtes et mots fréquents (décision 81).
  maaa: ['2:43'],
  lahu: ['112:4'],
  qad: ['87:14'],
  hum: ['107:5'],
  ma: ['113:2'],
  fi: ['114:5'],
  thumma: ['102:4'],
  sharr: ['113:2'],
  haqq: ['103:3'],
  waqaba: ['113:3'],
  kasaba: ['111:2'],
  hasada: ['113:5'],
  falaq: ['113:1'],
  lahab: ['111:1'],
  uqad: ['113:4'],
  samad: ['112:2'],
  bismi: ['1:1'],
  nahnu: ['15:9'],
  yalid: ['112:3'],
  yakun: ['112:4'],
  hamd: ['1:2'],
  abd: ['96:10'],
  asr: ['103:1'],
  khusr: ['103:2'],
  sabr: ['103:3'],
  habl: ['111:5'],
  nafs: ['2:48'],
  qalb: ['26:89'],
  dhikr: ['15:9'],
  qala: ['2:30'],
  kana: ['110:3'],
  khafa: ['55:46'],
  mal: ['111:2'],
  nar: ['2:24'],
  maalik: ['1:4'],
  ghasiq: ['113:3'],
  hasid: ['113:5'],
  maqam: ['55:46'],
  hakim: ['2:32'],
  qadir: ['2:20'],
  sabil: ['2:154'],
  ghafur: ['2:173'],
  adhab: ['2:7'],
  yaqulu: ['2:8'],
  sudur: ['114:5'],
  yulad: ['112:3'],
  kufuwan: ['112:4'],
  khannas: ['114:4'],
  qalu: ['2:11'],
  kafaru: ['2:6'],
  amilu: ['103:3'],
  maghdub: ['1:7'],
  waswas: ['114:4'],
  yuwaswisu: ['114:5'],
  salihat: ['103:3'],
  nastain: ['1:5'],
  mustaqim: ['1:6'],
};

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const REFERENCE = /^\d{1,3}:\d{1,3}$/;

/** Champs communs de provenance, sur le modèle de la v3. */
function expectProvenance(entry) {
  expect(entry.source).toBeTruthy();
  expect(entry.licence.name).toBeTruthy();
  expect(['à valider', 'validée']).toContain(entry.licence.status);
  expect(['à valider', 'validé']).toContain(entry.validation.status);
  if (entry.validation.status === 'validé') {
    expect(entry.validation.reviewedBy).toBeTruthy();
    expect(entry.validation.date).toBeTruthy();
  } else {
    expect(entry.validation).toEqual({ status: 'à valider', reviewedBy: null, date: null });
  }
}

const projectFiles = [
  ['alphabet.json', alphabetData.letters],
  ['harakat.json', harakatData.harakat],
  ['words.json', wordsData.words],
];

describe.each(projectFiles)('%s : provenance', (_file, entries) => {
  it.each(entries.map((e) => [e.id, e]))('%s', (_id, entry) => {
    expectProvenance(entry);
    expect(entry.source).toBe(PROJECT_SOURCE);
    expect(entry.licence.name).toBe(PROJECT_LICENCE);
  });
});

describe('alphabet.json et harakat.json : aucun texte coranique', () => {
  it.each([...alphabetData.letters, ...harakatData.harakat].map((e) => [e.id, e]))(
    '%s',
    (_id, entry) => {
      expect(entry.quran).toBeUndefined();
    },
  );
});

describe('words.json : mots d’origine coranique', () => {
  const { words } = wordsData;

  it('les mots attendus, et eux seuls, portent une référence coranique', () => {
    const marked = words.filter((w) => w.quran).map((w) => w.id);
    expect(new Set(marked)).toEqual(new Set(Object.keys(QURANIC_WORDS)));
  });

  it.each(words.filter((w) => w.quran).map((w) => [w.id, w]))('%s : référence', (id, w) => {
    expect(w.quran.references).toEqual(QURANIC_WORDS[id]);
    w.quran.references.forEach((ref) => expect(ref).toMatch(REFERENCE));
    // Forme de dictionnaire citée hors contexte, et non citation exacte.
    expect(w.quran.verbatim).toBe(false);
  });

  it('les mots communs avec le lexique de grammaire ont la même référence', () => {
    const nouns = new Map(nounsData.nouns.map((n) => [n.id, n]));
    const shared = words.filter((w) => nouns.has(w.id));
    expect(shared.length).toBeGreaterThan(0);
    shared.forEach((w) => {
      expect(w.text, w.id).toBe(nouns.get(w.id).indefinite.text);
      expect(w.quran, w.id).toEqual(nouns.get(w.id).quran);
    });
  });
});

describe('fatiha.json : provenance par verset', () => {
  it.each(fatihaData.verses.map((v) => [v.ayah, v]))('verset %i', (_ayah, v) => {
    expectProvenance(v);
    expect(v.source).toContain('Tanzil');
    expect(v.licence.name).toBe(fatihaData.source.license);
    expect(v.quran.references).toEqual([`${v.surah}:${v.ayah}`]);
    expect(v.quran.verbatim).toBe(true);
    expect(v.quran.sha256).toBe(sha256(v.text));
  });
});

describe('audit du contenu de la v1 et de la v2', () => {
  const report = auditContent([
    { file: 'alphabet.json', entries: alphabetData.letters.map((e) => ({ id: e.id, entry: e })) },
    { file: 'harakat.json', entries: harakatData.harakat.map((e) => ({ id: e.id, entry: e })) },
    { file: 'words.json', entries: wordsData.words.map((e) => ({ id: e.id, entry: e })) },
    {
      file: 'fatiha.json',
      quranic: true,
      entries: fatihaData.verses.map((v) => ({ id: v.id, entry: v })),
    },
  ]);
  const byFile = Object.fromEntries(report.files.map((f) => [f.file, f]));

  it('aucun élément sans licence', () => {
    expect(report.totals.withoutLicence).toBe(0);
  });

  it('les textes coraniques à valider sont les versets et les mots d’origine coranique', () => {
    expect(byFile['alphabet.json'].quranPending).toEqual([]);
    expect(byFile['harakat.json'].quranPending).toEqual([]);
    expect(new Set(byFile['words.json'].quranPending)).toEqual(
      new Set(
        Object.keys(QURANIC_WORDS).filter(
          (id) => wordsData.words.find((w) => w.id === id).validation.status !== 'validé',
        ),
      ),
    );
  });
});
