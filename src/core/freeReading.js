// Lecture libre (v5) : versets marqués comme lus, sans exercice.
// La date est enregistrée dans `progress.versesRead`, sous l'identifiant du verset (« 1-2 »).
// Fonctions pures.

/**
 * @param {import('./progress.js').Progress} progress
 * @param {string} verseId
 * @returns {number | null} date (ms) à laquelle le verset a été marqué comme lu
 */
export function verseReadAt(progress, verseId) {
  return progress.versesRead?.[verseId] ?? null;
}

/**
 * Marque un verset comme lu (la date est mise à jour s'il l'était déjà).
 * @param {import('./progress.js').Progress} progress
 * @param {string} verseId
 * @param {number} now
 */
export function markVerseRead(progress, verseId, now) {
  return { ...progress, versesRead: { ...progress.versesRead, [verseId]: now } };
}

/**
 * Retire la marque « lu » d'un verset.
 * @param {import('./progress.js').Progress} progress
 * @param {string} verseId
 */
export function unmarkVerseRead(progress, verseId) {
  if (verseReadAt(progress, verseId) === null) return progress;
  const versesRead = { ...progress.versesRead };
  delete versesRead[verseId];
  return { ...progress, versesRead };
}

/**
 * Nombre de versets lus parmi ceux donnés.
 * @param {import('./progress.js').Progress} progress
 * @param {string[]} verseIds
 */
export function countVersesRead(progress, verseIds) {
  return verseIds.filter((id) => verseReadAt(progress, id) !== null).length;
}
