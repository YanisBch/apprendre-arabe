// Configuration de Vite (serveur de développement, compilation) et de Vitest (tests).
import { defineConfig } from 'vite';

export default defineConfig({
  // Chemins relatifs : l'application peut être publiée dans un sous-dossier
  // (ex. GitHub Pages) sans modifier la configuration.
  base: './',
  test: {
    include: ['src/**/*.test.js'],
    environment: 'node',
  },
});
