// Vérification du mode hors ligne (v5).
import { describe, expect, it } from 'vitest';
import { checkOffline, extractPrecacheUrls } from './offlineCheck.js';

const SW = `precacheAndRoute([{"revision":"a1","url":"index.html"},{revision:null,url:"assets/index-X.js"},{"revision":"b","url":"assets/index-Y.css"},{"revision":"c","url":"assets/amiri-arabic-400-normal-Z.woff2"},{"revision":"d","url":"manifest.webmanifest"},{"revision":"d","url":"manifest.webmanifest"}])`;
const DIST = [
  'index.html',
  'assets/index-X.js',
  'assets/index-Y.css',
  'assets/amiri-arabic-400-normal-Z.woff2',
  'assets/amiri-arabic-400-normal-Z.woff',
  'manifest.webmanifest',
  'sw.js',
  'audio/alphabet/.gitkeep',
];

describe('extractPrecacheUrls', () => {
  it('lit les adresses, avec ou sans guillemets, sans doublon', () => {
    expect(extractPrecacheUrls(SW)).toEqual([
      'index.html',
      'assets/index-X.js',
      'assets/index-Y.css',
      'assets/amiri-arabic-400-normal-Z.woff2',
      'manifest.webmanifest',
    ]);
  });
});

describe('checkOffline', () => {
  it('tout est en cache : ok (sw.js, .woff et .gitkeep ne sont pas nécessaires)', () => {
    expect(checkOffline(DIST, extractPrecacheUrls(SW))).toEqual({
      ok: true,
      missing: [],
      missingRequired: [],
      unknown: [],
    });
  });

  it('un fichier compilé absent du cache est signalé', () => {
    const result = checkOffline([...DIST, 'audio/fatiha/001-001.mp3'], extractPrecacheUrls(SW));
    expect(result.ok).toBe(false);
    expect(result.missing).toEqual(['audio/fatiha/001-001.mp3']);
  });

  it('la police arabe absente du cache est signalée', () => {
    const precached = extractPrecacheUrls(SW).filter((u) => !u.endsWith('.woff2'));
    const result = checkOffline(DIST, precached);
    expect(result.ok).toBe(false);
    expect(result.missingRequired).toHaveLength(1);
  });

  it('une adresse en cache qui n’existe pas dans dist/ est signalée', () => {
    const result = checkOffline(DIST, [...extractPrecacheUrls(SW), 'ancien.js']);
    expect(result.unknown).toEqual(['ancien.js']);
  });
});
