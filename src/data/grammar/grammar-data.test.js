// Vérifie les données de grammaire (v3) : structure, cohérence avec le moteur de
// règles, provenance (source, licence, validation) et intégrité des versets.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import nounsData from './nouns.json';
import pronounsData from './pronouns.json';
import rulesData from './rules.json';
import { addArticle } from '../../core/grammar/article.js';
import { pauseReading } from '../../core/grammar/pause.js';
import { expectedHamzaForm, findHamza } from '../../core/grammar/hamza.js';
import { removeTanwin } from '../../core/grammar/article.js';

const { nouns } = nounsData;
const { pronouns } = pronounsData;
const { rules } = rulesData;
const isNfc = (s) => s === s.normalize('NFC');
const byId = new Map(nouns.map((n) => [n.id, n]));

// Empreintes SHA-256 des versets, calculées sur le fichier Tanzil (texte « Simple » 1.1)
// téléchargé le 2026-11-08. Un échec signifie que le texte coranique a été modifié.
const TANZIL_SHA256 = {
  '91:2': '4d07b790d52e3b2ca4b37124a78d38983987c63cde151dbdb60075d898b6b13b',
  '1:1': '2e09e3328384d3102bb02102606527c612df771f3b86ffd244f6abe1c83de6a4',
  '112:4': '6403575f05108ccb91d87bb395c5c3bc82a8e76a99cc4568b64621bc9ff584b0',
  '1:2': 'f0d8c0de8bacf529b3e51853fc3a90c2375068a557798c5032a2d1593431f95e',
  '2:43': '2a23d6d0c8ff14a2032622c08d6caabd6b3bf15fbf1422d551682fb7fe395588',
  '55:46': '1831a24a8e291d789c807d55f33e6bd8c668fe58d5ce384f0cf18077082e66c9',
  '3:2': '25549a7367e336f36de5816159738d50c5b1d3478b08d4a229a099a0aa2d1664',
  '15:9': '30dee477e7eee958c5eacb2a58a2a65d3e2b60ecd7ce2afcc47e2566cae4c963',
};

/** Vérifie les champs de provenance communs à toutes les entrées de la v3. */
function expectProvenance(entry) {
  expect(entry.source).toBeTruthy();
  expect(entry.licence.name).toBeTruthy();
  expect(['à valider', 'validée']).toContain(entry.licence.status);
  expect(['à valider', 'validé']).toContain(entry.validation.status);
  if (entry.quran) expect(entry.quran.references.length).toBeGreaterThan(0);
}

describe('nouns.json', () => {
  it('identifiants uniques', () => {
    expect(new Set(nouns.map((n) => n.id)).size).toBe(nouns.length);
  });

  it('couvre les deux types de lettres, les deux genres et les trois nombres', () => {
    expect(new Set(nouns.map((n) => n.articleType))).toEqual(new Set(['sun', 'moon']));
    expect(new Set(nouns.map((n) => n.gender))).toEqual(new Set(['m', 'f']));
    expect(new Set(nouns.map((n) => n.number))).toEqual(new Set(['singular', 'dual', 'plural']));
    expect(new Set(nouns.filter((n) => n.hamza).map((n) => n.hamza.form))).toEqual(
      new Set(['ء', 'أ', 'إ', 'ؤ', 'ئ']),
    );
  });

  it.each(nouns.map((n) => [n.id, n]))('%s : champs et provenance', (_id, n) => {
    expect(n.translation).toBeTruthy();
    expect(n.note).toBeTruthy();
    expect(n.audio).toBe(`audio/noms/${n.id}.mp3`);
    [n.indefinite.text, n.definite.text].forEach((t) => expect(isNfc(t)).toBe(true));
    expectProvenance(n);
    expect(n.quran.verbatim).toBe(false);
  });

  it.each(nouns.map((n) => [n.id, n]))('%s : formes conformes aux règles', (_id, n) => {
    const definite = addArticle(n.indefinite);
    expect(n.definite).toEqual({ text: definite.text, transliteration: definite.transliteration });
    expect(n.articleType).toBe(definite.sun ? 'sun' : 'moon');
    expect(n.pause.indefinite).toBe(pauseReading(n.indefinite));
    expect(n.pause.definite).toBe(pauseReading(n.definite));
    expect(removeTanwin(n.indefinite.text).hadTanwin).toBe(n.takesTanwin);
  });

  it.each(nouns.filter((n) => n.hamza).map((n) => [n.id, n]))(
    '%s : hamza conforme à la règle de base',
    (_id, n) => {
      expect(findHamza(n.indefinite.text)).toMatchObject(n.hamza);
      expect(expectedHamzaForm(n.indefinite.text)).toBe(n.hamza.form);
    },
  );

  it('les noms en ة sont féminins', () => {
    nouns.filter((n) => n.indefinite.text.includes('ة')).forEach((n) => expect(n.gender).toBe('f'));
  });

  it('duels, pluriels et singuliers sont cohérents', () => {
    nouns.forEach((n) => {
      if (n.number === 'singular') expect(n.pluralType).toBeNull();
      if (n.number === 'dual') {
        expect(n.indefinite.transliteration).toMatch(/āni$/);
        expect(n.takesTanwin).toBe(false);
      }
      if (n.pluralType === 'sound_masculine') expect(n.indefinite.transliteration).toMatch(/ūna$/);
      if (n.pluralType === 'sound_feminine') expect(n.indefinite.transliteration).toMatch(/ātun$/);
      if (n.number === 'plural') expect(n.pluralType).toBeTruthy();
      if (n.singularId) {
        expect(byId.get(n.singularId)?.number).toBe('singular');
        expect(byId.get(n.singularId).gender).toBe(n.gender);
      }
    });
  });
});

