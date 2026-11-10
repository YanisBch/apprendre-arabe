// Mention « non vérifié » (v5) : logique d'affichage, et application à tout le contenu réel.
import { describe, expect, it } from 'vitest';
import { UNVERIFIED_MENTION, isVerified, verificationMention } from './verification.js';
import { letters } from '../content/alphabet.js';
import { harakat } from '../content/harakat.js';
import { words } from '../content/words.js';
import { verses } from '../content/fatiha.js';
import { nouns, pronouns, rules } from '../content/grammar.js';

const validated = { status: 'validé', reviewedBy: 'Enseignant', date: '2026-11-10' };

describe('verificationMention', () => {
  it('entrée validée : aucune mention', () => {
    expect(isVerified({ validation: validated })).toBe(true);
    expect(verificationMention({ validation: validated })).toBeNull();
  });

  it.each([
    ['« à valider »', { validation: { status: 'à valider', reviewedBy: null, date: null } }],
    ['sans champ validation', {}],
    ['validation nulle', { validation: null }],
    ['statut vide', { validation: {} }],
    ['statut inconnu', { validation: { status: 'Validé' } }],
    ['entrée absente', undefined],
  ])('%s : mention « non vérifié »', (_name, entry) => {
    expect(isVerified(entry)).toBe(false);
    expect(verificationMention(entry)).toEqual({
      label: 'non vérifié',
      title: UNVERIFIED_MENTION.title,
    });
  });

  it('la mention ne peut pas être modifiée par erreur', () => {
    expect(Object.isFrozen(UNVERIFIED_MENTION)).toBe(true);
  });
});

describe('contenu réel', () => {
  const groups = {
    lettres: letters,
    harakāt: harakat,
    mots: words,
    versets: verses,
    règles: rules,
    'exemples de règles': rules.flatMap((r) => r.examples),
    noms: nouns,
    pronoms: pronouns,
  };

  it.each(Object.entries(groups))(
    '%s : chaque entrée non validée porte la mention, et seulement elles',
    (_name, entries) => {
      expect(entries.length).toBeGreaterThan(0);
      for (const entry of entries) {
        const expected = entry.validation?.status === 'validé' ? null : UNVERIFIED_MENTION;
        expect(verificationMention(entry)).toEqual(expected);
      }
    },
  );
});
