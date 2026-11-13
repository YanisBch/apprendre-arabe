// Enregistrement personnel (v7) : « ● Enregistrer » / « ■ Arrêter », réécoute de sa lecture,
// suppression. L'enregistrement reste sur l'appareil (IndexedDB) et n'est jamais envoyé.
// L'application ne note pas la prononciation : elle facilite seulement la comparaison.

import {
  MAX_RECORDING_MS,
  RECORDER_ERRORS,
  createRecordingStore,
  formatDuration,
  formatSize,
  indexedDbBackend,
  pickMimeType,
  recorderErrorMessage,
  recorderSupport,
} from '../core/recordings.js';
import { stopAudio } from './audioButton.js';
import { h } from './dom.js';

/** Magasin partagé, ouvert à la première utilisation. */
let store = null;
function getStore() {
  store ??= createRecordingStore(indexedDbBackend(window.indexedDB));
  return store;
}

/**
 * v8 : place occupée par tous les enregistrements (octets), ou null si IndexedDB est absent.
 * @returns {Promise<number | null>}
 */
export async function recordingsTotalSize() {
  if (!window.indexedDB) return null;
  try {
    return await getStore().totalSize();
  } catch {
    return null;
  }
}

/** @param {number} at */
const formatDate = (at) =>
  new Date(at).toLocaleString('fr-FR', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * Panneau d'enregistrement pour un verset (ou un mot).
 * @param {string} key - voir recordingKey()
 * @returns {{ element: HTMLElement, destroy: () => void }}
 */
export function recorderPanel(key) {
  const status = h('p', { class: 'muted', role: 'status', 'aria-live': 'polite' });
  const recordButton = h('button', { class: 'btn btn-record', type: 'button' }, '● Enregistrer');
  const playback = h('div', { class: 'recording-playback' });
  const element = h(
    'section',
    { class: 'card stack recorder', 'aria-labelledby': `rec-${key}` },
    h('h2', { id: `rec-${key}` }, 'Ma lecture'),
    h(
      'p',
      { class: 'muted' },
      'Enregistrez-vous, puis réécoutez-vous à côté du récitateur. L’enregistrement reste sur cet appareil : il n’est envoyé nulle part, et l’application ne note pas la prononciation.',
    ),
    recordButton,
    status,
    playback,
  );

  /** @type {{ recorder: MediaRecorder, stream: MediaStream, startedAt: number, timer: any, tick: any } | null} */
  let session = null;
  let objectUrl = null;
  let destroyed = false;

  const support = recorderSupport({
    isSecureContext: window.isSecureContext,
    mediaDevices: navigator.mediaDevices,
    MediaRecorder: window.MediaRecorder,
    indexedDB: window.indexedDB,
  });
  if (!support.ok) {
    recordButton.disabled = true;
    status.textContent = RECORDER_ERRORS[support.reason];
  }

  function releaseUrl() {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
  }

  async function showSaved() {
    releaseUrl();
    let record;
    try {
      record = support.ok ? await getStore().get(key) : undefined;
    } catch {
      record = undefined;
    }
    if (destroyed) return;
    if (!record) {
      playback.replaceChildren(
        h('p', { class: 'muted' }, 'Pas encore d’enregistrement pour ce verset.'),
      );
      return;
    }
    objectUrl = URL.createObjectURL(record.blob);
    playback.replaceChildren(
      h('audio', { controls: true, src: objectUrl, preload: 'metadata', class: 'my-recording' }),
      h(
        'p',
        { class: 'muted' },
        `Enregistré le ${formatDate(record.createdAt)} · ${formatDuration(record.durationMs)} · ${formatSize(record.size)}`,
      ),
      h(
        'button',
        {
          class: 'btn btn-danger',
          type: 'button',
          onclick: async () => {
            if (!window.confirm('Supprimer cet enregistrement ? Il ne pourra pas être récupéré.')) {
              return;
            }
            await getStore().remove(key);
            status.textContent = 'Enregistrement supprimé.';
            showSaved();
          },
        },
        'Supprimer l’enregistrement',
      ),
    );
  }

  function stopRecording() {
    if (!session) return;
    clearTimeout(session.timer);
    clearInterval(session.tick);
    if (session.recorder.state !== 'inactive') session.recorder.stop();
  }

  async function startRecording() {
    stopAudio(); // on n'enregistre pas le récitateur par-dessus sa propre voix
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      status.textContent = recorderErrorMessage(error);
      return;
    }
    if (destroyed) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const mimeType = pickMimeType((t) => MediaRecorder.isTypeSupported(t));
    let recorder;
    try {
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    } catch (error) {
      stream.getTracks().forEach((t) => t.stop());
      status.textContent = recorderErrorMessage(error);
      return;
    }
    const chunks = [];
    const startedAt = Date.now();
    recorder.addEventListener('dataavailable', (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    });
    recorder.addEventListener('stop', async () => {
      stream.getTracks().forEach((t) => t.stop()); // le voyant du micro s'éteint
      const durationMs = Date.now() - startedAt;
      session = null;
      recordButton.textContent = '● Enregistrer';
      recordButton.setAttribute('aria-pressed', 'false');
      if (destroyed) return;
      const blob = new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' });
      try {
        await getStore().save(key, blob, { mimeType: blob.type, durationMs, now: Date.now() });
        status.textContent = 'Enregistrement gardé sur cet appareil.';
      } catch (error) {
        status.textContent =
          blob.size === 0 ? 'Rien n’a été enregistré.' : recorderErrorMessage(error);
      }
      showSaved();
    });
    recorder.start();
    session = {
      recorder,
      stream,
      startedAt,
      timer: setTimeout(stopRecording, MAX_RECORDING_MS),
      tick: setInterval(() => {
        status.textContent = `Enregistrement en cours… ${formatDuration(Date.now() - startedAt)}`;
      }, 500),
    };
    recordButton.textContent = '■ Arrêter';
    recordButton.setAttribute('aria-pressed', 'true');
    status.textContent = 'Enregistrement en cours… 0:00';
  }

  recordButton.addEventListener('click', () => {
    if (session) stopRecording();
    else startRecording();
  });

  showSaved();

  return {
    element,
    destroy() {
      destroyed = true;
      if (session) {
        clearTimeout(session.timer);
        clearInterval(session.tick);
        if (session.recorder.state !== 'inactive') session.recorder.stop();
        session.stream.getTracks().forEach((t) => t.stop());
      }
      releaseUrl();
    },
  };
}
