// Accès au contenu de l'alphabet (src/data/alphabet.json).
// Les écrans passent par ce module plutôt que de lire le JSON directement,
// ce qui permettra plus tard de changer la source du contenu sans toucher aux vues.

import alphabet from '../data/alphabet.json';

/** @typedef {typeof alphabet.letters[number]} Letter */

/** Les 28 lettres, dans l'ordre alphabétique. */
export const letters = alphabet.letters;

/** Identifiants de toutes les lettres. */
export const letterIds = letters.map((l) => l.id);

/** Libellés français des positions. */
export const FORM_LABELS = {
  isolated: 'Isolée',
  initial: 'Initiale',
  medial: 'Médiane',
  final: 'Finale',
};

/**
 * @param {string} id
 * @returns {Letter | undefined}
 */
export function getLetter(id) {
  return letters.find((l) => l.id === id);
}

/**
 * Lettres précédente et suivante dans l'ordre alphabétique.
 * @param {string} id
 */
export function getNeighbors(id) {
  const index = letters.findIndex((l) => l.id === id);
  return {
    previous: index > 0 ? letters[index - 1] : null,
    next: index >= 0 && index < letters.length - 1 ? letters[index + 1] : null,
  };
}

/**
 * Chemin complet d'un fichier audio, compatible avec un déploiement en sous-dossier.
 * @param {{ audio: string }} letter - tout élément de contenu ayant un champ `audio`
 */
export function audioUrl(letter) {
  return `${import.meta.env.BASE_URL}${letter.audio}`;
}
