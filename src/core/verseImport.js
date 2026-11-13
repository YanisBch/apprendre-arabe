// Import de versets choisis depuis les fichiers de Tanzil (v7), sans saisie à la main.
//
// `src/data/verses.json` liste les références à importer (texte vide). Le script
// `npm run import:verses` lit les deux fichiers téléchargés sur tanzil.net (textes « Simple » et
// « Uthmani », format « Text (with aya numbers) »), vérifie qu'il s'agit bien des bons fichiers,
// puis remplit `text` et `textUthmani` de chaque verset, tels quels, avec leur empreinte
// SHA-256, la source et la date d'import. Rien d'autre n'est modifié.
// Logique pure : la lecture des fichiers et le calcul d'empreinte sont faits par le script.

/** Titres attendus dans la notice de chaque fichier. */
export const TANZIL_TITLES = {
  simple: 'Tanzil Quran Text (Simple, Version 1.1)',
  uthmani: 'Tanzil Quran Text (Uthmani, Version 1.1)',
};

/** Nombre de versets du Coran dans un fichier complet. */
export const TANZIL_VERSE_COUNT = 6236;

/**
 * Vérifie qu'un fichier lu est bien le texte Tanzil attendu.
 * @param {import('./quranText.js').TanzilText} parsed
 * @param {'simple' | 'uthmani'} kind
 * @param {number} [expectedCount]
 * @returns {string | null} message d'erreur, ou null
 */
export function checkTanzilFile(parsed, kind, expectedCount = TANZIL_VERSE_COUNT) {
  if (parsed.title !== TANZIL_TITLES[kind]) {
    return `fichier « ${kind} » : titre inattendu (« ${parsed.title ?? 'aucun'} »)`;
  }
  if (parsed.verses.size !== expectedCount) {
    return `fichier « ${kind} » : ${parsed.verses.size} versets au lieu de ${expectedCount}`;
  }
  return null;
}

/**
 * Tanzil ajoute la basmala au premier verset de chaque sourate (sauf al-Fātiḥa et
 * at-Tawba) : il faudrait retoucher le texte, ce qui est exclu.
 * @param {string} reference - « sourate:verset »
 */
export function hasAddedBasmala(reference) {
  const [surah, ayah] = reference.split(':').map(Number);
  return ayah === 1 && surah !== 1 && surah !== 9;
}

/** Retire les lignes vides au début et à la fin d'une notice. @param {string[]} lines */
function trimBlankLines(lines) {
  const first = lines.findIndex((l) => l.trim() !== '');
  const last = lines.findLastIndex((l) => l.trim() !== '');
  return first === -1 ? [] : lines.slice(first, last + 1);
}

/**
 * Remplit les versets de verses.json.
 * @param {any} data - contenu de verses.json
 * @param {{ simple: import('./quranText.js').TanzilText,
 *   uthmani: import('./quranText.js').TanzilText }} files
 * @param {{ retrievedAt: string, sha256: (text: string) => string,
 *   fileSha256: { simple: string, uthmani: string } }} meta
 * @returns {{ data: any, imported: string[], errors: string[] }}
 *   en cas d'erreur, `data` est l'original, inchangé
 */
export function importVerses(data, files, meta) {
  const errors = [];
  for (const kind of /** @type {const} */ (['simple', 'uthmani'])) {
    const error = checkTanzilFile(files[kind], kind);
    if (error) errors.push(error);
  }
  const verses = data.verses.map((verse) => {
    const reference = verse.ref;
    if (hasAddedBasmala(reference)) {
      errors.push(`${reference} : premier verset de sourate (Tanzil y ajoute la basmala)`);
      return verse;
    }
    const text = files.simple.verses.get(reference);
    const textUthmani = files.uthmani.verses.get(reference);
    if (text === undefined || textUthmani === undefined) {
      errors.push(`${reference} : verset introuvable`);
      return verse;
    }
    return {
      ...verse,
      text,
      textUthmani,
      quran: { ...verse.quran, sha256: meta.sha256(text), sha256Uthmani: meta.sha256(textUthmani) },
    };
  });
  if (errors.length > 0) return { data, imported: [], errors };

  const sourceOf = (kind, options) => ({
    name: 'Tanzil Project',
    url: 'https://tanzil.net',
    text: kind === 'simple' ? 'Simple' : 'Uthmani',
    textVersion: '1.1',
    license: 'Creative Commons Attribution 3.0',
    options,
    retrievedAt: meta.retrievedAt,
    fileSha256: meta.fileSha256[kind],
    notice: trimBlankLines(files[kind].notice),
  });
  return {
    data: {
      ...data,
      source: sourceOf('simple', 'sans signes de pause ; avec tatwīl sous l’alif suscrit'),
      sourceUthmani: sourceOf('uthmani', 'avec signes de pause, de sajda et de rubʿ ; avec tatwīl'),
      verses,
    },
    imported: verses.map((v) => v.ref),
    errors: [],
  };
}

/**
 * Indique si un verset de verses.json a été importé.
 * @param {{ text?: string | null, textUthmani?: string | null }} verse
 */
export function isImported(verse) {
  return typeof verse.text === 'string' && typeof verse.textUthmani === 'string';
}
