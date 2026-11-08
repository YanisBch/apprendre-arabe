// Service worker : met en cache toute l'application pour un fonctionnement hors ligne.
// La liste des fichiers à mettre en cache (self.__WB_MANIFEST) est injectée
// automatiquement par vite-plugin-pwa au moment de la compilation.

import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

// Mise à jour automatique : la nouvelle version prend le contrôle sans attendre.
self.skipWaiting();
clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Toute navigation renvoie la page unique de l'application (le routage se fait par le hash).
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));