describe('pronouns.json', () => {
  it('contient les 8 pronoms prévus', () => {
    expect(pronouns.map((p) => p.id)).toEqual([
      'ana',
      'nahnu',
      'anta',
      'antum',
      'huwa',
      'hiya',
      'hum',
      'hunna',
    ]);
  });

  it.each(pronouns.map((p) => [p.id, p]))('%s : champs et provenance', (_id, p) => {
    expect(isNfc(p.text)).toBe(true);
    expect([1, 2, 3]).toContain(p.person);
    expect(['singular', 'plural']).toContain(p.number);
    expect(p.translation && p.note && p.liaison && p.pause).toBeTruthy();
    expect(p.audio).toBe(`audio/pronoms/${p.id}.mp3`);
    expectProvenance(p);
  });

  it('pause conforme à la règle, sauf l’exception signalée de أَنَا', () => {
    pronouns
      .filter((p) => p.id !== 'ana')
      .forEach((p) =>
        expect(pauseReading({ text: p.text, transliteration: p.liaison })).toBe(p.pause),
      );
    const ana = pronouns.find((p) => p.id === 'ana');
    expect([ana.liaison, ana.pause]).toEqual(['ana', 'anā']);
  });
});

describe('rules.json', () => {
  it('contient les 9 règles prévues, dans l’ordre', () => {
    expect(rules.map((r) => r.id)).toEqual([
      'article_moon',
      'article_sun',
      'tanwin',
      'pause',
      'hamza',
      'ta_marbuta',
      'gender',
      'number',
      'pronouns',
    ]);
  });

  it.each(rules.map((r) => [r.id, r]))('%s : explication et deux exemples', (_id, r) => {
    expect(r.title && r.summary).toBeTruthy();
    expectProvenance(r);
    expect(r.explanation.length).toBeGreaterThanOrEqual(2);
    expect(r.modes.length).toBeGreaterThan(0);
    r.modes.forEach((m) => expect(['application', 'identification', 'pause']).toContain(m));
    expect(r.examples).toHaveLength(2);
    r.examples.forEach((e, i) => {
      expect(e.transliteration && e.translation && e.note).toBeTruthy();
      expect(e.audio).toBe(`audio/grammaire/${r.id.replace('_', '-')}-${i + 1}.mp3`);
      expectProvenance(e);
    });
  });

  const verses = rules.flatMap((r) => r.examples.filter((e) => e.kind === 'verse'));
  it.each(verses.map((e) => [e.quran.references[0], e]))(
    'verset %s : texte identique à Tanzil, marqué « à valider »',
    (ref, e) => {
      const hash = createHash('sha256').update(e.text, 'utf8').digest('hex');
      expect(hash).toBe(TANZIL_SHA256[ref]);
      expect(e.quran.sha256).toBe(hash);
      expect(e.quran.verbatim).toBe(true);
      expect(e.licence.name).toBe('Creative Commons Attribution 3.0');
      const words = e.text.split(' ');
      e.focus.forEach((i) => expect(words[i]).toBeTruthy());
    },
  );

  it('les exemples de mots correspondent au lexique', () => {
    rules
      .flatMap((r) => r.examples.filter((e) => e.kind === 'word'))
      .forEach((e) => {
        const noun = byId.get(e.nounId);
        expect([noun.indefinite.text, noun.definite.text]).toContain(e.text);
        expect(isNfc(e.text)).toBe(true);
      });
  });
});
