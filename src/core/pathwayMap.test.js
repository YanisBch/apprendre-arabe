// Carte du parcours (v10) : états affichés, raison des verrous, action de chaque étape.
import { describe, expect, it } from 'vitest';
import { applyPlacement, computeStepViews } from './pathway.js';
import { NODE_STATUS, buildMapNodes } from './pathwayMap.js';
import { createEmptyProgress } from './progress.js';
import { MASTERY_LEVEL } from './spacedRepetition.js';
import { steps } from '../content/parcours.js';

const NOW = 1_700_000_000_000;
const ids = (stepId) => steps.find((s) => s.id === stepId).itemIds;
const state = (level) => ({
  level,
  dueAt: NOW + 1_000_000,
  correct: level,
  wrong: 0,
  lastReviewedAt: NOW - 10,
});
const withLevels = (progress, collection, list, level) => ({
  ...progress,
  [collection]: {
    ...progress[collection],
    ...Object.fromEntries(list.map((id) => [id, state(level)])),
  },
});
const nodes = (progress) => buildMapNodes(computeStepViews(progress, steps, NOW));
const node = (progress, stepId) => nodes(progress).find((n) => n.view.step.id === stepId);

describe('carte du parcours', () => {
  it('au tout début : la première étape est à faire, les autres verrouillées avec leur raison', () => {
    const all = nodes(createEmptyProgress());
    expect(all.map((n) => n.status)).toEqual([
      NODE_STATUS.TODO,
      NODE_STATUS.LOCKED,
      NODE_STATUS.LOCKED,
      NODE_STATUS.LOCKED,
      NODE_STATUS.LOCKED,
      NODE_STATUS.LOCKED,
      NODE_STATUS.LOCKED,
    ]);
    expect(all[0]).toMatchObject({
      lockReason: null,
      action: { href: '#/lecon/lettres', label: 'Commencer cette étape' },
    });
    expect(all[1].action).toBeNull();
    expect(all[1].lockReason).toBe(
      'Pour l’ouvrir : atteignez 80 % de maîtrise dans « Les lettres » (vous en êtes à 0 %).',
    );
  });

  it('la raison du verrou donne le pourcentage actuel de l’étape à acquérir', () => {
    // 14 lettres maîtrisées sur 28 : 50 %.
    const progress = withLevels(
      createEmptyProgress(),
      'letters',
      ids('lettres').slice(0, 14),
      MASTERY_LEVEL,
    );
    expect(node(progress, 'lettres')).toMatchObject({
      status: NODE_STATUS.IN_PROGRESS,
      action: { href: '#/lecon/lettres', label: 'Continuer cette étape' },
    });
    expect(node(progress, 'voyelles').lockReason).toMatch(
      /« Les lettres » \(vous en êtes à 50 %\)/,
    );
    // Une étape plus loin est verrouillée par son propre prérequis.
    expect(node(progress, 'mots').lockReason).toMatch(/« Les harakāt » \(vous en êtes à 0 %\)/);
  });

  it('étape acquise : on peut la revoir ; la suivante s’ouvre', () => {
    const progress = withLevels(createEmptyProgress(), 'letters', ids('lettres'), MASTERY_LEVEL);
    expect(node(progress, 'lettres')).toMatchObject({
      status: NODE_STATUS.ACQUIRED,
      action: { href: '#/lecon/lettres', label: 'Revoir cette étape' },
    });
    expect(node(progress, 'voyelles')).toMatchObject({
      status: NODE_STATUS.TODO,
      lockReason: null,
      action: { href: '#/lecon/voyelles', label: 'Commencer cette étape' },
    });
  });

  it('« Lire des versets » : verrouillée, puis ouverte vers al-Fātiḥa, sans être notée', () => {
    const locked = node(createEmptyProgress(), 'versets');
    expect(locked.status).toBe(NODE_STATUS.LOCKED);
    expect(locked.action).toBeNull();
    expect(locked.lockReason).toMatch(/« Règles de lecture »/);

    const progress = applyPlacement(
      createEmptyProgress(),
      ['lettres', 'voyelles', 'mots', 'regles'],
      NOW,
    );
    expect(node(progress, 'versets')).toMatchObject({
      status: NODE_STATUS.OPEN,
      lockReason: null,
      action: { href: '#/lecture/fatiha', label: 'Lire al-Fātiḥa' },
    });
  });

  it('les états du parcours eux-mêmes ne changent pas', () => {
    const progress = createEmptyProgress();
    const views = computeStepViews(progress, steps, NOW);
    expect(views.find((v) => v.step.id === 'versets').status).toBe('soon');
    expect(buildMapNodes(views).map((n) => n.view)).toEqual(views);
  });
});
