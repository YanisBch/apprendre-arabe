// Routeur minimal basé sur le fragment d'URL (#/chemin).
// Le hash fonctionne hors ligne et sur n'importe quel hébergement statique,
// sans configuration de serveur.

/**
 * Une vue reçoit le conteneur à remplir et les paramètres de l'URL.
 * Elle peut renvoyer une fonction de nettoyage, appelée en quittant l'écran.
 * @typedef {(container: HTMLElement, params: Record<string, string>) => (void | (() => void))} View
 * @typedef {{ pattern: string, view: View, title: string, nav?: string, immersive?: boolean }} Route
 */

/**
 * Compare un chemin à un modèle comme « /decouverte/:id ».
 * @param {string} pattern
 * @param {string} path
 * @returns {Record<string, string> | null} paramètres extraits, ou null si pas de correspondance
 */
export function matchPath(pattern, path) {
  const patternParts = pattern.split('/').filter(Boolean);
  const pathParts = path.split('/').filter(Boolean);
  if (patternParts.length !== pathParts.length) return null;
  const params = {};
  for (let i = 0; i < patternParts.length; i += 1) {
    if (patternParts[i].startsWith(':')) {
      params[patternParts[i].slice(1)] = decodeURIComponent(pathParts[i]);
    } else if (patternParts[i] !== pathParts[i]) {
      return null;
    }
  }
  return params;
}

/** Chemin courant, extrait du hash (« #/decouverte » → « /decouverte »). */
export function currentPath() {
  return window.location.hash.replace(/^#/, '') || '/';
}

/**
 * Navigue vers un chemin.
 * @param {string} path
 */
export function navigate(path) {
  window.location.hash = path;
}

/**
 * Démarre le routeur.
 * @param {object} options
 * @param {Route[]} options.routes
 * @param {HTMLElement} options.container - zone où afficher les vues
 * @param {(route: Route) => void} [options.onChange] - appelée après chaque changement d'écran
 */
export function startRouter({ routes, container, onChange }) {
  let cleanup = null;

  function render() {
    const path = currentPath();
    let match = null;
    for (const route of routes) {
      const params = matchPath(route.pattern, path);
      if (params) {
        match = { route, params };
        break;
      }
    }
    if (!match) {
      navigate('/');
      return;
    }
    if (typeof cleanup === 'function') cleanup();
    container.replaceChildren();
    cleanup = match.route.view(container, match.params);
    document.title = `${match.route.title} · Apprendre l'arabe`;
    window.scrollTo(0, 0);
    onChange?.(match.route);
  }

  window.addEventListener('hashchange', render);
  render();
}
