// Bouton « Écouter » pour la prononciation d'une lettre, d'un signe, d'un mot ou d'un verset.
// Les fichiers audio ne sont pas encore fournis (voir docs/audio.md) :
// le bouton reste désactivé tant que le fichier n'existe pas.
// v5 : bouton lecture / arrêt, vitesse réglable (0,5×, 0,75×, 1×, retenue dans la progression)
// et, pour un verset, lecture en boucle. Un seul son à la fois ; il s'arrête quand on change
// d'écran (stopAudio, appelé par main.js).

import { audioUrl } from '../content/alphabet.js';
import { addListening } from '../core/activity.js';
import { createPlayer, formatRate, getPlaybackRate, setPlaybackRate } from '../core/playback.js';
import { PLAYBACK_RATES } from '../core/progress.js';
import { getProgress, updateProgress } from '../store.js';
import { h } from './dom.js';

const player = createPlayer((url) => new Audio(url));

// v8 : temps d'écoute, ajouté au journal d'activité quand un son s'arrête.
let listeningSince = null;
player.subscribe(() => {
  if (player.isActive() && listeningSince === null) listeningSince = Date.now();
  if (!player.isActive() && listeningSince !== null) {
    const now = Date.now();
    const elapsed = now - listeningSince;
    listeningSince = null;
    updateProgress((p) => addListening(p, elapsed, now));
  }
});

/** Arrête le son en cours (changement d'écran). */
export function stopAudio() {
  player.stop();
}

/** Mises à jour des sélecteurs de vitesse affichés (retirées quand ils ont quitté la page). */
const rateRefreshers = new Set();

/**
 * Vérifie qu'un fichier audio existe vraiment. On contrôle le type de contenu,
 * car le serveur de développement renvoie la page HTML pour un fichier absent.
 * Une requête GET (et non HEAD) est utilisée pour que le service worker
 * puisse répondre depuis son cache, hors ligne.
 * @param {string} url
 */
export async function audioExists(url) {
  try {
    const response = await fetch(url);
    return response.ok && (response.headers.get('content-type') ?? '').startsWith('audio/');
  } catch {
    return false;
  }
}

/**
 * Indique si le fichier audio d'un élément existe (v6 : choix du mode des sons proches).
 * @param {{ audio: string }} entry
 */
export function hasAudio(entry) {
  return audioExists(audioUrl(entry));
}

/**
 * Sélecteur de vitesse : trois boutons, celui de la vitesse retenue est enfoncé.
 * v7 : exporté pour la lecture pas à pas, avec un rappel facultatif à chaque changement.
 * @param {(rate: number) => void} [onChange]
 */
export function rateSelector(onChange = null) {
  const buttons = PLAYBACK_RATES.map((rate) =>
    h(
      'button',
      {
        class: 'rate-option',
        type: 'button',
        'aria-label': `Vitesse ${formatRate(rate)}`,
        onclick: () => {
          updateProgress((p) => setPlaybackRate(p, rate));
          player.setRate(rate);
          for (const refresh of rateRefreshers) if (!refresh()) rateRefreshers.delete(refresh);
          onChange?.(rate);
        },
      },
      formatRate(rate),
    ),
  );
  const group = h(
    'div',
    { class: 'rate-selector', role: 'group', 'aria-label': 'Vitesse de lecture' },
    buttons,
  );
  const update = () => {
    const current = getPlaybackRate(getProgress());
    buttons.forEach((b, i) =>
      b.setAttribute('aria-pressed', String(PLAYBACK_RATES[i] === current)),
    );
  };
  update();
  // Renvoie false (et sera retiré) quand le sélecteur n'est plus affiché.
  rateRefreshers.add(() => group.isConnected && (update(), true));
  return group;
}

/**
 * @param {{ audio: string }} entry - tout élément de contenu ayant un champ `audio`
 * @param {{ loop?: boolean }} [options] - loop : proposer la lecture en boucle (versets)
 * @returns {HTMLElement}
 */
export function audioButton(entry, { loop: offerLoop = false } = {}) {
  const url = audioUrl(entry);
  const owner = {}; // identifie ce bouton auprès du lecteur
  const button = h(
    'button',
    { class: 'btn', type: 'button', disabled: true },
    'Audio bientôt disponible',
  );
  const container = h('div', { class: 'audio-controls' }, button);

  audioExists(url).then((available) => {
    if (!available) return;
    let looping = false;
    const loopButton =
      offerLoop &&
      h(
        'button',
        {
          class: 'rate-option loop-toggle',
          type: 'button',
          'aria-pressed': 'false',
          onclick: () => {
            looping = !looping;
            loopButton.setAttribute('aria-pressed', String(looping));
            if (player.isPlaying(owner)) player.setLoop(looping);
          },
        },
        '🔁 En boucle',
      );

    const render = () => {
      const playing = player.isPlaying(owner);
      button.textContent = playing ? '■ Arrêter' : '🔊 Écouter';
      button.setAttribute('aria-pressed', String(playing));
    };
    const unsubscribe = player.subscribe(() => {
      if (!container.isConnected) unsubscribe();
      else render();
    });

    button.disabled = false;
    button.addEventListener('click', async () => {
      if (player.isPlaying(owner)) {
        player.stop();
        return;
      }
      const ok = await player.play(url, {
        rate: getPlaybackRate(getProgress()),
        loop: looping,
        owner,
      });
      if (!ok) button.textContent = 'Lecture impossible';
    });
    render();
    container.append(h('div', { class: 'audio-options' }, rateSelector(), loopButton || null));
  });

  return container;
}
