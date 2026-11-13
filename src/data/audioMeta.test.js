// Provenance des fichiers audio (v5) : chaque entrée qui déclare un fichier audio porte
// `audioMeta` (source et licence), « à renseigner » tant que le fichier n'existe pas.
import { describe, expect, it } from 'vitest';
import alphabet from './alphabet.json';
import harakat from './harakat.json';
import words from './words.json';
import fatiha from './fatiha.json';
import rules from './grammar/rules.json';
import nouns from './grammar/nouns.json';
import pronouns from './grammar/pronouns.json';

/** Toutes les entrées (à n'importe quelle profondeur) qui ont un champ `audio`. */
function audioEntries(data) {
  const found = [];
  const walk = (value) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === 'object') {
      if (typeof value.audio === 'string') found.push(value);
      Object.values(value).forEach(walk);
    }
  };
  walk(data);
  return found;
}

const files = {
  'alphabet.json': [alphabet, 28],
  'harakat.json': [harakat, 11],
  'words.json': [words, 35],
  // v7 : 6 versets + 20 mots (lecture mot par mot, fichiers à fournir).
  'fatiha.json': [fatiha, 26],
  'grammar/rules.json': [rules, 18],
  'grammar/nouns.json': [nouns, 38],
  'grammar/pronouns.json': [pronouns, 8],
};

describe.each(Object.entries(files))('%s', (_file, [data, count]) => {
  const entries = audioEntries(data);

  it(`${count} entrées audio`, () => {
    expect(entries).toHaveLength(count);
  });

  it('chaque entrée audio porte sa source et sa licence', () => {
    for (const entry of entries) {
      expect(entry.audioMeta, entry.audio).toEqual({
        source: expect.any(String),
        licence: {
          name: expect.any(String),
          status: expect.stringMatching(/^(à valider|validée)$/),
        },
      });
      expect(entry.audioMeta.source.trim(), entry.audio).not.toBe('');
    }
  });

  it('une licence « validée » a une source et un nom renseignés', () => {
    for (const { audio, audioMeta } of entries) {
      if (audioMeta.licence.status !== 'validée') continue;
      expect(audioMeta.source, audio).not.toBe('à renseigner');
      expect(audioMeta.licence.name, audio).not.toBe('à renseigner');
    }
  });
});
