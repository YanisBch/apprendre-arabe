// Journal d'activité (v8) : de quoi calculer des statistiques simples, sur l'appareil seulement.
//
// Pour chaque jour (date locale « AAAA-MM-JJ ») : nombre de mots lus (réponses sur un mot,
// tous exercices confondus), versets travaillés (identifiants) et temps d'écoute (ms).
// Il n'y a pas de suivi réseau : le journal est déduit des changements de la progression
// (`applyActivityDiff`, appelé à chaque enregistrement) et du temps de lecture audio.
// Les jours d'avant la v8 sont reconstitués à partir des dates déjà enregistrées
// (`initialActivity`) : c'est une estimation, car seule la dernière lecture de chaque mot
// était gardée (décision 70).
// v10 : chaque jour compte aussi les leçons terminées (`lessons`), pour la série de jours
// d'affilée (voir streak.js). Les jours d'avant la v10 en comptent 0.
// Fonctions pures : l'heure est passée en paramètre.

/** Nombre de jours gardés dans le journal. */
export const ACTIVITY_KEEP_DAYS = 400;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * @typedef {{ words: number, verses: string[], listeningMs: number, lessons: number }} DayActivity
 * @typedef {Record<string, DayActivity>} Activity
 */

/** @returns {DayActivity} */
const emptyDay = () => ({ words: 0, verses: [], listeningMs: 0, lessons: 0 });

/**
 * Date locale d'un instant, « AAAA-MM-JJ ».
 * @param {number} ms
 */
export function dayKey(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Lundi de la semaine d'un instant (date locale « AAAA-MM-JJ »).
 * @param {number} ms
 */
export function weekStartKey(ms) {
  const d = new Date(ms);
  const offset = (d.getDay() + 6) % 7; // lundi = 0
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset, 12).getTime());
}

/**
 * Ajoute de l'activité à un jour.
 * @param {Activity} activity
 * @param {string} day
 * @param {{ words?: number, verses?: string[], listeningMs?: number, lessons?: number }} add
 * @returns {Activity}
 */
function addToDay(activity, day, { words = 0, verses = [], listeningMs = 0, lessons = 0 }) {
  const current = activity[day] ?? emptyDay();
  return {
    ...activity,
    [day]: {
      words: current.words + words,
      verses: [...new Set([...current.verses, ...verses])],
      listeningMs: current.listeningMs + Math.max(0, Math.round(listeningMs)),
      lessons: (current.lessons ?? 0) + lessons,
    },
  };
}

/**
 * Retire les jours trop anciens.
 * @param {Activity} activity
 * @param {number} now
 */
export function pruneActivity(activity, now) {
  const limit = dayKey(now - ACTIVITY_KEEP_DAYS * DAY_MS);
  const entries = Object.entries(activity).filter(([day]) => day >= limit);
  return entries.length === Object.keys(activity).length ? activity : Object.fromEntries(entries);
}

/**
 * Identifiants dont la date de dernière réponse a changé entre deux états d'une collection.
 * @param {Record<string, { lastReviewedAt: number | null }>} before
 * @param {Record<string, { lastReviewedAt: number | null }>} after
 */
function reviewedIds(before = {}, after = {}) {
  return Object.entries(after)
    .filter(
      ([id, s]) => s.lastReviewedAt !== null && s.lastReviewedAt !== before[id]?.lastReviewedAt,
    )
    .map(([id]) => id);
}

/**
 * Met à jour le journal d'après ce qui a changé dans la progression : mots lus (réponse sur un
 * mot), versets travaillés (réponse sur un verset, ou verset marqué comme lu).
 * Renvoie `next` tel quel si rien ne change.
 * @param {any} prev
 * @param {any} next
 * @param {number} now
 */
export function applyActivityDiff(prev, next, now) {
  const words = reviewedIds(prev.words, next.words).length;
  const verses = [
    ...reviewedIds(prev.verses, next.verses),
    ...Object.entries(next.versesRead ?? {})
      .filter(([id, at]) => prev.versesRead?.[id] !== at)
      .map(([id]) => id),
  ];
  if (words === 0 && verses.length === 0) return next;
  const activity = addToDay(next.activity ?? {}, dayKey(now), { words, verses });
  return { ...next, activity: pruneActivity(activity, now) };
}

/**
 * Ajoute du temps d'écoute (audio d'un récitateur, ou lecture pas à pas).
 * @param {any} progress
 * @param {number} ms
 * @param {number} now - fin de l'écoute
 */
export function addListening(progress, ms, now) {
  if (!(ms >= 1000)) return progress; // moins d'une seconde : ignoré
  const activity = addToDay(progress.activity ?? {}, dayKey(now), { listeningMs: ms });
  return { ...progress, activity: pruneActivity(activity, now) };
}

