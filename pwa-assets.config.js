// Génération des icônes de la PWA à partir de public/icon.svg.
// Commande : npm run icons
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    // Fond des icônes « maskable » et Apple : même vert que l'icône.
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#0d6b5b' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#0d6b5b' } },
  },
  images: ['public/icon.svg'],
});
