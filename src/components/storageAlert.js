// Bandeau d'alerte du stockage (v8) : affiché en haut de chaque écran quand le stockage du
// navigateur est presque plein, ou quand un enregistrement a échoué, avec un lien vers
// l'export. Il peut être masqué pour la session ; il revient si la situation s'aggrave.

import { listAppEntries, storageStatus } from '../core/storageQuota.js';
import { isPersistent, onSave } from '../store.js';
import { h } from './dom.js';

/** Clé (sessionStorage) du niveau masqué par l'utilisateur. */
const DISMISSED_KEY = 'apprendre-arabe:alerte-stockage-masquee';
const LEVELS = { ok: 0, warning: 1, critical: 2 };

/** État actuel du stockage (localStorage + estimation globale du navigateur). */
export async function computeStorageStatus() {
  let usedChars = 0;
  try {
    usedChars = listAppEntries(window.localStorage).reduce((n, e) => n + e.chars, 0);
  } catch {
    // localStorage indisponible : l'échec d'enregistrement suffira à alerter.
  }
  let estimate;
  try {
    estimate = (await navigator.storage?.estimate?.()) ?? null;
  } catch {
    estimate = null;
  }
  return storageStatus({ usedChars, estimate, saveFailed: !isPersistent() });
}

function dismissedLevel() {
  try {
    return Number(window.sessionStorage.getItem(DISMISSED_KEY) ?? -1);
  } catch {
    return -1;
  }
}

/**
 * Installe le bandeau dans un emplacement fixe de la page.
 * @param {HTMLElement} slot
 * @returns {() => void} à appeler pour recalculer (changement d'écran)
 */
export function mountStorageAlert(slot) {
  let timer = null;

  async function refresh() {
    const status = await computeStorageStatus();
    const level = LEVELS[status.level];
    if (level === 0 || level <= dismissedLevel()) {
      slot.replaceChildren();
      return;
    }
    slot.replaceChildren(
      h(
        'div',
        { class: `storage-alert storage-alert-${status.level}`, role: 'alert' },
        h('p', null, `⚠️ ${status.reason}`),
        h(
          'p',
          null,
          'Exportez votre progression dans un fichier pour ne rien perdre, puis libérez de la place depuis l’écran Sauvegarde.',
        ),
        h(
          'div',
          { class: 'row wrap' },
          h('a', { class: 'btn btn-primary', href: '#/sauvegarde' }, 'Exporter maintenant'),
          h(
            'button',
            {
              class: 'btn',
              type: 'button',
              onclick: () => {
                try {
                  window.sessionStorage.setItem(DISMISSED_KEY, String(level));
                } catch {
                  // sans sessionStorage, le bandeau reviendra au prochain écran
                }
                slot.replaceChildren();
              },
            },
            'Masquer',
          ),
        ),
      ),
    );
  }

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 300);
  };
  onSave(schedule);
  refresh();
  return schedule;
}
