// Série de jours d'affilée (v10, décision 78).
import process from 'node:process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createEmptyProgress } from './progress.js';
import { currentStreak, formatStreak, previousDay, recordLessonDone } from './streak.js';

// Les changements d'heure testés sont ceux de la France (25 octobre 2026, 28 mars 2027).
let previousTz;
beforeAll(() => {
  previousTz = process.env.TZ;
  process.env.TZ = 'Europe/Paris';
});
afterAll(() => {
  if (previousTz === undefined) delete process.env.TZ;
  else process.env.TZ = previousTz;
});

/** Instant local. */
const at = (y, m, d, h = 10, min = 0) => new Date(y, m - 1, d, h, min).getTime();
/** Progression avec une leçon terminée à chacun des instants donnés. */
const withLessons = (...instants) =>
  instants.reduce((p, t) => recordLessonDone(p, t), createEmptyProgress());

describe('recordLessonDone', () => {
  it('compte la leçon dans le journal du jour, sans toucher au reste', () => {
    const p0 = createEmptyProgress();
    const p1 = recordLessonDone(p0, at(2026, 11, 13));
    expect(p1.activity).toEqual({
      '2026-11-13': { words: 0, verses: [], listeningMs: 0, lessons: 1 },
    });
    expect(recordLessonDone(p1, at(2026, 11, 13, 18)).activity['2026-11-13'].lessons).toBe(2);
    expect(p0.activity).toEqual({});
    expect({ ...p1, activity: {} }).toEqual(p0);
  });

  it('garde les mots lus et l’écoute déjà comptés ce jour-là', () => {
    const p = {
      ...createEmptyProgress(),
      activity: { '2026-11-13': { words: 4, verses: ['1-1'], listeningMs: 2000, lessons: 0 } },
    };
    expect(recordLessonDone(p, at(2026, 11, 13)).activity['2026-11-13']).toEqual({
      words: 4,
      verses: ['1-1'],
      listeningMs: 2000,
      lessons: 1,
    });
  });
});

describe('currentStreak', () => {
  it('aucune leçon : pas de série', () => {
    expect(currentStreak({}, at(2026, 11, 13))).toEqual({ days: 0, doneToday: false });
    expect(currentStreak(undefined, at(2026, 11, 13))).toEqual({ days: 0, doneToday: false });
  });

  it('une leçon aujourd’hui : 1 jour', () => {
    const p = withLessons(at(2026, 11, 13, 8));
    expect(currentStreak(p.activity, at(2026, 11, 13, 20))).toEqual({ days: 1, doneToday: true });
  });

  it('jours consécutifs : la série s’allonge d’un jour par jour', () => {
    const p = withLessons(at(2026, 11, 11), at(2026, 11, 12), at(2026, 11, 13));
    expect(currentStreak(p.activity, at(2026, 11, 13, 22))).toEqual({ days: 3, doneToday: true });
  });

  it('plusieurs leçons le même jour ne comptent que pour un jour', () => {
    const p = withLessons(at(2026, 11, 13, 8), at(2026, 11, 13, 9), at(2026, 11, 13, 21));
    expect(currentStreak(p.activity, at(2026, 11, 13, 22)).days).toBe(1);
  });

  it('leçon du jour pas encore faite : la série d’hier reste affichée', () => {
    const p = withLessons(at(2026, 11, 11), at(2026, 11, 12));
    expect(currentStreak(p.activity, at(2026, 11, 13, 7))).toEqual({ days: 2, doneToday: false });
  });

  it('jour sauté : la série est perdue', () => {
    const p = withLessons(at(2026, 11, 10), at(2026, 11, 11));
    // Le 12 est sauté : le 13, il n'y a plus de série.
    expect(currentStreak(p.activity, at(2026, 11, 13))).toEqual({ days: 0, doneToday: false });
  });

  it('jour sauté au milieu : seuls les jours après le trou comptent', () => {
    const p = withLessons(at(2026, 11, 9), at(2026, 11, 10), at(2026, 11, 12), at(2026, 11, 13));
    expect(currentStreak(p.activity, at(2026, 11, 13, 12)).days).toBe(2);
  });

  it('un jour avec de l’activité mais sans leçon terminée ne compte pas', () => {
    const p = withLessons(at(2026, 11, 11), at(2026, 11, 13));
    p.activity['2026-11-12'] = { words: 9, verses: [], listeningMs: 0, lessons: 0 };
    expect(currentStreak(p.activity, at(2026, 11, 13, 12)).days).toBe(1);
  });

  it('autour de minuit : 23 h 50 puis 0 h 10 font deux jours', () => {
    const p = withLessons(at(2026, 11, 12, 23, 50), at(2026, 11, 13, 0, 10));
    expect(currentStreak(p.activity, at(2026, 11, 13, 0, 15)).days).toBe(2);
  });

  it('passage à l’heure d’hiver (journée de 25 heures) : la série tient', () => {
    const p = withLessons(
      at(2026, 10, 24, 23, 30),
      at(2026, 10, 25, 2, 30),
      at(2026, 10, 26, 0, 30),
    );
    expect(currentStreak(p.activity, at(2026, 10, 26, 0, 45))).toEqual({
      days: 3,
      doneToday: true,
    });
  });

  it('passage à l’heure d’été (journée de 23 heures) : la série tient', () => {
    // Le 29 à 0 h 30, « 24 heures plus tôt » tombe le 27 : on recule par jour de calendrier.
    const now = at(2027, 3, 29, 0, 30);
    expect(new Date(now - 24 * 3600 * 1000).getDate()).toBe(27);
    const p = withLessons(at(2027, 3, 27, 9), at(2027, 3, 28, 9), now);
    expect(currentStreak(p.activity, now)).toEqual({ days: 3, doneToday: true });
    // Et le lendemain du changement d'heure, sans leçon ce jour-là : la série d'hier reste.
    const q = withLessons(at(2027, 3, 27, 9), at(2027, 3, 28, 9));
    expect(currentStreak(q.activity, now)).toEqual({ days: 2, doneToday: false });
  });

  it('passage d’un mois et d’une année à l’autre', () => {
    const p = withLessons(at(2026, 12, 30), at(2026, 12, 31), at(2027, 1, 1));
    expect(currentStreak(p.activity, at(2027, 1, 1, 23)).days).toBe(3);
  });
});

describe('previousDay, formatStreak', () => {
  it('recule d’un jour de calendrier', () => {
    expect(previousDay('2026-11-01')).toBe('2026-10-31');
    expect(previousDay('2027-01-01')).toBe('2026-12-31');
    expect(previousDay('2027-03-29')).toBe('2027-03-28');
    expect(previousDay('2026-10-26')).toBe('2026-10-25');
  });

  it('libellés', () => {
    expect(formatStreak(0)).toBe('pas encore commencée');
    expect(formatStreak(1)).toBe('1 jour');
    expect(formatStreak(4)).toBe('4 jours d’affilée');
  });
});
