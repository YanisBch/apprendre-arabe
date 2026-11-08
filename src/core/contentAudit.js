// Audit du contenu pédagogique avant publication :
//   1. tout élément sans licence, ou dont la licence n'est pas « validée » ;
//   2. tout texte coranique encore « à valider ».
// Logique pure : le script scripts/check-content.mjs lui fournit les données.

/** Statut attendu d'une licence vérifiée. */
export const LICENCE_VALIDATED = 'validée';

/** Statut attendu d'un texte vérifié. */
export const TEXT_VALIDATED = 'validé';

/**
 * @typedef {object} Dataset
 * @property {string} file - chemin du fichier (pour le rapport)
 * @property {Array<{ id: string, entry: any }>} entries
 * @property {boolean} [quranic] - tous les éléments sont du texte coranique
 * @property {{ name: string, status: string }} [defaultLicence] - licence déclarée au niveau du fichier
 */

/**
 * Indique si un élément contient du texte coranique.
 * @param {any} entry
 * @param {boolean} quranicFile
 */
export function isQuranic(entry, quranicFile = false) {
  return quranicFile || Boolean(entry.quran);
}

/**
 * Audite un ensemble de fichiers de contenu.
 * @param {Dataset[]} datasets
 */
export function auditContent(datasets) {
  const files = datasets.map(({ file, entries, quranic = false, defaultLicence = null }) => {
    const withoutLicence = [];
    const licencePending = [];
    const quranPending = [];
    for (const { id, entry } of entries) {
      const licence = entry.licence ?? defaultLicence;
      if (!licence) withoutLicence.push(id);
      else if (licence.status !== LICENCE_VALIDATED) licencePending.push(id);
      if (isQuranic(entry, quranic) && entry.validation?.status !== TEXT_VALIDATED) {
        quranPending.push(id);
      }
    }
    return { file, total: entries.length, withoutLicence, licencePending, quranPending };
  });
  const sum = (key) => files.reduce((total, f) => total + f[key].length, 0);
  const totals = {
    entries: files.reduce((total, f) => total + f.total, 0),
    withoutLicence: sum('withoutLicence'),
    licencePending: sum('licencePending'),
    quranPending: sum('quranPending'),
  };
  return {
    files,
    totals,
    ok: totals.withoutLicence + totals.licencePending + totals.quranPending === 0,
  };
}

/**
 * Met en forme le rapport en texte (français).
 * @param {ReturnType<typeof auditContent>} report
 * @param {object} [options]
 * @param {number} [options.maxIds] - nombre maximal d'identifiants listés par ligne
 */
export function formatReport(report, { maxIds = 12 } = {}) {
  const list = (ids) =>
    ids.length <= maxIds
      ? ids.join(', ')
      : `${ids.slice(0, maxIds).join(', ')}… (+${ids.length - maxIds})`;
  const lines = ['Vérification du contenu pédagogique', ''];
  for (const f of report.files) {
    lines.push(`${f.file} (${f.total} éléments)`);
    if (f.withoutLicence.length)
      lines.push(`  ✗ sans licence : ${f.withoutLicence.length} — ${list(f.withoutLicence)}`);
    if (f.licencePending.length)
      lines.push(
        `  ✗ licence non validée : ${f.licencePending.length} — ${list(f.licencePending)}`,
      );
    if (f.quranPending.length)
      lines.push(
        `  ⚠ texte coranique à valider : ${f.quranPending.length} — ${list(f.quranPending)}`,
      );
    if (!f.withoutLicence.length && !f.licencePending.length && !f.quranPending.length)
      lines.push('  ✓ rien à signaler');
  }
  const t = report.totals;
  lines.push(
    '',
    `Total : ${t.entries} éléments · ${t.withoutLicence} sans licence · ${t.licencePending} licence(s) non validée(s) · ${t.quranPending} texte(s) coranique(s) à valider`,
    report.ok ? '✓ Prêt pour la publication.' : '✗ Contenu non prêt pour la publication.',
  );
  return lines.join('\n');
}
