// Carnet de révision (v8) : les mots et les versets à relire, avec la date de la dernière
// lecture et la prochaine échéance, selon la répétition espacée existante.
// Les mots viennent de la collection « words » (exercices de lecture) ; les versets de la
// collection « verses » (« Bien lu » / « À revoir » après une lecture, mode mémorisation) et
// de la lecture libre (`versesRead`).
// v8 : les notes de prononciation (sur une lettre ou un mot) font remonter les mots
// concernés en priorité dans les exercices de lecture (`notedWordIds`).
// Fonctions pures.

import { itemKey } from './mistakes.js';
import { recordItemAnswer } from './progress.js';

/**
 * @typedef {object} NotebookEntry
 * @property {'word' | 'verse'} kind
 * @property {string} id
 * @property {number | null} lastReadAt
 * @property {number} dueAt
 * @property {number} level
 * @property {boolean} hasNote
 */

/**
 * Mots à revoir en priorité : ceux qui portent une note, et ceux qui contiennent une lettre
 * qui porte une note (un son que l'apprenant confond).
 * @param {any} progress
 * @param {Array<{ id: string, segments: Array<{ letterId: string }> }>} words
 * @returns {string[]}
 */
export function notedWordIds(progress, words) {
  const notes = progress.notes ?? {};
  const notedLetters = new Set(
    Object.keys(notes)
      .filter((k) => k.startsWith('letters:'))
      .map((k) => k.slice('letters:'.length)),
  );
  return words
    .filter(
      (w) => notes[itemKey('words', w.id)] || w.segments.some((s) => notedLetters.has(s.letterId)),
    )
    .map((w) => w.id);
}

/**
 * Entrées du carnet.
 * @param {any} progress
 * @param {{ wordIds: string[], verseIds: string[] }} content - ce qui existe encore
 * @param {number} now
 * @returns {{ due: NotebookEntry[], upcoming: NotebookEntry[] }}
 */
export function buildNotebook(progress, { wordIds, verseIds }, now) {
  const notes = progress.notes ?? {};
  /** @type {NotebookEntry[]} */
  const entries = [];
  for (const [id, s] of Object.entries(progress.words ?? {})) {
    if (!wordIds.includes(id)) continue;
    entries.push({
      kind: 'word',
      id,
      lastReadAt: s.lastReviewedAt,
      dueAt: s.dueAt,
      level: s.level,
      hasNote: Boolean(notes[itemKey('words', id)]),
    });
  }
  for (const id of verseIds) {
    const s = progress.verses?.[id];
    const readAt = progress.versesRead?.[id] ?? null;
    if (!s && readAt === null) continue;
    const last = Math.max(s?.lastReviewedAt ?? -Infinity, readAt ?? -Infinity);
    entries.push({
      kind: 'verse',
      id,
      lastReadAt: Number.isFinite(last) ? last : null,
      // Verset lu en lecture libre mais jamais évalué : à relire tout de suite.
      dueAt: s ? s.dueAt : readAt,
      level: s ? s.level : 0,
      hasNote: false,
    });
  }
  const due = entries
    .filter((e) => e.dueAt <= now)
    .sort(
      (a, b) =>
        Number(b.hasNote) - Number(a.hasNote) ||
        a.level - b.level ||
        a.dueAt - b.dueAt ||
        a.id.localeCompare(b.id),
    );
  const upcoming = entries
    .filter((e) => e.dueAt > now)
    .sort((a, b) => a.dueAt - b.dueAt || a.id.localeCompare(b.id));
  return { due, upcoming };
}

/**
 * Enregistre une relecture de verset : « Bien lu » (true) ou « À revoir » (false).
 * @param {any} progress
 * @param {string} verseId
 * @param {boolean} ok
 * @param {number} now
 */
export function recordVerseReading(progress, verseId, ok, now) {
  return recordItemAnswer(progress, 'verses', verseId, ok, now);
}
