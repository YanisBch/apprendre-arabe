// Série de jours d'affilée (v10) : nombre de jours consécutifs avec au moins une leçon terminée.
//
// Elle se lit dans le journal d'activité (`activity[jour].lessons`, voir activity.js) : rien
// d'autre n'est enregistré, la série est toujours recalculée.
//   - Une leçon terminée dans la journée suffit ; en faire plusieurs ne compte pas double.
//   - Tant que la leçon du jour n'est pas faite, la série d'hier reste affichée : elle n'est
//     perdue qu'après une journée entière sans leçon.
//   - Les jours sont des dates locales, et on recule d'un jour de calendrier à la fois (pas de
//     24 heures) : un changement d'heure ne casse pas la série.
// Ce n'est qu'un encouragement : la mesure principale reste la maîtrise (décision 78).
// Fonctions pures : l'heure est passée en paramètre.

import { addLesson, dayKey } from './activity.js';

/**
 * Jour de calendrier précédent (date locale « AAAA-MM-JJ »).
 * @param {string} day
 */
export function previousDay(day) {
  const [y, m, d] = day.split('-').map(Number);
  // Midi : loin des heures où l'on change d'heure.
  return dayKey(new Date(y, m - 1, d - 1, 12).getTime());
}

/**
 * Série en cours.
 * @param {import('./activity.js').Activity} activity
 * @param {number} now
 * @returns {{ days: number, doneToday: boolean }}
 *   days : jours d'affilée (0 si la série est perdue) ; doneToday : leçon du jour déjà faite
 */
export function currentStreak(activity = {}, now) {
  const done = (day) => (activity[day]?.lessons ?? 0) >= 1;
  const today = dayKey(now);
  const doneToday = done(today);
  let day = doneToday ? today : previousDay(today);
  let days = 0;
  while (done(day)) {
    days += 1;
    day = previousDay(day);
  }
  return { days, doneToday };
}

/**
 * Enregistre une leçon terminée (une de plus dans le journal du jour).
 * @param {import('./progress.js').Progress} progress
 * @param {number} now
 * @returns {import('./progress.js').Progress}
 */
export function recordLessonDone(progress, now) {
  return addLesson(progress, now);
}

/**
 * Libellé de la série, après « Série : » : « 1 jour », « 3 jours d'affilée ».
 * @param {number} days
 */
export function formatStreak(days) {
  if (days <= 0) return 'pas encore commencée';
  return days === 1 ? '1 jour' : `${days} jours d’affilée`;
}
