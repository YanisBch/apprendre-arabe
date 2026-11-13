// Enregistrements personnels (v7) : l'apprenant s'enregistre au micro et réécoute sa lecture
// à côté du récitateur. L'application ne note pas la prononciation.
//
// Les enregistrements restent sur l'appareil : ils sont rangés dans IndexedDB (le
// localStorage est trop petit pour du son) et ne sont jamais envoyés ailleurs. Ils ne font
// pas partie de la progression ni de son export JSON (décision 63, à valider).
// Un seul enregistrement par verset (ou par mot) : un nouvel enregistrement remplace l'ancien.
//
// Le stockage passe par une petite interface (`RecordingBackend`) : IndexedDB dans le
// navigateur, une version en mémoire dans les tests.

/** Nom de la base IndexedDB et de son magasin. */
export const RECORDINGS_DB = 'apprendre-arabe-enregistrements';
export const RECORDINGS_STORE = 'recordings';

/** Durée maximale d'un enregistrement (au-delà, il s'arrête tout seul). */
export const MAX_RECORDING_MS = 3 * 60 * 1000;

/** Formats essayés dans l'ordre (Chrome et Firefox : webm/opus ; Safari : mp4). */
export const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
];

/**
 * @typedef {object} Recording
 * @property {string} key - ex. « verse:1-2 » ou « word:1-2:3 »
 * @property {Blob} blob
 * @property {string} mimeType
 * @property {number} durationMs
 * @property {number} size - en octets
 * @property {number} createdAt
 *
 * @typedef {object} RecordingBackend
 * @property {(key: string) => Promise<Recording | undefined>} get
 * @property {(record: Recording) => Promise<void>} put
 * @property {(key: string) => Promise<void>} delete
 * @property {() => Promise<Recording[]>} all
 */

/**
 * Clé d'un enregistrement.
 * @param {'verse' | 'word'} kind
 * @param {string} id - identifiant du verset (« 1-2 ») ou du mot (« 1-2:3 »)
 */
export function recordingKey(kind, id) {
  return `${kind}:${id}`;
}

/**
 * Premier format accepté par le navigateur, ou chaîne vide (le navigateur choisit).
 * @param {(type: string) => boolean} isTypeSupported
 */
export function pickMimeType(isTypeSupported) {
  return PREFERRED_MIME_TYPES.find((type) => isTypeSupported(type)) ?? '';
}

/** Messages affichés quand le micro n'est pas utilisable. */
export const RECORDER_ERRORS = {
  insecure:
    'Le micro n’est disponible qu’en connexion sécurisée (https) ou sur cet ordinateur (localhost). Sur un téléphone, lancez le serveur avec « npm run dev:https ».',
  unsupported: 'Ce navigateur ne permet pas d’enregistrer le son.',
  denied:
    'L’accès au micro a été refusé. Autorisez-le dans les réglages du navigateur pour ce site, puis réessayez.',
  noDevice: 'Aucun micro n’a été trouvé sur cet appareil.',
  storage:
    'L’enregistrement n’a pas pu être gardé sur l’appareil (stockage plein ou indisponible).',
  other: 'L’enregistrement n’a pas pu démarrer.',
};

/**
 * Indique si l'enregistrement est possible, et sinon pourquoi.
 * @param {{ isSecureContext?: boolean, mediaDevices?: { getUserMedia?: Function },
 *   MediaRecorder?: unknown, indexedDB?: unknown }} env
 * @returns {{ ok: true } | { ok: false, reason: keyof typeof RECORDER_ERRORS }}
 */
export function recorderSupport(env) {
  if (env.isSecureContext === false) return { ok: false, reason: 'insecure' };
  if (typeof env.mediaDevices?.getUserMedia !== 'function' || !env.MediaRecorder) {
    return { ok: false, reason: 'unsupported' };
  }
  if (!env.indexedDB) return { ok: false, reason: 'storage' };
  return { ok: true };
}

/**
 * Message correspondant à une erreur de getUserMedia ou de MediaRecorder.
 * @param {unknown} error
 */
export function recorderErrorMessage(error) {
  const name = /** @type {{ name?: string }} */ (error)?.name;
  if (name === 'NotAllowedError' || name === 'SecurityError') return RECORDER_ERRORS.denied;
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return RECORDER_ERRORS.noDevice;
  if (name === 'QuotaExceededError') return RECORDER_ERRORS.storage;
  return RECORDER_ERRORS.other;
}

/**
 * Magasin des enregistrements.
 * @param {RecordingBackend} backend
 */
export function createRecordingStore(backend) {
  return {
    /**
     * Garde un enregistrement (remplace le précédent de la même clé).
     * @param {string} key
     * @param {Blob} blob
     * @param {{ mimeType?: string, durationMs: number, now: number }} info
     * @returns {Promise<Recording>}
     */
    async save(key, blob, { mimeType = blob.type, durationMs, now }) {
      if (blob.size === 0) throw new Error('Enregistrement vide');
      const record = {
        key,
        blob,
        mimeType: mimeType || 'audio/webm',
        durationMs: Math.max(0, Math.round(durationMs)),
        size: blob.size,
        createdAt: now,
      };
      await backend.put(record);
      return record;
    },
    /** @param {string} key */
    get: (key) => backend.get(key),
    /** @param {string} key */
    remove: (key) => backend.delete(key),
    /** Tous les enregistrements, du plus récent au plus ancien. */
    async list() {
      return (await backend.all()).sort((a, b) => b.createdAt - a.createdAt);
    },
    /** Place occupée par tous les enregistrements, en octets. */
    async totalSize() {
      return (await backend.all()).reduce((total, r) => total + r.size, 0);
    },
  };
}

/**
 * Stockage en mémoire (tests).
 * @returns {RecordingBackend & { data: Map<string, Recording> }}
 */
export function memoryBackend() {
  const data = new Map();
  return {
    data,
    get: async (key) => data.get(key),
    put: async (record) => void data.set(record.key, record),
    delete: async (key) => void data.delete(key),
    all: async () => [...data.values()],
  };
}

/**
 * Stockage IndexedDB (navigateur). La base est ouverte à la première utilisation.
 * @param {IDBFactory} indexedDB
 * @returns {RecordingBackend}
 */
export function indexedDbBackend(indexedDB) {
  /** @type {Promise<IDBDatabase> | null} */
  let opening = null;
  const open = () =>
    (opening ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(RECORDINGS_DB, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(RECORDINGS_STORE, { keyPath: 'key' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        opening = null;
        reject(request.error);
      };
    }));

  /**
   * @param {IDBTransactionMode} mode
   * @param {(store: IDBObjectStore) => IDBRequest} action
   */
  const run = async (mode, action) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(RECORDINGS_STORE, mode);
      const request = action(tx.objectStore(RECORDINGS_STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  };

  return {
    get: (key) => run('readonly', (store) => store.get(key)),
    put: async (record) => void (await run('readwrite', (store) => store.put(record))),
    delete: async (key) => void (await run('readwrite', (store) => store.delete(key))),
    all: () => run('readonly', (store) => store.getAll()),
  };
}

/**
 * Taille lisible : « 48 ko », « 1,2 Mo ».
 * @param {number} bytes
 */
export function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

/**
 * Durée lisible : « 0:07 », « 1:32 ».
 * @param {number} ms
 */
export function formatDuration(ms) {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
