// Écran « Pratiquer » (v10) : les modes secondaires, rangés par usage, chacun avec une phrase
// qui dit à quoi il sert. Ils ne sont plus proposés sur l'accueil (le parcours et « Continuer »
// suffisent pour avancer), mais restent tous accessibles ici, aux mêmes adresses qu'avant.
// Les règles de déblocage sont celles d'unlocks.js (décisions 23 et 36), inchangées.
// Fonction pure.

import { MIN_WORDS_FOR_DICTATION, canDictate, canReadWords } from './unlocks.js';

/**
 * @typedef {object} PracticeEntry
 * @property {string} href
 * @property {string} label
 * @property {string} description - à quoi sert ce mode
 * @property {string | null} [lockedReason] - si renseigné, le mode est encore fermé
 * @typedef {{ id: string, title: string, entries: PracticeEntry[] }} PracticeGroup
 */

/**
 * @param {import('./progress.js').Progress} progress
 * @param {object} [options]
 * @param {number} [options.toReview] - nombre d'éléments ratés récemment
 * @returns {PracticeGroup[]}
 */
export function practiceGroups(progress, { toReview = 0 } = {}) {
  const readingLocked = canReadWords(progress)
    ? null
    : 'Se débloque quand vous avez découvert la fatḥa, la ḍamma, la kasra et le sukūn.';
  const dictationLocked =
    readingLocked ??
    (canDictate(progress)
      ? null
      : `Se débloque quand vous avez lu au moins ${MIN_WORDS_FOR_DICTATION} mots.`);
  return [
    {
      id: 'reviser',
      title: 'Réviser',
      entries: [
        {
          href: '#/revoir',
          label: toReview > 0 ? `Revoir les erreurs (${toReview})` : 'Revoir les erreurs',
          description:
            'Reprendre les lettres, signes et mots ratés récemment, jusqu’à deux bonnes réponses d’affilée.',
        },
        {
          href: '#/carnet',
          label: 'Carnet de révision',
          description:
            'Voir les mots et les versets à relire aujourd’hui, et leur prochaine échéance.',
        },
      ],
    },
    {
      id: 'lire',
      title: 'Lire et écouter',
      entries: [
        {
          href: '#/lecture/fatiha',
          label: 'Al-Fātiḥa',
          description:
            'Lire les premiers versets mot à mot, avec la translittération et une note sur chaque mot.',
        },
        {
          href: '#/lecture/libre',
          label: 'Lecture libre',
          description:
            'Lire un verset en grand, sans aide, à votre rythme, puis le marquer comme lu.',
        },
        {
          href: '#/lecture/ecouter',
          label: 'Écouter et répéter',
          description:
            'Suivre un verset mot après mot, le répéter en boucle, vous enregistrer et le mémoriser.',
        },
      ],
    },
    {
      id: 'entrainer',
      title: 'S’entraîner',
      entries: [
        {
          href: '#/lecture/dictee',
          label: 'Dictée visuelle',
          description:
            'Reconstituer un mot à partir de ses lettres vocalisées, pour vérifier que vous savez l’écrire.',
          lockedReason: dictationLocked,
        },
        {
          href: '#/lecture/guidee',
          label: 'Lecture guidée',
          description: 'Décomposer un mot lettre par lettre, puis le lire d’un trait.',
          lockedReason: readingLocked,
        },
      ],
    },
    {
      id: 'modules',
      title: 'Tous les exercices',
      entries: [
        {
          href: '#/alphabet',
          label: 'Alphabet',
          description:
            'Les fiches des 28 lettres, la reconnaissance, l’association, la hamza, les lettres solaires et lunaires, les sons proches.',
        },
        {
          href: '#/harakat',
          label: 'Harakāt',
          description:
            'Les fiches des signes, la reconnaissance, les voyelles longues, la dictée des voyelles, les erreurs fréquentes.',
        },
        {
          href: '#/lecture',
          label: 'Lecture',
          description:
            'La liste des mots avec leur état de maîtrise, et tous les exercices de lecture.',
        },
        {
          href: '#/grammaire',
          label: 'Grammaire',
          description:
            'Les règles expliquées une à une, et leurs exercices : application, identification, pause, iʿrāb.',
        },
      ],
    },
  ];
}
