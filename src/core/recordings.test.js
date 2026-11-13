// Enregistrements personnels (v7) : stockage sur l'appareil, remplacement, suppression,
// choix du format et messages d'erreur.
import { describe, expect, it } from 'vitest';
import {
  RECORDER_ERRORS,
  createRecordingStore,
  formatDuration,
  formatSize,
  memoryBackend,
  pickMimeType,
  recorderErrorMessage,
  recorderSupport,
  recordingKey,
} from './recordings.js';

const NOW = 1_800_000_000_000;
const blob = (size, type = 'audio/webm') => new Blob([new Uint8Array(size)], { type });

describe('stockage des enregistrements', () => {
  it('garde un enregistrement par clé, et le relit', async () => {
    const store = createRecordingStore(memoryBackend());
    const key = recordingKey('verse', '1-2');
    expect(key).toBe('verse:1-2');
    const saved = await store.save(key, blob(2048), { durationMs: 3200.4, now: NOW });
    expect(saved).toMatchObject({ key, size: 2048, durationMs: 3200, mimeType: 'audio/webm' });
    expect(await store.get(key)).toEqual(saved);
  });

  it('un nouvel enregistrement remplace l’ancien', async () => {
    const backend = memoryBackend();
    const store = createRecordingStore(backend);
    await store.save('verse:1-1', blob(10), { durationMs: 1000, now: NOW });
    await store.save('verse:1-1', blob(20), { durationMs: 2000, now: NOW + 1 });
    expect(backend.data.size).toBe(1);
    expect((await store.get('verse:1-1')).size).toBe(20);
  });

  it('supprime un enregistrement, sans toucher aux autres', async () => {
    const store = createRecordingStore(memoryBackend());
    await store.save('verse:1-1', blob(10), { durationMs: 1, now: NOW });
    await store.save('verse:1-2', blob(10), { durationMs: 1, now: NOW });
    await store.remove('verse:1-1');
    expect(await store.get('verse:1-1')).toBeUndefined();
    expect(await store.get('verse:1-2')).toBeDefined();
  });

  it('liste du plus récent au plus ancien, et calcule la place occupée', async () => {
    const store = createRecordingStore(memoryBackend());
    await store.save('verse:1-1', blob(100), { durationMs: 1, now: NOW });
    await store.save('verse:1-3', blob(300), { durationMs: 1, now: NOW + 2 });
    await store.save('word:1-2:1', blob(50), { durationMs: 1, now: NOW + 1 });
    expect((await store.list()).map((r) => r.key)).toEqual([
      'verse:1-3',
      'word:1-2:1',
      'verse:1-1',
    ]);
    expect(await store.totalSize()).toBe(450);
  });

  it('refuse un enregistrement vide', async () => {
    const store = createRecordingStore(memoryBackend());
    await expect(store.save('verse:1-1', blob(0), { durationMs: 0, now: NOW })).rejects.toThrow();
  });
});

describe('micro et format', () => {
  it('choisit le premier format accepté (webm, sinon mp4 pour Safari)', () => {
    expect(pickMimeType(() => true)).toBe('audio/webm;codecs=opus');
    expect(pickMimeType((t) => t === 'audio/mp4')).toBe('audio/mp4');
    expect(pickMimeType(() => false)).toBe('');
  });

  it('explique pourquoi l’enregistrement est impossible', () => {
    const ok = {
      isSecureContext: true,
      mediaDevices: { getUserMedia: () => {} },
      MediaRecorder: class {},
      indexedDB: {},
    };
    expect(recorderSupport(ok)).toEqual({ ok: true });
    expect(recorderSupport({ ...ok, isSecureContext: false })).toEqual({
      ok: false,
      reason: 'insecure',
    });
    expect(recorderSupport({ ...ok, MediaRecorder: undefined })).toEqual({
      ok: false,
      reason: 'unsupported',
    });
    expect(recorderSupport({ ...ok, mediaDevices: undefined }).ok).toBe(false);
    expect(recorderSupport({ ...ok, indexedDB: undefined })).toEqual({
      ok: false,
      reason: 'storage',
    });
  });

  it('traduit les erreurs du navigateur en messages clairs', () => {
    expect(recorderErrorMessage({ name: 'NotAllowedError' })).toBe(RECORDER_ERRORS.denied);
    expect(recorderErrorMessage({ name: 'NotFoundError' })).toBe(RECORDER_ERRORS.noDevice);
    expect(recorderErrorMessage({ name: 'QuotaExceededError' })).toBe(RECORDER_ERRORS.storage);
    expect(recorderErrorMessage(new Error('?'))).toBe(RECORDER_ERRORS.other);
    expect(RECORDER_ERRORS.insecure).toContain('dev:https');
  });

  it('affiche tailles et durées à la française', () => {
    expect(formatSize(300)).toBe('1 ko');
    expect(formatSize(48 * 1024)).toBe('48 ko');
    expect(formatSize(1.25 * 1024 * 1024)).toBe('1,3 Mo');
    expect(formatDuration(7_400)).toBe('0:07');
    expect(formatDuration(92_000)).toBe('1:32');
  });
});
