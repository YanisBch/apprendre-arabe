// Lettres incomplètes (v6) : chaque lettre doit avoir ses 4 formes, son nom en arabe et en
// français, sa prononciation approchée et un exemple. Utilisé par les tests de alphabet.json
// et par `npm run check:content`, qui liste les lettres auxquelles il manque un élément.

/** Champs obligatoires d'une lettre (chemins dans l'objet). */
export const REQUIRED_LETTER_FIELDS = [
  'forms.isolated',
  'forms.initial',
  'forms.medial',
  'forms.final',
  'name.ar',
  'name.fr',
  'pronunciation',
  'example.text',
  'example.transliteration',
  'example.translation',
];

/** @param {any} object @param {string} path */
function valueAt(object, path) {
  return path.split('.').reduce((value, key) => value?.[key], object);
}

/**
 * Champs manquants (absents ou vides) d'une lettre.
 * @param {any} letter
 * @returns {string[]}
 */
export function missingLetterFields(letter) {
  return REQUIRED_LETTER_FIELDS.filter((path) => {
    const value = valueAt(letter, path);
    return typeof value !== 'string' || value.trim() === '';
  });
}

/**
 * Lettres incomplètes, avec leurs champs manquants.
 * @param {any[]} letters
 * @returns {Array<{ id: string, missing: string[] }>}
 */
export function findLetterGaps(letters) {
  return letters
    .map((letter) => ({ id: letter.id, missing: missingLetterFields(letter) }))
    .filter((gap) => gap.missing.length > 0);
}

/**
 * Rapport en texte (français).
 * @param {ReturnType<typeof findLetterGaps>} gaps
 */
export function formatLetterGaps(gaps) {
  if (gaps.length === 0)
    return '✓ alphabet : les 28 lettres sont complètes (formes, noms, prononciation, exemple)';
  return [
    `✗ alphabet : ${gaps.length} lettre(s) incomplète(s)`,
    ...gaps.map((g) => `  ${g.id} : ${g.missing.join(', ')}`),
  ].join('\n');
}
