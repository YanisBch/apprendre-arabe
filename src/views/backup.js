// Écran « Sauvegarde » (v5) : exporter la progression dans un fichier JSON, ou la remplacer
// par celle d'un fichier exporté. L'import demande toujours une confirmation, après avoir
// montré ce que contient le fichier. Un fichier refusé ne change rien.
// v8 : format de fichier 2, messages d'erreur qui nomment la partie abîmée, place occupée dans
// le navigateur (avec suppression des copies de sécurité) et date du dernier enregistrement.

import { h, replace } from '../components/dom.js';
import { recordingsTotalSize } from '../components/recorder.js';
import {
  EXPORT_CONTENTS,
  exportFileName,
  parseImportDetailed,
  serializeExport,
  summarizeAll,
} from '../core/backup.js';
import { formatSize } from '../core/recordings.js';
import { describeCopy, formatChars, listAppEntries, safetyCopies } from '../core/storageQuota.js';
import { computeStorageStatus } from '../components/storageAlert.js';
import { IMPORT_BACKUP_KEY } from '../core/storage.js';
import { navigate } from '../router.js';
import { getLastSavedAt, getProgress, replaceProgress } from '../store.js';

/** Libellés des chiffres clés d'une progression. */
const SUMMARY_LABELS = [
  ['letters', 'lettres découvertes'],
  ['harakat', 'harakāt découvertes'],
  ['words', 'mots découverts'],
  ['grammar', 'règles commencées'],
  ['mistakes', 'éléments à revoir'],
  ['notes', 'notes personnelles'],
  ['versesRead', 'versets lus'],
  // v8
  ['verses', 'versets au carnet de révision'],
  ['irab', 'exercices d’iʿrāb commencés'],
  ['meaning', 'sens de mots et de versets commencés'],
  ['activityDays', 'jours au journal d’activité'],
];

/**
 * Tableau comparant la progression actuelle et celle du fichier.
 * @param {ReturnType<typeof summarizeAll>} current
 * @param {ReturnType<typeof summarizeAll>} imported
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

/** v8 : place occupée dans le navigateur, copies de sécurité et enregistrements. */
function storageSection() {
  const body = h('div', { class: 'stack' }, h('p', { class: 'muted' }, 'Calcul en cours…'));

  async function render() {
    const status = await computeStorageStatus();
    let entries;
    try {
      entries = listAppEntries(window.localStorage);
    } catch {
      entries = [];
    }
    const copies = safetyCopies(entries);
    const recordings = await recordingsTotalSize();
    const used = entries.reduce((n, e) => n + e.chars, 0);
    replace(
      body,
      h(
        'div',
        {
          class: 'progress-bar',
          role: 'img',
          'aria-label': `Stockage utilisé : ${status.percent} %`,
        },
        h('span', { style: `width: ${Math.max(1, status.percent)}%` }),
      ),
      h(
        'p',
        null,
        `${status.percent} % utilisés. Progression et copies : ${formatChars(used)}.`,
        recordings !== null &&
          (recordings === 0
            ? ' Aucun enregistrement audio.'
            : ` Enregistrements audio : ${formatSize(recordings)}.`),
      ),
      status.reason && h('p', { class: 'notice', role: 'status' }, status.reason),
      copies.length > 0 && [
        h('p', null, 'Copies de sécurité gardées dans le navigateur :'),
        h(
          'ul',
          null,
          copies.map((c) => h('li', null, `${describeCopy(c.key)} (${formatChars(c.chars)})`)),
        ),
        h(
          'button',
          {
            class: 'btn btn-danger',
            type: 'button',
            onclick: () => {
              const ok = window.confirm(
                `Supprimer ${copies.length} copie(s) de sécurité ? Elles ne pourront pas être récupérées. Exportez d’abord votre progression si vous voulez la garder.`,
              );
              if (!ok) return;
              copies.forEach((c) => window.localStorage.removeItem(c.key));
              render();
            },
          },
          'Supprimer les copies de sécurité',
        ),
      ],
    );
  }
  render();
  return h(
    'section',
    { class: 'card stack', 'aria-labelledby': 'storage-title' },
    h('h2', { id: 'storage-title' }, 'Place occupée'),
    body,
  );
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
      h(
        'p',
        null,
        `Fichier « ${fileName} »${exported}, format de fichier ${result.formatVersion}, progression v${result.fromVersion}.`,
      ),
      result.fromVersion < getProgress().version &&
        h(
          'p',
          { class: 'muted' },
          'Il vient d’une ancienne version : il sera mis au format actuel.',
        ),
      comparisonTable(summarizeAll(getProgress()), summarizeAll(result.progress)),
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
      const result = parseImportDetailed(await file.text());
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
      // v8 : ce que contient le fichier, et la sauvegarde automatique.
      h(
        'details',
        null,
        h('summary', null, 'Que contient le fichier ?'),
        h(
          'ul',
          null,
          EXPORT_CONTENTS.map((c) => h('li', null, c)),
        ),
        h(
          'p',
          { class: 'muted' },
          'Non inclus : vos enregistrements audio, qui restent sur cet appareil.',
        ),
      ),
      h(
        'p',
        { class: 'muted' },
        getLastSavedAt()
          ? `Enregistrement automatique dans ce navigateur à chaque réponse. Dernier enregistrement : ${new Date(getLastSavedAt()).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.`
          : 'Attention : la progression ne peut pas être enregistrée dans ce navigateur.',
      ),
    ),
    storageSection(),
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
