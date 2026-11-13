// Lecture pas à pas d'un verset (v7) : le mot en cours est mis en surbrillance, puis le
// suivant ; un mot ou un passage court peut être lu seul, en boucle, avec un compteur de
// répétitions.
//
// Deux modes :
//   - « audio » : l'audio du verset existe et chaque mot a son minutage (`words[].timing`,
//     en secondes). Le mot en surbrillance suit le temps de lecture ;
//   - « pas à pas » : sans audio ou sans minutage (cas actuel, aucun fichier n'est fourni),
//     la surbrillance avance seule à un rythme réglable, proportionnel à la longueur du mot.
// Dans les deux cas, la vitesse choisie (0,5×, 0,75×, 1×) s'applique.
//
// La logique est sans DOM : l'élément audio et l'horloge sont passés en paramètres, ce qui
// permet de tout tester avec des faux.

/** Durée de base d'une lettre en mode pas à pas, à vitesse 1× (décision 62, à valider). */
export const STEP_MS_PER_LETTER = 280;

/** Durée minimale d'un mot en mode pas à pas, à vitesse 1×. */
export const STEP_MIN_MS = 700;

/** Lettres arabes (y compris l'alif de liaison ٱ et l'alif suscrit ٰ, compté comme ā). */
const LETTER = /[\u0621-\u064A\u0671]|\u0670/gu;

/**
 * @typedef {{ start: number, end: number }} Timing - en secondes, dans l'audio du verset
 * @typedef {{ from: number, to: number }} Range - indices des mots, bornes comprises
 */

/**
 * Indique si tous les mots ont un minutage valide (croissant, sans chevauchement).
 * @param {Array<{ timing?: Timing | null }>} words
 */
export function isTimingComplete(words) {
  if (words.length === 0) return false;
  return words.every((w, i) => {
    const t = w.timing;
    if (!t || !(Number.isFinite(t.start) && Number.isFinite(t.end)) || t.start < 0) return false;
    if (t.end <= t.start) return false;
    return i === 0 || t.start >= words[i - 1].timing.end;
  });
}

/**
 * Mot en cours à un instant donné de l'audio : le dernier mot commencé, tant que le dernier
 * mot n'est pas fini. -1 avant le premier mot ou après la fin du dernier.
 * @param {Timing[]} timings
 * @param {number} time - en secondes
 */
export function wordIndexAt(timings, time) {
  if (timings.length === 0 || time < timings[0].start || time >= timings.at(-1).end) return -1;
  let index = 0;
  for (let i = 0; i < timings.length; i += 1) if (timings[i].start <= time) index = i;
  return index;
}

/**
 * Durée de chaque mot en mode pas à pas, à la vitesse donnée.
 * @param {string[]} words - texte de chaque mot
 * @param {number} rate - 0,5, 0,75 ou 1
 */
export function stepDurations(words, rate = 1) {
  return words.map((word) => {
    const letters = word.match(LETTER)?.length ?? 0;
    return Math.round(Math.max(STEP_MIN_MS, letters * STEP_MS_PER_LETTER) / rate);
  });
}

/**
 * Passage valide (bornes dans le verset, dans l'ordre).
 * @param {Partial<Range> | null | undefined} range
 * @param {number} count - nombre de mots
 * @returns {Range}
 */
export function normalizeRange(range, count) {
  const clamp = (n, fallback) =>
    Number.isInteger(n) ? Math.min(Math.max(n, 0), count - 1) : fallback;
  const from = clamp(range?.from, 0);
  const to = clamp(range?.to, count - 1);
  return from <= to ? { from, to } : { from: to, to: from };
}

/**
 * @typedef {object} AudioLike
 * @property {number} currentTime
 * @property {number} playbackRate
 * @property {boolean} [preservesPitch]
 * @property {() => Promise<void>} play
 * @property {() => void} pause
 * @property {(type: string, listener: () => void) => void} addEventListener
 *
 * @typedef {object} Clock
 * @property {(fn: () => void, ms: number) => unknown} setTimeout
 * @property {(id: unknown) => void} clearTimeout
 *
 * @typedef {object} ReadAlongState
 * @property {'audio' | 'steps'} mode
 * @property {boolean} playing
 * @property {number} index - mot en surbrillance (-1 : aucun)
 * @property {Range} range - passage lu
 * @property {boolean} loop
 * @property {number} repeats - nombre de passages lus en entier depuis la remise à zéro
 * @property {number} rate
 */

