// Critères de maîtrise d'un mot (v9, décision 76).
import { describe, expect, it } from 'vitest';
import {
  HISTORY_MAX_EVENTS,
  MASTERY_CORRECT_ANSWERS,
  MASTERY_MIN_DAYS,
  appendEvent,
  isValidWordHistory,
  masteryStatus,
  quranWordKey,
  summarizeWordMastery,
  vocabularyKey,
  wordMasteryStatus,
} from './wordMastery.js';

/** Instant local : jour de novembre 2026, heure. */
const at = (day, hour = 10) => new Date(2026, 10, day, hour).getTime();
const ok = (day, hour) => ({ at: at(day, hour), ok: true });
const ko = (day, hour) => ({ at: at(day, hour), ok: false });
const known = (day, hour) => ({ at: at(day, hour), self: 'known' });
const unknown = (day, hour) => ({ at: at(day, hour), self: 'unknown' });

describe('critères par défaut', () => {
  it('3 bonnes réponses sur au moins 2 jours', () => {
    expect(MASTERY_CORRECT_ANSWERS).toBe(3);
    expect(MASTERY_MIN_DAYS).toBe(2);
  });
});

describe('masteryStatus', () => {
  it('sans historique : « pas encore vu », ou « en cours » si le mot a été découvert', () => {
    expect(masteryStatus([])).toBe('new');
    expect(masteryStatus(undefined)).toBe('new');
    expect(masteryStatus([], true)).toBe('learning');
  });

  it('une seule bonne réponse : en cours', () => {
    expect(masteryStatus([ok(10)])).toBe('learning');
  });

  it('3 bonnes réponses le même jour ne suffisent pas', () => {
    expect(masteryStatus([ok(10, 9), ok(10, 9), ok(10, 22)])).toBe('learning');
  });

  it('même 10 bonnes réponses le même jour ne suffisent pas', () => {
    expect(masteryStatus(Array.from({ length: 10 }, () => ok(10)))).toBe('learning');
  });

  it('3 bonnes réponses sur 2 jours différents : maîtrisé', () => {
    expect(masteryStatus([ok(10), ok(10), ok(11)])).toBe('mastered');
    expect(masteryStatus([ok(10, 23), ok(11, 0), ok(11, 1)])).toBe('mastered');
  });

  it('2 bonnes réponses sur 2 jours ne suffisent pas', () => {
    expect(masteryStatus([ok(10), ok(11)])).toBe('learning');
  });

  it('une erreur fait redescendre en « en cours » et remet le compte à zéro', () => {
    const mastered = [ok(10), ok(11), ok(12)];
    expect(masteryStatus(mastered)).toBe('mastered');
    expect(masteryStatus([...mastered, ko(13)])).toBe('learning');
    // Les bonnes réponses d'avant l'erreur ne comptent plus.
    expect(masteryStatus([...mastered, ko(13), ok(13), ok(14)])).toBe('learning');
    expect(masteryStatus([...mastered, ko(13), ok(13), ok(14), ok(14)])).toBe('mastered');
  });

  it('une erreur au milieu : seules les réponses qui la suivent comptent', () => {
    expect(masteryStatus([ok(10), ok(11), ko(12), ok(12), ok(12)])).toBe('learning');
  });

  it('« Je le connais » : maîtrisé tout de suite, même sans réponse', () => {
    expect(masteryStatus([known(10)])).toBe('mastered');
    expect(masteryStatus([ko(10), known(10)])).toBe('mastered');
  });

  it('« Je le connais » reste valable jusqu’à la prochaine erreur', () => {
    expect(masteryStatus([known(10), ok(11), ok(12)])).toBe('mastered');
    expect(masteryStatus([known(10), ok(11), ko(12)])).toBe('learning');
  });

  it('« Je ne le connais pas encore » remet en cours, comme une erreur', () => {
    const mastered = [ok(10), ok(11), ok(12)];
    expect(masteryStatus([...mastered, unknown(13)])).toBe('learning');
    expect(masteryStatus([known(10), unknown(10)])).toBe('learning');
    expect(masteryStatus([unknown(10)])).toBe('learning');
    expect(masteryStatus([unknown(10), ok(10), ok(11), ok(11)])).toBe('mastered');
  });
});

describe('appendEvent', () => {
  it('ajoute à la fin, sans modifier l’original', () => {
    const history = { 'words:min': [ok(10)] };
    const next = appendEvent(history, 'words:min', ko(11));
    expect(next['words:min']).toEqual([ok(10), ko(11)]);
    expect(history['words:min']).toEqual([ok(10)]);
    expect(appendEvent({}, 'words:an', known(10))).toEqual({ 'words:an': [known(10)] });
  });

  it(`garde les ${HISTORY_MAX_EVENTS} derniers événements`, () => {
    let history = {};
    for (let i = 0; i < HISTORY_MAX_EVENTS + 5; i += 1) {
      history = appendEvent(history, 'k', { at: i, ok: true });
    }
    expect(history.k).toHaveLength(HISTORY_MAX_EVENTS);
    expect(history.k[0].at).toBe(5);
  });
});

describe('progression', () => {
  const progress = {
    words: { min: { level: 1 }, an: { level: 5 } },
    wordHistory: {
      'words:an': [ok(10), ok(11), ok(12)],
      'words:qul': [known(10)],
      [quranWordKey('1-4', 2)]: [known(10)],
    },
  };

  it('clés d’historique', () => {
    expect(vocabularyKey('min')).toBe('words:min');
    expect(quranWordKey('1-4', 2)).toBe('quran:1-4:2');
  });

  it('un mot découvert sans historique est en cours (données d’avant la v9)', () => {
    expect(wordMasteryStatus(progress, 'words:min')).toBe('learning');
    expect(wordMasteryStatus(progress, 'words:lam')).toBe('new');
    expect(wordMasteryStatus({ words: {} }, 'words:min')).toBe('new');
  });

  it('le niveau de répétition espacée ne compte pas, seul l’historique compte', () => {
    expect(wordMasteryStatus({ words: { an: { level: 5 } }, wordHistory: {} }, 'words:an')).toBe(
      'learning',
    );
    expect(wordMasteryStatus(progress, 'words:an')).toBe('mastered');
  });

  it('mot de verset : seule l’auto-évaluation le fait avancer', () => {
    expect(wordMasteryStatus(progress, 'quran:1-4:2')).toBe('mastered');
    expect(wordMasteryStatus(progress, 'quran:1-4:0')).toBe('new');
  });

  it('récapitulatif', () => {
    expect(summarizeWordMastery(progress, ['min', 'an', 'qul', 'lam'])).toEqual({
      new: 1,
      learning: 1,
      mastered: 2,
      total: 4,
    });
  });
});

describe('isValidWordHistory', () => {
  it('accepte un historique bien formé', () => {
    expect(isValidWordHistory({})).toBe(true);
    expect(isValidWordHistory({ 'words:min': [ok(10), ko(11), known(12), unknown(13)] })).toBe(
      true,
    );
  });

  it('refuse un historique abîmé', () => {
    expect(isValidWordHistory(null)).toBe(false);
    expect(isValidWordHistory([])).toBe(false);
    expect(isValidWordHistory({ k: {} })).toBe(false);
    expect(isValidWordHistory({ k: [{ at: '1', ok: true }] })).toBe(false);
    expect(isValidWordHistory({ k: [{ at: 1, ok: 'oui' }] })).toBe(false);
    expect(isValidWordHistory({ k: [{ at: 1, self: 'peut-être' }] })).toBe(false);
    expect(isValidWordHistory({ k: [{ at: Infinity, ok: true }] })).toBe(false);
  });
});
