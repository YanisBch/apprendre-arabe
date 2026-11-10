// Vérification du mode hors ligne (v5) : tout ce dont l'application a besoin pour s'ouvrir
// sans réseau doit figurer dans la liste de mise en cache du service worker compilé
// (dist/sw.js). Logique pure, utilisée par scripts/check-offline.mjs et testée.

/**
 * Fichiers de dist/ qu'il n'est pas nécessaire de mettre en cache :
 * le service worker lui-même, les polices .woff (repli des .woff2, inutile pour un
 * navigateur qui sait installer une PWA) et les fichiers techniques (.gitkeep).
 */
const NOT_NEEDED = [/^sw\.js$/u, /\.woff$/u, /(^|\/)\.gitkeep$/u];

/** Fichiers indispensables pour ouvrir l'application. */
const REQUIRED = [
  /^index\.html$/u,
  /^manifest\.webmanifest$/u,
  /^assets\/.+\.js$/u,
  /^assets\/.+\.css$/u,
  /^assets\/amiri-arabic-400-normal-.+\.woff2$/u,
];

/**
 * Adresses mises en cache, lues dans le service worker compilé.
 * @param {string} swSource - contenu de dist/sw.js
 * @returns {string[]}
 */
export function extractPrecacheUrls(swSource) {
  const entry = /\{\s*"?revision"?\s*:\s*(?:"[^"]*"|null)\s*,\s*"?url"?\s*:\s*"([^"]+)"\s*\}/gu;
  return [...new Set([...swSource.matchAll(entry)].map((m) => m[1]))];
}

/**
 * Compare les fichiers compilés et la liste de mise en cache.
 * @param {string[]} distFiles - chemins relatifs à dist/, avec des « / »
 * @param {string[]} precached
 */
export function checkOffline(distFiles, precached) {
  const cached = new Set(precached);
  const needed = distFiles.filter((f) => !NOT_NEEDED.some((re) => re.test(f)));
  const missing = needed.filter((f) => !cached.has(f));
  const missingRequired = REQUIRED.filter((re) => !precached.some((url) => re.test(url))).map(
    (re) => re.source,
  );
  const unknown = precached.filter((url) => !distFiles.includes(url));
  return {
    ok: missing.length === 0 && missingRequired.length === 0 && unknown.length === 0,
    missing,
    missingRequired,
    unknown,
  };
}
