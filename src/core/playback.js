// Écoute (v5) : vitesse de lecture retenue dans la progression, lecture en boucle, et un
// lecteur unique (un seul son à la fois, arrêté quand on change d'écran).
// Sans DOM : l'élément audio est fabriqué par une fonction passée en paramètre, ce qui
// permet de tester avec un faux élément.

import { DEFAULT_PREFERENCES, PLAYBACK_RATES } from './progress.js';

/**
 * Vitesse enregistrée, ou 1 si elle est absente ou inconnue.
 * @param {import('./progress.js').Progress} progress
 */
export function getPlaybackRate(progress) {
  const rate = progress.preferences?.playbackRate;
  return PLAYBACK_RATES.includes(rate) ? rate : DEFAULT_PREFERENCES.playbackRate;
}

/**
 * Enregistre la vitesse choisie (une vitesse inconnue est ignorée).
 * @param {import('./progress.js').Progress} progress
 * @param {number} rate
 * @returns {import('./progress.js').Progress}
 */
export function setPlaybackRate(progress, rate) {
  if (!PLAYBACK_RATES.includes(rate) || getPlaybackRate(progress) === rate) return progress;
  return {
    ...progress,
    preferences: { ...DEFAULT_PREFERENCES, ...progress.preferences, playbackRate: rate },
  };
}

/**
 * Libellé d'une vitesse, à la française : « 0,75× ».
 * @param {number} rate
 */
export function formatRate(rate) {
  return `${String(rate).replace('.', ',')}×`;
}

/**
 * @typedef {object} AudioLike
 * @property {number} playbackRate
 * @property {number} defaultPlaybackRate
 * @property {boolean} preservesPitch
 * @property {boolean} loop
 * @property {number} currentTime
 * @property {() => Promise<void>} play
 * @property {() => void} pause
 * @property {(type: string, listener: () => void) => void} addEventListener
 */

/**
 * Applique la vitesse (sans changer la hauteur de la voix) et la lecture en boucle.
 * @param {AudioLike} audio
 * @param {{ rate: number, loop: boolean }} settings
 */
export function applyPlaybackSettings(audio, { rate, loop }) {
  audio.defaultPlaybackRate = rate;
  audio.playbackRate = rate;
  audio.preservesPitch = true;
  audio.loop = loop;
}

/**
 * Lecteur unique : lancer un son arrête le précédent.
 * @param {(url: string) => AudioLike} createAudio
 */
export function createPlayer(createAudio) {
  /** @type {{ audio: AudioLike, url: string, owner: unknown } | null} */
  let current = null;
  /** @type {Set<() => void>} */
  const listeners = new Set();
  const notify = () => listeners.forEach((listener) => listener());

  function stop() {
    if (!current) return;
    current.audio.pause();
    current.audio.currentTime = 0;
    current = null;
    notify();
  }

  return {
    /**
     * Lance un son. `owner` identifie le bouton qui l'a lancé (pour son affichage).
     * Renvoie false si la lecture a échoué.
     * @param {string} url
     * @param {{ rate: number, loop: boolean, owner?: unknown }} settings
     */
    async play(url, { rate, loop, owner = null }) {
      stop();
      const audio = createAudio(url);
      applyPlaybackSettings(audio, { rate, loop });
      const entry = { audio, url, owner };
      current = entry;
      audio.addEventListener('ended', () => {
        if (current === entry && !audio.loop) {
          current = null;
          notify();
        }
      });
      notify();
      try {
        await audio.play();
        return true;
      } catch {
        if (current === entry) {
          current = null;
          notify();
        }
        return false;
      }
    },
    stop,
    /** Change la vitesse du son en cours, s'il y en a un. */
    setRate(rate) {
      if (current) applyPlaybackSettings(current.audio, { rate, loop: current.audio.loop });
    },
    /** Active ou coupe la boucle du son en cours, s'il y en a un. */
    setLoop(loop) {
      if (current) current.audio.loop = loop;
    },
    /** Indique si le son lancé par `owner` est en cours. */
    isPlaying(owner) {
      return current !== null && current.owner === owner;
    },
    /** v8 : indique si un son est en cours (quel qu'il soit), pour le temps d'écoute. */
    isActive() {
      return current !== null;
    },
    /** @param {() => void} listener @returns {() => void} pour se désabonner */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
