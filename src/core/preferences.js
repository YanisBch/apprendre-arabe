// Préférences de confort (v8) : thème (système, clair, sombre) et taille du texte arabe.
// Elles sont rangées dans `progress.preferences` (donc enregistrées et exportées avec la
// progression), à côté de la vitesse de lecture (v5). Elles sont facultatives : une
// progression qui ne les a pas utilise les valeurs par défaut, sans migration.
// Fonctions pures, sauf `applyPreferences`, qui modifie le document.

/** Thèmes proposés, avec leur libellé. */
export const THEMES = {
  system: 'Comme l’appareil',
  light: 'Clair',
  dark: 'Sombre',
};

/** Tailles du texte arabe (facteur appliqué à la taille normale). */
export const ARABIC_SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.75];

export const DEFAULT_THEME = 'system';
export const DEFAULT_ARABIC_SCALE = 1;

/** @param {any} progress @returns {keyof typeof THEMES} */
export function getTheme(progress) {
  const theme = progress.preferences?.theme;
  return Object.hasOwn(THEMES, theme) ? theme : DEFAULT_THEME;
}

/** @param {any} progress @returns {number} */
export function getArabicScale(progress) {
  const scale = progress.preferences?.arabicScale;
  return ARABIC_SCALES.includes(scale) ? scale : DEFAULT_ARABIC_SCALE;
}

/**
 * @param {any} progress
 * @param {string} theme - un thème inconnu est ignoré
 */
export function setTheme(progress, theme) {
  if (!Object.hasOwn(THEMES, theme) || getTheme(progress) === theme) return progress;
  return { ...progress, preferences: { ...progress.preferences, theme } };
}

/**
 * @param {any} progress
 * @param {number} scale - une taille inconnue est ignorée
 */
export function setArabicScale(progress, scale) {
  if (!ARABIC_SCALES.includes(scale) || getArabicScale(progress) === scale) return progress;
  return { ...progress, preferences: { ...progress.preferences, arabicScale: scale } };
}

/**
 * Taille suivante (+1) ou précédente (-1), sans dépasser les bornes.
 * @param {any} progress
 * @param {1 | -1} direction
 */
export function stepArabicScale(progress, direction) {
  const index = ARABIC_SCALES.indexOf(getArabicScale(progress));
  const next = ARABIC_SCALES[Math.min(ARABIC_SCALES.length - 1, Math.max(0, index + direction))];
  return setArabicScale(progress, next);
}

/** Libellé d'une taille : « 115 % ». @param {number} scale */
export function formatScale(scale) {
  return `${Math.round(scale * 100)} %`;
}

/**
 * Applique les préférences au document : attribut `data-theme` sur <html> (absent pour
 * « comme l'appareil ») et variable CSS `--arabic-scale`.
 * @param {any} progress
 * @param {Document} [doc]
 */
export function applyPreferences(progress, doc = document) {
  const root = doc.documentElement;
  const theme = getTheme(progress);
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
  root.style.setProperty('--arabic-scale', String(getArabicScale(progress)));
}
