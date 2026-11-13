// Carnet de révision, notes de prononciation prioritaires, mode mémorisation (v8).
import { describe, expect, it } from 'vitest';
import wordsData from '../data/words.json';
import { seededRandom } from '../test-utils/seededRandom.js';
import { markVerseRead } from './freeReading.js';
import { isFinalRound, maskedIndices, roundCount } from './memorize.js';
import { buildNotebook, notedWordIds, recordVerseReading } from './notebook.js';
import { setNote } from './notes.js';
import { createEmptyProgress, recordItemAnswer } from './progress.js';
import { REVIEW_INTERVALS_MS, pickWithPriority, planSession } from './spacedRepetition.js';

const NOW = 1_800_000_000_000;
const HOUR = 3_600_000;
const content = { wordIds: wordsData.words.map((w) => w.id), verseIds: ['1-1', '1-2', '1-3'] };

describe('carnet de révision', () => {
  it('mots et versets, avec la date de dernière lecture et l’échéance', () => {
    let p = recordItemAnswer(createEmptyProgress(), 'words', 'kitab', true, NOW - 2 * HOUR);
    p = recordItemAnswer(p, 'words', 'kitab', true, NOW - HOUR); // niveau 2 : dans un jour
    p = recordVerseReading(p, '1-2', true, NOW - 3 * HOUR);
    const { due, upcoming } = buildNotebook(p, content, NOW);
    expect(due.map((e) => `${e.kind}:${e.id}`)).toEqual(['verse:1-2']);
    expect(due[0]).toMatchObject({ lastReadAt: NOW - 3 * HOUR, level: 1 });
    expect(upcoming.map((e) => e.id)).toEqual(['kitab']);
    expect(upcoming[0]).toMatchObject({
      lastReadAt: NOW - HOUR,
      dueAt: NOW - HOUR + REVIEW_INTERVALS_MS[2],
    });
  });

  it('« À revoir » rend le verset dû tout de suite ; « Bien lu » l’espace', () => {
    let p = recordVerseReading(createEmptyProgress(), '1-1', true, NOW);
    p = recordVerseReading(p, '1-1', true, NOW + 1);
    expect(buildNotebook(p, content, NOW + 2).due).toEqual([]);
    p = recordVerseReading(p, '1-1', false, NOW + 3);
    expect(buildNotebook(p, content, NOW + 3).due.map((e) => e.id)).toEqual(['1-1']);
  });

  it('un verset lu en lecture libre mais jamais évalué est à relire', () => {
    const p = markVerseRead(createEmptyProgress(), '1-3', NOW - HOUR);
    expect(buildNotebook(p, content, NOW).due).toEqual([
      {
        kind: 'verse',
        id: '1-3',
        lastReadAt: NOW - HOUR,
        dueAt: NOW - HOUR,
        level: 0,
        hasNote: false,
      },
    ]);
  });

  it('les éléments dus avec une note passent d’abord, puis les plus faibles', () => {
    let p = createEmptyProgress();
    p = recordItemAnswer(p, 'words', 'kitab', false, NOW - 3);
    p = recordItemAnswer(p, 'words', 'qalam', false, NOW - 2);
    p = setNote(p, 'words', 'qalam', 'Je confonds qāf et kāf.', NOW);
    expect(buildNotebook(p, content, NOW).due.map((e) => e.id)).toEqual(['qalam', 'kitab']);
  });

  it('un élément qui n’existe plus dans le contenu est ignoré', () => {
    const p = recordItemAnswer(createEmptyProgress(), 'words', 'ancien', true, NOW);
    expect(buildNotebook(p, content, NOW + 1e12).due).toEqual([]);
  });
});

describe('notes de prononciation prioritaires', () => {
  it('mots notés, et mots qui contiennent une lettre notée', () => {
    let p = setNote(createEmptyProgress(), 'words', 'kitab', 'kasra', NOW);
    p = setNote(p, 'letters', 'qaf', 'Je confonds avec kāf.', NOW);
    const ids = notedWordIds(p, wordsData.words);
    expect(ids).toContain('kitab');
    expect(ids).toContain('qul'); // قُلْ contient un qāf
    expect(ids).toContain('khalaqa');
    expect(ids).not.toContain('min');
  });

  it('un mot noté ouvre la série, avant les mots nouveaux', () => {
    let p = recordItemAnswer(createEmptyProgress(), 'words', 'min', true, NOW);
    p = recordItemAnswer(p, 'words', 'an', true, NOW);
    const plan = planSession(p.words, content.wordIds, 5, NOW, {
      random: seededRandom(2),
      priorityIds: ['min'],
    });
    expect(plan[0]).toEqual({ id: 'min', isNew: false });
    expect(plan.filter((x) => x.isNew).length).toBeGreaterThan(0);
  });

  it('les mots prioritaires passent d’abord dans une série', () => {
    let p = createEmptyProgress();
    for (const id of ['min', 'an', 'qul', 'lam', 'huwa', 'hiya'])
      p = recordItemAnswer(p, 'words', id, true, NOW);
    const plan = planSession(p.words, content.wordIds, 3, NOW, {
      maxNew: 0,
      random: seededRandom(1),
      priorityIds: ['hiya', 'qul'],
    });
    expect(plan.slice(0, 2)).toEqual([
      { id: 'hiya', isNew: false },
      { id: 'qul', isNew: false },
    ]);
    expect(plan).toHaveLength(3);
  });

  it('sans priorité, la série est inchangée', () => {
    let p = createEmptyProgress();
    for (const id of ['min', 'an', 'qul']) p = recordItemAnswer(p, 'words', id, true, NOW);
    const a = planSession(p.words, content.wordIds, 4, NOW, { random: seededRandom(3) });
    const b = planSession(p.words, content.wordIds, 4, NOW, {
      random: seededRandom(3),
      priorityIds: [],
    });
    expect(b).toEqual(a);
  });

  it('une priorité sur un élément jamais vu est ignorée', () => {
    const states = { a: { level: 1, dueAt: 0, correct: 1, wrong: 0, lastReviewedAt: 0 } };
    expect(pickWithPriority(states, 1, NOW, ['zz', 'a'])).toEqual(['a']);
  });
});

describe('mode mémorisation', () => {
  it('un mot de plus masqué à chaque tour, de la fin vers le début', () => {
    expect(roundCount(4)).toBe(5);
    expect([...maskedIndices(4, 0)]).toEqual([]);
    expect([...maskedIndices(4, 1)]).toEqual([3]);
    expect([...maskedIndices(4, 2)]).toEqual([3, 2]);
    expect([...maskedIndices(4, 4)]).toEqual([3, 2, 1, 0]);
    expect([...maskedIndices(4, 9)]).toHaveLength(4);
  });

  it('du début vers la fin, si on le choisit', () => {
    expect([...maskedIndices(4, 2, 'start')]).toEqual([0, 1]);
  });

  it('le dernier tour masque tout le verset', () => {
    expect(isFinalRound(4, 3)).toBe(false);
    expect(isFinalRound(4, 4)).toBe(true);
  });
});
