#!/usr/bin/env node
// Vérifie que la version compilée fonctionne hors ligne (v5) : tout fichier de dist/ dont
// l'application a besoin figure dans la liste de mise en cache du service worker.
//
//   npm run check:offline    compile (vite build), puis vérifie dist/sw.js
//
// Voir aussi la vérification manuelle dans le README (« Tester le mode hors ligne »).

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { checkOffline, extractPrecacheUrls } from '../tools/offlineCheck.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = path.join(root, 'dist');

execFileSync('npx', ['vite', 'build'], { cwd: root, stdio: 'ignore' });

const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => path.relative(dist, path.join(d.parentPath, d.name)).split(path.sep).join('/'));
const precached = extractPrecacheUrls(readFileSync(path.join(dist, 'sw.js'), 'utf8'));
const result = checkOffline(files, precached);

console.log(`Service worker : ${precached.length} fichiers mis en cache`);
for (const url of precached) console.log(`  ✓ ${url}`);
if (result.missing.length) console.log(`✗ absents du cache : ${result.missing.join(', ')}`);
if (result.missingRequired.length)
  console.log(`✗ indispensables absents : ${result.missingRequired.join(', ')}`);
if (result.unknown.length)
  console.log(`✗ en cache mais absents de dist/ : ${result.unknown.join(', ')}`);
console.log(
  result.ok ? '✓ L’application peut s’ouvrir hors ligne.' : '✗ Mode hors ligne incomplet.',
);
if (!result.ok) process.exitCode = 1;
