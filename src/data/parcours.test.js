// Vérifie la cohérence du fichier parcours.json (v4).
import { describe, expect, it } from 'vitest';
import data from './parcours.json';
import { CONTENT_IDS, steps } from '../content/parcours.js';
import { DEFAULT_THRESHOLD, validateParcours } from '../core/pathway.js';

const raw = data.etapes;

describe('parcours.json', () => {
  it('a un numéro de version', () => {
    expect(data.version).toBe(1);
  });

  it('ne contient aucune incohérence', () => {
    expect(validateParcours(raw, CONTENT_IDS)).toEqual([]);
  });

  it('contient les 6 étapes prévues, dans l’ordre', () => {
    expect(raw.map((s) => s.id)).toEqual([
      'lettres',
      'voyelles',
      'mots',
      'regles',
      'grammaire',
      'versets',
    ]);
  });

  it('seuls les versets sont « bientôt disponibles »', () => {
    expect(raw.filter((s) => !s.disponible).map((s) => s.id)).toEqual(['versets']);
  });

  it('utilise le seuil par défaut de 80 %', () => {
    expect(DEFAULT_THRESHOLD).toBe(80);
    for (const step of raw) expect(step.seuil).toBe(DEFAULT_THRESHOLD);
  });

  it('chaque étape disponible couvre bien son contenu', () => {
    const count = Object.fromEntries(steps.map((s) => [s.id, s.itemIds.length]));
    expect(count).toMatchObject({ lettres: 28, voyelles: 11, mots: 35, regles: 6, grammaire: 3 });
  });

  it('les règles de lecture et la grammaire se partagent les 9 règles, sans doublon', () => {
    const ids = [...steps[3].itemIds, ...steps[4].itemIds];
    expect([...ids].sort()).toEqual([...CONTENT_IDS.grammar].sort());
  });

  it('les textes sont en français, sans espace superflu', () => {
    for (const step of raw) {
      expect(step.titre).toBe(step.titre.trim());
      expect(step.objectif).toMatch(/^Vous saurez .+\.$/);
    }
  });
});

describe('validateParcours', () => {
  const base = () => structuredClone(raw);
  const errorsOf = (stepsToCheck) => validateParcours(stepsToCheck, CONTENT_IDS);

  it('repère un identifiant en double', () => {
    const s = base();
    s[1].id = 'lettres';
    expect(errorsOf(s).join()).toMatch(/en double/);
  });

  it('repère un prérequis inexistant', () => {
    const s = base();
    s[1].prerequis = ['inconnue'];
    expect(errorsOf(s).join()).toMatch(/prérequis inexistant/);
  });

  it('repère un cycle (prérequis placé après l’étape)', () => {
    const s = base();
    s[0].prerequis = ['voyelles'];
    expect(errorsOf(s).join()).toMatch(/cycle possible/);
  });

  it('repère une étape qui dépend d’elle-même', () => {
    const s = base();
    s[2].prerequis = ['mots'];
    expect(errorsOf(s).join()).toMatch(/cycle possible/);
  });

  it('repère un contenu qui n’existe pas', () => {
    const s = base();
    s[3].contenu.ids = ['article_moon', 'regle_inventee'];
    expect(errorsOf(s).join()).toMatch(/contenu inexistant \(grammar\/regle_inventee\)/);
  });

  it('repère un type de contenu inconnu', () => {
    const s = base();
    s[0].contenu.type = 'phrases';
    expect(errorsOf(s).join()).toMatch(/type de contenu inconnu/);
  });

  it('repère un seuil invalide', () => {
    const s = base();
    s[0].seuil = 120;
    expect(errorsOf(s).join()).toMatch(/seuil invalide/);
  });

  it('refuse une étape disponible qui dépend d’une étape bientôt disponible', () => {
    const s = base();
    s.push({ ...s[4], id: 'apres', prerequis: ['versets'] });
    expect(errorsOf(s).join()).toMatch(/n'est pas disponible/);
  });

  it('refuse une étape disponible sur un contenu non suivi', () => {
    const s = base();
    s[5].disponible = true;
    expect(errorsOf(s).join()).toMatch(/contenu suivi/);
  });
});