/**
 * v10 : ajoute une leçon terminée au jour en cours.
 * @param {any} progress
 * @param {number} now - fin de la leçon
 */
export function addLesson(progress, now) {
  const activity = addToDay(progress.activity ?? {}, dayKey(now), { lessons: 1 });
  return { ...progress, activity: pruneActivity(activity, now) };
}

/**
 * v10 : journal d'avant la v10, complété par le nombre de leçons de chaque jour (0).
 * @param {Activity} activity
 * @returns {Activity}
 */
export function withLessonCounts(activity = {}) {
  return Object.fromEntries(
    Object.entries(activity).map(([day, d]) => [day, { ...d, lessons: d.lessons ?? 0 }]),
  );
}

/**
 * v10 : indique si chaque jour du journal porte son nombre de leçons terminées.
 * @param {unknown} activity
 */
export function hasLessonCounts(activity) {
  return (
    isValidActivity(activity) &&
    Object.values(/** @type {Activity} */ (activity)).every(
      (d) => Number.isInteger(d.lessons) && d.lessons >= 0,
    )
  );
}

/**
 * Journal de départ, reconstitué à partir des dates d'une progression d'avant la v8 :
 * dernière réponse de chaque mot, versets marqués comme lus.
 * @param {any} data
 * @returns {Activity}
 */
export function initialActivity(data) {
  /** @type {Activity} */
  let activity = {};
  for (const state of Object.values(data.words ?? {})) {
    if (typeof state.lastReviewedAt === 'number') {
      activity = addToDay(activity, dayKey(state.lastReviewedAt), { words: 1 });
    }
  }
  for (const [id, at] of Object.entries(data.versesRead ?? {})) {
    activity = addToDay(activity, dayKey(at), { verses: [id] });
  }
  // v10 : ce journal sert à la migration v7 → v8, dont le résultat ne doit pas changer ; le
  // nombre de leçons est ajouté ensuite, par la migration v9 → v10.
  return Object.fromEntries(
    Object.entries(activity).map(([day, { words, verses, listeningMs }]) => [
      day,
      { words, verses, listeningMs },
    ]),
  );
}

/**
 * Statistiques des dernières semaines, de la plus récente à la plus ancienne.
 * @param {Activity} activity
 * @param {number} now
 * @param {number} [weeks]
 * @returns {Array<{ weekStart: string, words: number, verses: number, listeningMs: number,
 *   activeDays: number }>}
 */
export function weeklyStats(activity, now, weeks = 8) {
  const result = [];
  for (let i = 0; i < weeks; i += 1) {
    const weekStart = weekStartKey(now - i * 7 * DAY_MS);
    const days = Object.entries(activity).filter(
      ([day]) => weekStartKey(dayToMs(day)) === weekStart,
    );
    result.push({
      weekStart,
      words: days.reduce((n, [, d]) => n + d.words, 0),
      verses: new Set(days.flatMap(([, d]) => d.verses)).size,
      listeningMs: days.reduce((n, [, d]) => n + d.listeningMs, 0),
      activeDays: days.filter(([, d]) => d.words > 0 || d.verses.length > 0 || d.listeningMs > 0)
        .length,
    });
  }
  return result;
}

/**
 * Totaux depuis le début du journal.
 * @param {Activity} activity
 */
export function totalStats(activity) {
  const days = Object.values(activity);
  return {
    words: days.reduce((n, d) => n + d.words, 0),
    verses: new Set(days.flatMap((d) => d.verses)).size,
    listeningMs: days.reduce((n, d) => n + d.listeningMs, 0),
    activeDays: days.length,
  };
}

/** Midi local du jour « AAAA-MM-JJ » (évite les décalages d'heure d'été). @param {string} day */
function dayToMs(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12).getTime();
}

/**
 * Indique si un journal a la forme attendue.
 * @param {unknown} activity
 */
export function isValidActivity(activity) {
  if (typeof activity !== 'object' || activity === null || Array.isArray(activity)) return false;
  return Object.entries(activity).every(
    ([day, d]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(day) &&
      typeof d === 'object' &&
      d !== null &&
      Number.isInteger(d.words) &&
      d.words >= 0 &&
      Array.isArray(d.verses) &&
      d.verses.every((v) => typeof v === 'string') &&
      typeof d.listeningMs === 'number' &&
      d.listeningMs >= 0,
  );
}

/**
 * Durée lisible : « 0 min », « 12 min », « 1 h 05 ».
 * @param {number} ms
 */
export function formatListening(ms) {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}