/**
 * Lecteur pas à pas d'un verset.
 * @param {object} options
 * @param {string[]} options.words - texte de chaque mot (pour les durées du mode pas à pas)
 * @param {Timing[] | null} [options.timings] - minutages : mode « audio » s'ils sont fournis
 *   avec `audio`
 * @param {AudioLike | null} [options.audio] - audio du verset
 * @param {Clock} [options.clock]
 * @param {number} [options.rate]
 */
export function createReadAlong({
  words,
  timings = null,
  audio = null,
  clock = globalThis,
  rate: initialRate = 1,
}) {
  const count = words.length;
  const mode = audio && timings && timings.length === count ? 'audio' : 'steps';
  /** @type {ReadAlongState} */
  let state = {
    mode,
    playing: false,
    index: -1,
    range: { from: 0, to: count - 1 },
    loop: false,
    repeats: 0,
    rate: initialRate,
  };
  /** @type {Set<(state: ReadAlongState) => void>} */
  const listeners = new Set();
  let timer = null;

  const set = (patch) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener(state));
  };

  const clearTimer = () => {
    if (timer !== null) clock.clearTimeout(timer);
    timer = null;
  };

  /** Fin du passage : on recommence (boucle) ou on s'arrête. */
  function onRangeEnd() {
    if (state.loop) {
      set({ repeats: state.repeats + 1 });
      startAt(state.range.from);
    } else {
      stopPlayback({ repeats: state.repeats + 1 });
    }
  }

  // ---------- Mode pas à pas ----------

  function scheduleStep(index) {
    clearTimer();
    set({ index });
    const duration = stepDurations([words[index]], state.rate)[0];
    timer = clock.setTimeout(() => {
      timer = null;
      if (!state.playing) return;
      if (index >= state.range.to) onRangeEnd();
      else scheduleStep(index + 1);
    }, duration);
  }

  // ---------- Mode audio ----------

  if (mode === 'audio') {
    audio.addEventListener('timeupdate', () => {
      if (!state.playing) return;
      const time = audio.currentTime;
      if (time >= timings[state.range.to].end) {
        onRangeEnd();
        return;
      }
      const index = wordIndexAt(timings, time);
      if (index !== -1 && index !== state.index) set({ index });
    });
    audio.addEventListener('ended', () => {
      if (state.playing) onRangeEnd();
    });
  }

  function startAt(index) {
    if (mode === 'audio') {
      audio.playbackRate = state.rate;
      audio.preservesPitch = true;
      audio.currentTime = timings[index].start;
      set({ index });
      audio.play().catch(() => stopPlayback());
    } else {
      scheduleStep(index);
    }
  }

  function stopPlayback(patch = {}) {
    clearTimer();
    if (mode === 'audio') audio.pause();
    set({ playing: false, index: -1, ...patch });
  }

  return {
    /** @returns {ReadAlongState} */
    getState: () => state,

    /**
     * Lit un passage (par défaut, tout le verset), depuis son premier mot.
     * @param {Partial<Range>} [range]
     */
    play(range) {
      if (count === 0) return;
      const normalized = normalizeRange(range, count);
      set({ playing: true, range: normalized });
      startAt(normalized.from);
    },

    /** Lit un seul mot (en boucle si la boucle est activée). @param {number} index */
    playWord(index) {
      this.play({ from: index, to: index });
    },

    /** Arrête la lecture. */
    stop() {
      if (state.playing) stopPlayback();
    },

    /** Lecture ou arrêt, sur le passage en cours. */
    toggle() {
      if (state.playing) this.stop();
      else this.play(state.range);
    },

    /** @param {boolean} loop */
    setLoop(loop) {
      set({ loop: Boolean(loop) });
    },

    /** Remet le compteur de répétitions à zéro. */
    resetRepeats() {
      set({ repeats: 0 });
    },

    /** Change la vitesse, y compris pendant la lecture. @param {number} rate */
    setRate(rate) {
      set({ rate });
      if (mode === 'audio') audio.playbackRate = rate;
    },

    /** @param {(state: ReadAlongState) => void} listener @returns {() => void} */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    /** Arrête tout (en quittant l'écran). */
    destroy() {
      clearTimer();
      if (mode === 'audio') audio.pause();
      listeners.clear();
    },
  };
}
