// Écran « Sauvegarde » (v5) : exporter la progression dans un fichier JSON, ou la remplacer
// par celle d'un fichier exporté. L'import demande toujours une confirmation, après avoir
// montré ce que contient le fichier. Un fichier refusé ne change rien.

import { h, replace } from '../components/dom.js';
import { exportFileName, parseImport, serializeExport, summarizeProgress } from '../core/backup.js';
import { IMPORT_BACKUP_KEY } from '../core/storage.js';
import { navigate } from '../router.js';
import { getProgress, replaceProgress } from '../store.js';

/** Libellés des chiffres clés d'une progression. */
const SUMMARY_LABELS = [
  ['letters', 'lettres découvertes'],
  ['harakat', 'harakāt découvertes'],
  ['words', 'mots découverts'],
  ['grammar', 'règles commencées'],
  ['mistakes', 'éléments à revoir'],
  ['notes', 'notes personnelles'],
  ['versesRead', 'versets lus'],
];

/**
 * Tableau comparant la progression actuelle et celle du fichier.
 * @param {ReturnType<typeof summarizeProgress>} current
 * @param {ReturnType<typeof summarizeProgress>} imported
 */
function comparisonTable(current, imported) {
  return h(
    'table',
    { class: 'compare-table' },
    h(
      'thead',
      null,
      h(
        'tr',
        null,
        h('th', { scope: 'col' }, ''),
        h('th', { scope: 'col' }, 'Actuelle'),
        h('th', { scope: 'col' }, 'Fichier'),
      ),
    ),
    h(
      'tbody',
      null,
      SUMMARY_LABELS.map(([key, label]) =>
        h(
          'tr',
          null,
          h('th', { scope: 'row' }, label),
          h('td', null, String(current[key])),
          h('td', null, String(imported[key])),
        ),
      ),
    ),
  );
}

/** Télécharge la progression actuelle. */
function downloadProgress() {
  const now = Date.now();
  const blob = new Blob([serializeExport(getProgress(), now)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = h('a', { href: url, download: exportFileName(now) });
  document.body.append(link);
  link.click();
  link.remove();
  // Laisse au navigateur le temps de lancer le téléchargement avant de libérer le fichier.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** @type {import('../router.js').View} */
export function backupView(container) {
  const importArea = h('div', { class: 'stack', 'aria-live': 'polite' });

  /** @param {string} message */
  function showError(message) {
    replace(
      importArea,
      h('p', { class: 'notice', role: 'alert' }, `⚠️ ${message} Rien n’a été modifié.`),
    );
  }

  /** @param {import('../core/backup.js').ImportSuccess} result */
  function askConfirmation(result, fileName) {
    const exported = result.exportedAt
      ? ` exporté le ${new Date(result.exportedAt).toLocaleDateString('fr-FR')}`
      : '';
    replace(
      importArea,
      h('p', null, `Fichier « ${fileName} »${exported}, format v${result.fromVersion}.`),
      result.fromVersion < getProgress().version &&
        h(
          'p',
          { class: 'muted' },
          'Il vient d’une ancienne version : il sera mis au format actuel.',
        ),
      comparisonTable(summarizeProgress(getProgress()), summarizeProgress(result.progress)),
      h(
        'p',
        { class: 'notice', role: 'note' },
        'Votre progression actuelle sera remplacée par celle du fichier. Une copie en est gardée dans le navigateur.',
      ),
      h(
        'div',
        { class: 'stack' },
        h(
          'button',
          {
            class: 'btn btn-danger',
            type: 'button',
            onclick: () => {
              if (replaceProgress(result.progress)) {
                replace(
                  importArea,
                  h(
                    'p',
                    { class: 'feedback', dataset: { result: 'correct' }, role: 'status' },
                    '✓ Progression importée.',
                  ),
                  h('a', { class: 'btn btn-primary', href: '#/' }, 'Retour à l’accueil'),
                );
              } else {
                showError('L’enregistrement a échoué (stockage plein ou indisponible).');
              }
            },
          },
          'Remplacer ma progression',
        ),
        h(
          'button',
          { class: 'btn', type: 'button', onclick: () => replace(importArea) },
          'Annuler',
        ),
      ),
    );
  }

  const fileInput = h('input', {
    id: 'import-file',
    type: 'file',
    accept: '.json,application/json',
    class: 'visually-hidden file-input',
    onchange: async (event) => {
      const file = event.target.files?.[0];
      event.target.value = ''; // permet de rechoisir le même fichier
      if (!file) return;
      const result = parseImport(await file.text());
      if (result.ok) askConfirmation(result, file.name);
      else showError(result.error);
    },
  });

  replace(
    container,
    h(
      'section',
      { class: 'card stack', 'aria-labelledby': 'backup-title' },
      h('h1', { id: 'backup-title' }, 'Sauvegarde'),
      h(
        'p',
        null,
        'Votre progression est enregistrée dans ce navigateur seulement. Exportez-la dans un fichier pour la garder en lieu sûr ou la reprendre sur un autre appareil.',
      ),
      h(
        'button',
        { class: 'btn btn-primary', type: 'button', onclick: downloadProgress },
        'Exporter ma progression',
      ),
    ),
    h(
      'section',
      { class: 'card stack', 'aria-labelledby': 'import-title' },
      h('h2', { id: 'import-title' }, 'Importer un fichier'),
      h(
        'p',
        { class: 'muted' },
        'Fichier JSON exporté depuis cette application. Rien n’est remplacé avant votre confirmation.',
      ),
      // Le champ, masqué mais atteignable au clavier, précède son libellé stylé en bouton.
      fileInput,
      h('label', { class: 'btn', for: 'import-file' }, 'Choisir un fichier…'),
      importArea,
    ),
    h(
      'p',
      { class: 'muted' },
      `Copie faite avant le dernier import : clé « ${IMPORT_BACKUP_KEY} » du localStorage.`,
    ),
    h(
      'button',
      { class: 'btn', type: 'button', onclick: () => navigate('/') },
      'Retour à l’accueil',
    ),
  );
}
