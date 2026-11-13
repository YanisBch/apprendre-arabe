// Journal d'activité et statistiques (v8).
import { describe, expect, it } from 'vitest';
import {
  ACTIVITY_KEEP_DAYS,
  addListening,
  applyActivityDiff,
  dayKey,
  formatListening,
  initialActivity,
  isValidActivity,
  totalStats,
  weekStartKey,
  weeklyStats,
} from './activity.js';
import { createEmptyProgress, recordItemAnswer } from './progress.js';
import { markVerseRead } from './freeReading.js';
import { recordVerseReading } from './notebook.js';

// Jeudi 12 novembre 2026, 10 h (heure locale).
const THU = new Date(2026, 10, 12, 10).getTime();
const DAY = 24 * 60 * 60 * 1000;

describe('jours et semaines', () => {
  it('date locale du jour, lundi de la semaine', () => {
    expect(dayKey(THU)).toBe('2026-11-12');
    expect(weekStartKey(THU)).toBe('2026-11-09');
    expect(weekStartKey(new Date(2026, 10, 9, 0, 5).getTime())).toBe('2026-11-09'); // lundi
    expect(weekStartKey(new Date(2026, 10, 15, 23, 50).getTime())).toBe('2026-11-09'); // dimanche
  });
});

describe('journal déduit des changements de la progression', () => {
  it('compte chaque réponse sur un mot comme un mot lu', () => {
    const p0 = createEmptyProgress();
    const p1 = recordItemAnswer(p0, 'words', 'kitab', true, THU);
    const p2 = recordItemAnswer(p1, 'words', 'qalam', false, THU + 1);
    const withLog = applyActivityDiff(p0, p2, THU + 1);
    // v10 : un jour créé porte aussi son nombre de leçons terminées (0).
    expect(withLog.activity).toEqual({
      '2026-11-12': { words: 2, verses: [], listeningMs: 0, lessons: 0 },
    });
  });

  it('un verset relu ou marqué comme lu compte une seule fois par jour', () => {
    let p = createEmptyProgress();
    let next = recordVerseReading(p, '1-2', true, THU);
    p = applyActivityDiff(p, next, THU);
    next = markVerseRead(p, '1-2', THU + 1);
    p = applyActivityDiff(p, next, THU + 1);
    next = recordVerseReading(p, '1-3', false, THU + 2);
    p = applyActivityDiff(p, next, THU + 2);
    expect(p.activity['2026-11-12'].verses).toEqual(['1-2', '1-3']);
  });

  it('rien ne change si aucun mot ni verset n’a été lu', () => {
    const p0 = createEmptyProgress();
    const p1 = recordItemAnswer(p0, 'letters', 'ba', true, THU);
    expect(applyActivityDiff(p0, p1, THU)).toBe(p1);
  });

  it('temps d’écoute : ajouté au jour, ignoré sous une seconde', () => {
    let p = addListening(createEmptyProgress(), 90_000, THU);
    p = addListening(p, 30_000, THU);
    expect(p.activity['2026-11-12'].listeningMs).toBe(120_000);
    expect(addListening(p, 400, THU)).toBe(p);
  });

  it('les jours trop anciens sont retirés', () => {
    let p = addListening(createEmptyProgress(), 5000, THU - (ACTIVITY_KEEP_DAYS + 5) * DAY);
    p = addListening(p, 5000, THU);
    expect(Object.keys(p.activity)).toEqual(['2026-11-12']);
  });
});

describe('statistiques', () => {
  const activity = {
    '2026-11-09': { words: 4, verses: ['1-1'], listeningMs: 60_000 }, // lundi
    '2026-11-12': { words: 3, verses: ['1-1', '1-2'], listeningMs: 120_000 }, // jeudi
    '2026-11-03': { words: 10, verses: [], listeningMs: 0 }, // semaine précédente
  };

  it('par semaine : mots lus, versets travaillés (distincts), temps d’écoute', () => {
    const [current, previous, older] = weeklyStats(activity, THU, 3);
    expect(current).toEqual({
      weekStart: '2026-11-09',
      words: 7,
      verses: 2,
      listeningMs: 180_000,
      activeDays: 2,
    });
    expect(previous).toMatchObject({
      weekStart: '2026-11-02',
      words: 10,
      verses: 0,
      activeDays: 1,
    });
    expect(older).toMatchObject({
      weekStart: '2026-10-26',
      words: 0,
      verses: 0,
      listeningMs: 0,
      activeDays: 0,
    });
  });

  it('totaux depuis le début', () => {
    expect(totalStats(activity)).toEqual({
      words: 17,
      verses: 2,
      listeningMs: 180_000,
      activeDays: 3,
    });
    expect(totalStats({})).toEqual({ words: 0, verses: 0, listeningMs: 0, activeDays: 0 });
  });

  it('durées lisibles', () => {
    expect(formatListening(0)).toBe('0 min');
    expect(formatListening(12 * 60_000)).toBe('12 min');
    expect(formatListening(65 * 60_000)).toBe('1 h 05');
  });
});

describe('journal reconstitué pour les anciennes progressions', () => {
  it('une lecture par mot (dernière date connue), versets lus', () => {
    const data = {
      words: {
        kitab: { lastReviewedAt: THU },
        qalam: { lastReviewedAt: THU + 60_000 },
        bab: { lastReviewedAt: null },
      },
      versesRead: { '1-1': THU - DAY },
    };
    expect(initialActivity(data)).toEqual({
      '2026-11-12': { words: 2, verses: [], listeningMs: 0 },
      '2026-11-11': { words: 0, verses: ['1-1'], listeningMs: 0 },
    });
  });

  it('forme validée', () => {
    expect(isValidActivity({})).toBe(true);
    expect(isValidActivity({ '2026-11-12': { words: 1, verses: [], listeningMs: 0 } })).toBe(true);
    expect(isValidActivity({ hier: { words: 1, verses: [], listeningMs: 0 } })).toBe(false);
    expect(isValidActivity({ '2026-11-12': { words: -1, verses: [], listeningMs: 0 } })).toBe(
      false,
    );
    expect(isValidActivity([])).toBe(false);
  });
});
