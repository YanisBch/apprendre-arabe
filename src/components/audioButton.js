// Bouton « Écouter » pour la prononciation d'une lettre, d'un signe, d'un mot ou d'un verset.
// Les fichiers audio ne sont pas encore fournis (voir docs/audio.md) :
// le bouton reste désactivé tant que le fichier n'existe pas.

import { audioUrl } from '../content/alphabet.js';
import { h } from './dom.js';

/**
 * Vérifie qu'un fichier audio existe vraiment. On contrôle le type de contenu,
 * car le serveur de développement renvoie la page HTML pour un fichier absent.
 * Une requête GET (et non HEAD) est utilisée pour que le service worker
 * puisse répondre depuis son cache, hors ligne.
 * @param {string} url
 */
async function audioExists(url) {
  try {
    const response = await fetch(url);
    return response.ok && (response.headers.get('content-type') ?? '').startsWith('audio/');
  } catch {
    return false;
  }
}

/**
 * @param {{ audio: string }} letter - tout élément de contenu ayant un champ `audio`
 * @returns {HTMLButtonElement}
 */
export function audioButton(letter) {
  const url = audioUrl(letter);
  const button = h(
    'button',
    { class: 'btn', type: 'button', disabled: true },
    'Audio bientôt disponible',
  );

  audioExists(url).then((available) => {
    if (!available) return;
    button.disabled = false;
    button.textContent = '🔊 Écouter';
    button.addEventListener('click', () => {
      new Audio(url).play().catch(() => {
        button.textContent = 'Lecture impossible';
      });
    });
  });

  return button;
}
