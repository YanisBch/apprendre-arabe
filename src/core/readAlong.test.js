// Lecture pas à pas (v7) : surbrillance mot par mot, lecture d'un mot seul, boucle et
// compteur de répétitions, vitesse.
import { describe, expect, it } from 'vitest';
import fatiha from '../data/fatiha.json';
import {
  STEP_MIN_MS,
  createReadAlong,
  isTimingComplete,
  normalizeRange,
  stepDurations,
  wordIndexAt,
} from './readAlong.js';

/** Horloge factice : les minuteries ne partent que quand on avance le temps. */
function fakeClock() {
  let now = 0;
  let nextId = 1;
  const timers = new Map();
  return {
    setTimeout(fn, ms) {
      const id = nextId++;
      timers.set(id, { fn, at: now + ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    /** Avance le temps en déclenchant les minuteries dans l'ordre. */
    advance(ms) {
      const end = now + ms;
      for (;;) {
        const due = [...timers.entries()]
          .filter(([, t]) => t.at <= end)
          .sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].fn();
      }
      now = end;
    },
    pending: () => timers.size,
  };
}

/** Élément audio factice : on règle `currentTime` puis on déclenche « timeupdate ». */
function fakeAudio() {
  const listeners = {};
  return {
    currentTime: 0,
    playbackRate: 1,
    preservesPitch: false,
    playing: false,
    play() {
      this.playing = true;
      return Promise.resolve();
    },
    pause() {
      this.playing = false;
    },
    addEventListener(type, fn) {
      (listeners[type] ??= []).push(fn);
    },
    /** Simule l'avancée de la lecture jusqu'à `time`. */
    tick(time) {
      this.currentTime = time;
      (listeners.timeupdate ?? []).forEach((fn) => fn());
    },
    end() {
      (listeners.ended ?? []).forEach((fn) => fn());
    },
  };
}

const WORDS = ['بِسْمِ', 'ٱللَّهِ', 'ٱلرَّحْمَـٰنِ', 'ٱلرَّحِيمِ'];
const TIMINGS = [
  { start: 0, end: 0.8 },
  { start: 0.8, end: 1.5 },
  { start: 1.6, end: 2.6 },
  { start: 2.6, end: 3.5 },
];

describe('minutage', () => {
  it('reconnaît un minutage complet, croissant et sans chevauchement', () => {
    expect(isTimingComplete(TIMINGS.map((timing) => ({ timing })))).toBe(true);
    expect(isTimingComplete([])).toBe(false);
    expect(isTimingComplete([{ timing: null }])).toBe(false);
    expect(isTimingComplete([{ timing: { start: 1, end: 1 } }])).toBe(false);
    expect(
      isTimingComplete([{ timing: { start: 0, end: 2 } }, { timing: { start: 1, end: 3 } }]),
    ).toBe(false);
  });

  it('les versets d’al-Fātiḥa n’ont pas encore de minutage (mode pas à pas)', () => {
    for (const verse of fatiha.verses) expect(isTimingComplete(verse.words)).toBe(false);
  });

  it('mot en cours : le dernier commencé, -1 avant le début et après la fin', () => {
    expect(wordIndexAt(TIMINGS, -0.1)).toBe(-1);
    expect(wordIndexAt(TIMINGS, 0)).toBe(0);
    expect(wordIndexAt(TIMINGS, 0.79)).toBe(0);
    expect(wordIndexAt(TIMINGS, 0.8)).toBe(1);
    expect(wordIndexAt(TIMINGS, 1.55)).toBe(1); // silence entre deux mots : on garde le précédent
    expect(wordIndexAt(TIMINGS, 3.4)).toBe(3);
    expect(wordIndexAt(TIMINGS, 3.5)).toBe(-1);
  });

  it('durées du mode pas à pas : proportionnelles aux lettres, divisées par la vitesse', () => {
    const [bism, allah, rahman] = stepDurations(WORDS, 1);
    expect(bism).toBeGreaterThanOrEqual(STEP_MIN_MS);
    expect(rahman).toBeGreaterThan(allah);
    expect(stepDurations(WORDS, 0.5)).toEqual(stepDurations(WORDS, 1).map((d) => d * 2));
  });

  it('passage : bornes ramenées dans le verset et remises dans l’ordre', () => {
    expect(normalizeRange(undefined, 4)).toEqual({ from: 0, to: 3 });
    expect(normalizeRange({ from: 2 }, 4)).toEqual({ from: 2, to: 3 });
    expect(normalizeRange({ from: 3, to: 1 }, 4)).toEqual({ from: 1, to: 3 });
    expect(normalizeRange({ from: -5, to: 99 }, 4)).toEqual({ from: 0, to: 3 });
  });
});

describe('surbrillance mot par mot, mode pas à pas', () => {
  it('chaque mot s’allume puis laisse la place au suivant, jusqu’à la fin', () => {
    const clock = fakeClock();
    const reader = createReadAlong({ words: WORDS, clock });
    const seen = [reader.getState().index];
    reader.subscribe((s) => seen.at(-1) !== s.index && seen.push(s.index));
    expect(reader.getState().mode).toBe('steps');
    reader.play();
    const durations = stepDurations(WORDS, 1);
    for (const d of durations) clock.advance(d);
    expect(seen).toEqual([-1, 0, 1, 2, 3, -1]);
    expect(reader.getState()).toMatchObject({ playing: false, index: -1, repeats: 1 });
    expect(clock.pending()).toBe(0);
  });

  it('un mot cliqué est lu seul', () => {
    const clock = fakeClock();
    const reader = createReadAlong({ words: WORDS, clock });
    reader.playWord(2);
    expect(reader.getState()).toMatchObject({ playing: true, index: 2, range: { from: 2, to: 2 } });
    clock.advance(stepDurations(WORDS, 1)[2]);
    expect(reader.getState()).toMatchObject({ playing: false, index: -1 });
  });

  it('la vitesse 0,5× double la durée de chaque mot', () => {
    const clock = fakeClock();
    const reader = createReadAlong({ words: WORDS, clock, rate: 0.5 });
    reader.play();
    clock.advance(stepDurations(WORDS, 1)[0]);
    expect(reader.getState().index).toBe(0);
    clock.advance(stepDurations(WORDS, 1)[0]);
    expect(reader.getState().index).toBe(1);
  });

  it('arrêter coupe la minuterie et éteint la surbrillance', () => {
    const clock = fakeClock();
    const reader = createReadAlong({ words: WORDS, clock });
    reader.play();
    reader.stop();
    expect(reader.getState()).toMatchObject({ playing: false, index: -1 });
    expect(clock.pending()).toBe(0);
  });
});

describe('répétition en boucle et compteur', () => {
  it('un passage en boucle recommence et le compteur augmente à chaque tour', () => {
    const clock = fakeClock();
    const reader = createReadAlong({ words: WORDS, clock });
    reader.setLoop(true);
    reader.play({ from: 1, to: 2 });
    const [, d1, d2] = stepDurations(WORDS, 1);
    clock.advance(d1 + d2);
    expect(reader.getState()).toMatchObject({ playing: true, index: 1, repeats: 1 });
    clock.advance(d1 + d2);
    clock.advance(d1 + d2);
    expect(reader.getState().repeats).toBe(3);
  });

  it('un mot seul en boucle', () => {
    const clock = fakeClock();
    const reader = createReadAlong({ words: WORDS, clock });
    reader.setLoop(true);
    reader.playWord(0);
    clock.advance(stepDurations(WORDS, 1)[0] * 5);
    expect(reader.getState()).toMatchObject({ playing: true, index: 0, repeats: 5 });
  });

  it('le compteur n’est remis à zéro qu’à la demande', () => {
    const clock = fakeClock();
    const reader = createReadAlong({ words: WORDS, clock });
    reader.setLoop(true);
    reader.playWord(3);
    clock.advance(stepDurations(WORDS, 1)[3] * 2);
    reader.stop();
    reader.playWord(1); // changer de passage ne remet pas le compteur à zéro
    expect(reader.getState().repeats).toBe(2);
    reader.resetRepeats();
    expect(reader.getState().repeats).toBe(0);
  });

  it('couper la boucle : le passage en cours s’achève puis la lecture s’arrête', () => {
    const clock = fakeClock();
    const reader = createReadAlong({ words: WORDS, clock });
    reader.setLoop(true);
    reader.playWord(0);
    reader.setLoop(false);
    clock.advance(stepDurations(WORDS, 1)[0]);
    expect(reader.getState()).toMatchObject({ playing: false, repeats: 1 });
  });
});

describe('mode audio (audio du verset et minutage des mots)', () => {
  it('la surbrillance suit le temps de lecture', () => {
    const audio = fakeAudio();
    const reader = createReadAlong({ words: WORDS, timings: TIMINGS, audio });
    expect(reader.getState().mode).toBe('audio');
    const seen = [reader.getState().index];
    reader.subscribe((s) => seen.at(-1) !== s.index && seen.push(s.index));
    reader.play();
    expect(audio.playing).toBe(true);
    for (const t of [0.2, 0.9, 1.55, 1.7, 2.7, 3.5]) audio.tick(t);
    expect(seen).toEqual([-1, 0, 1, 2, 3, -1]);
    expect(audio.playing).toBe(false);
  });

  it('un mot cliqué : lecture depuis son début, arrêt à sa fin', () => {
    const audio = fakeAudio();
    const reader = createReadAlong({ words: WORDS, timings: TIMINGS, audio });
    reader.playWord(2);
    expect(audio.currentTime).toBe(1.6);
    audio.tick(2.0);
    expect(reader.getState().index).toBe(2);
    audio.tick(2.6);
    expect(reader.getState().playing).toBe(false);
    expect(audio.playing).toBe(false);
  });

  it('boucle : retour au début du passage et compteur', () => {
    const audio = fakeAudio();
    const reader = createReadAlong({ words: WORDS, timings: TIMINGS, audio });
    reader.setLoop(true);
    reader.play({ from: 1, to: 2 });
    audio.tick(2.6);
    expect(audio.currentTime).toBe(0.8);
    expect(reader.getState()).toMatchObject({ repeats: 1, playing: true, index: 1 });
  });

  it('la vitesse est appliquée à l’audio, sans changer la hauteur', () => {
    const audio = fakeAudio();
    const reader = createReadAlong({ words: WORDS, timings: TIMINGS, audio, rate: 0.75 });
    reader.play();
    expect(audio.playbackRate).toBe(0.75);
    expect(audio.preservesPitch).toBe(true);
    reader.setRate(0.5);
    expect(audio.playbackRate).toBe(0.5);
  });

  it('sans minutage, l’audio seul ne suffit pas : mode pas à pas', () => {
    const reader = createReadAlong({ words: WORDS, timings: null, audio: fakeAudio() });
    expect(reader.getState().mode).toBe('steps');
  });
});
