// Plugin Vite : sert des fichiers audio provisoires pendant le développement uniquement.
//
// Les enregistrements dont les droits ne permettent pas la redistribution sont rangés
// dans audio-local/ (ignoré par git), hors de public/. Vite ne copie donc jamais ces
// fichiers dans la version compilée, et le service worker ne les met pas en cache.
// Pendant `npm run dev`, une requête vers /audio/... est servie depuis audio-local/
// si le fichier n'existe pas dans public/.

import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';

const MIME_TYPES = { '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };

/**
 * @param {object} [options]
 * @param {string} [options.dir] - dossier des fichiers provisoires (relatif à la racine du projet)
 * @returns {import('vite').Plugin}
 */
export function localAudio({ dir = 'audio-local' } = {}) {
  return {
    name: 'local-audio',
    apply: 'serve', // jamais utilisé par `vite build`
    configureServer(server) {
      const root = path.resolve(server.config.root, dir);
      const publicDir = server.config.publicDir;
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '').split('?')[0]);
        const match = url.match(/\/audio\/(.+)$/);
        if (!match) return next();
        const relative = path.normalize(match[1]);
        // Refuse toute tentative de sortir du dossier (« ../ »).
        if (relative.startsWith('..') || path.isAbsolute(relative)) return next();
        if (existsSync(path.join(publicDir, 'audio', relative))) return next();
        const file = path.join(root, relative);
        const type = MIME_TYPES[path.extname(file)];
        if (!type || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader('Content-Type', type);
        res.setHeader('Content-Length', statSync(file).size);
        createReadStream(file).pipe(res);
      });
    },
  };
}
