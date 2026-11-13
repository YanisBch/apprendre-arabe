// Configuration de Vite (serveur de développement, compilation),
// de la PWA (manifeste et service worker) et de Vitest (tests).
import basicSsl from '@vitejs/plugin-basic-ssl';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { localAudio } from './tools/vite-plugin-local-audio.js';

const THEME_COLOR = '#0d6b5b';

// v7 : `npm run dev:https` (mode « https ») sert l'application en HTTPS sur le réseau local,
// avec un certificat auto-signé, pour tester le micro sur un téléphone (le navigateur
// n'autorise le micro qu'en HTTPS, ou sur localhost).
export default defineConfig(({ mode }) => ({
  // Chemins relatifs : l'application peut être publiée dans un sous-dossier
  // (ex. GitHub Pages) sans modifier la configuration.
  base: './',
  plugins: [
    // Audio provisoire (usage local) : servi en développement seulement, jamais compilé.
    localAudio(),
    mode === 'https' && basicSsl(),
    VitePWA({
      // Service worker écrit à la main (src/sw.js), dans lequel le plugin injecte
      // la liste des fichiers à mettre en cache.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      // Le service worker se met à jour tout seul quand une nouvelle version est publiée.
      registerType: 'autoUpdate',
      manifest: {
        name: 'Apprendre l’arabe',
        short_name: 'Arabe',
        description: 'Apprendre l’alphabet arabe pas à pas, pour lire le Coran.',
        lang: 'fr',
        dir: 'ltr',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#faf7f2',
        theme_color: THEME_COLOR,
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      injectManifest: {
        // Tout est mis en cache à l'installation : l'application fonctionne hors ligne.
        // Les fichiers audio (public/audio/) seront inclus automatiquement une fois ajoutés.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,mp3}'],
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.js', 'tools/**/*.test.js'],
    environment: 'node',
  },
}));
