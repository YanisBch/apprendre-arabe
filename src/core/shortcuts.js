// Raccourcis clavier (v8), sur ordinateur, pour les écrans de lecture de versets.
//   Espace : lecture ou pause · → ou N : verset suivant · ← ou P : verset précédent ·
//   R : répétition (boucle) activée ou coupée.
// Les flèches suivent l'ordre des numéros de versets, comme les boutons « Verset suivant » de
// l'écran (décision 75, à valider). Un raccourci est ignoré pendant la saisie d'un texte, sur un
// bouton ou un lien qui a le focus (Espace l'activerait déjà), ou avec une touche Ctrl, Alt ou ⌘.
// Logique pure : l'événement est décrit par un simple objet.

/** Raccourcis, pour l'aide affichée à l'écran. */
export const SHORTCUTS = [
  { keys: ['Espace'], action: 'toggle', label: 'Lecture ou pause' },
  { keys: ['→', 'N'], action: 'next', label: 'Verset suivant' },
  { keys: ['←', 'P'], action: 'previous', label: 'Verset précédent' },
  { keys: ['R'], action: 'repeat', label: 'Répétition en boucle (activer ou couper)' },
];

const KEY_ACTIONS = {
  ' ': 'toggle',
  Spacebar: 'toggle',
  ArrowRight: 'next',
  n: 'next',
  N: 'next',
  ArrowLeft: 'previous',
  p: 'previous',
  P: 'previous',
  r: 'repeat',
  R: 'repeat',
};

/** Éléments où la touche a déjà un sens (saisie, bouton, lien, liste…). */
const INTERACTIVE = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A', 'SUMMARY', 'AUDIO']);

/**
 * Action correspondant à une touche, ou null.
 * @param {{ key: string, ctrlKey?: boolean, altKey?: boolean, metaKey?: boolean,
 *   repeat?: boolean, target?: { tagName?: string, isContentEditable?: boolean } | null }} event
 * @returns {'toggle' | 'next' | 'previous' | 'repeat' | null}
 */
export function shortcutAction(event) {
  if (event.ctrlKey || event.altKey || event.metaKey) return null;
  const tag = event.target?.tagName?.toUpperCase();
  if (event.target?.isContentEditable) return null;
  const action = KEY_ACTIONS[event.key] ?? null;
  if (!action) return null;
  if (tag && INTERACTIVE.has(tag)) {
    // Sur un bouton ou un lien, seules les flèches et les lettres restent des raccourcis.
    if (action === 'toggle' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return null;
  }
  if (event.repeat) return null; // touche maintenue : une seule fois
  return action;
}

/**
 * Branche les raccourcis sur le document. Renvoie la fonction qui les retire.
 * @param {Partial<Record<'toggle' | 'next' | 'previous' | 'repeat', () => void>>} handlers
 * @param {Pick<Document, 'addEventListener' | 'removeEventListener'>} [doc]
 */
export function bindShortcuts(handlers, doc = document) {
  /** @param {KeyboardEvent} event */
  const listener = (event) => {
    const action = shortcutAction(event);
    if (!action || !handlers[action]) return;
    event.preventDefault(); // Espace ne fait pas défiler la page
    handlers[action]();
  };
  doc.addEventListener('keydown', listener);
  return () => doc.removeEventListener('keydown', listener);
}
