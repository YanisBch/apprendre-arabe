// Vérification du contenu (v5) : une entrée (lettre, signe, mot, règle, exemple, verset…)
// est « vérifiée » quand son champ `validation.status` vaut « validé ». Ce champ existe déjà
// sur toutes les entrées depuis la v3 (`{ status, reviewedBy, date }`) : la v5 ne le modifie
// pas, elle affiche une mention « non vérifié » sur toutes les entrées qui ne le sont pas,
// y compris celles qui n'auraient pas de champ `validation` du tout.

/** Valeur de `validation.status` d'une entrée vérifiée. */
export const VERIFIED_STATUS = 'validé';

/** Texte de la mention, et explication donnée au survol et aux lecteurs d'écran. */
export const UNVERIFIED_MENTION = Object.freeze({
  label: 'non vérifié',
  title: 'Contenu pas encore relu et validé par un enseignant.',
});

/**
 * @typedef {{ validation?: { status?: string, reviewedBy?: string | null,
 *   date?: string | null } | null }} Verifiable
 */

/**
 * Indique si une entrée a été vérifiée.
 * @param {Verifiable | null | undefined} entry
 */
export function isVerified(entry) {
  return entry?.validation?.status === VERIFIED_STATUS;
}

/**
 * Mention à afficher sur une entrée : `null` si elle est vérifiée.
 * @param {Verifiable | null | undefined} entry
 * @returns {typeof UNVERIFIED_MENTION | null}
 */
export function verificationMention(entry) {
  return isVerified(entry) ? null : UNVERIFIED_MENTION;
}
