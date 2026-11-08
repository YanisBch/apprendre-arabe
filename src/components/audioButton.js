// Bouton « Écouter » pour la prononciation d'une lettre.
// Les fichiers audio ne sont pas encore fournis (voir docs/audio.md) :
// le bouton reste désactivé tant que le fichier n'existe pas.

import { audioUrl } from '../alphabet.js';
import { h } from './dom.js';

/**
 * Vérifie qu'un fichier audio existe vraiment. On contrôle le type de contenu,
 * car le serveur de développement renvoie la page HTML pour un fichier absent.
 * @param {string} url
 */
async function audioExists(url) {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return response.ok && (response.headers.get('content-type') ?? '').startsWith('audio/');
  } catch {
    return false;
  }
}

/**
 * @param {import('../alphabet.js').Letter} letter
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
