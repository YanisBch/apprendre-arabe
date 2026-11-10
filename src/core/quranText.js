// Texte coranique (v5) : lecture d'un fichier Tanzil et découpage d'un verset en mots.
// Le texte n'est jamais modifié ni normalisé : on le lit et on le découpe, c'est tout.

/**
 * Signes coraniques qui peuvent former un « mot » à eux seuls dans le texte ʿUthmānī de
 * Tanzil, séparés par des espaces : signes de pause (U+06D6 à U+06DC), début de rubʿ
 * al-ḥizb (U+06DE), prosternation (U+06E9).
 */
const STANDALONE_MARK = /^[ۖ-ۜ۞۩]+$/u;

/**
 * @typedef {object} TanzilText
 * @property {Map<string, string>} verses - texte de chaque verset, par référence « sourate:verset »
 * @property {string[]} notice - notice de droits, lignes sans le « # » initial
 * @property {string | null} title - ligne de titre de la notice (ex. « Tanzil Quran Text (Uthmani, Version 1.1) »)
 */

/**
 * Lit un fichier Tanzil au format « texte avec numéros » (txt-2) : une ligne
 * « sourate|verset|texte » par verset, puis la notice de droits en commentaires « # ».
 * @param {string} raw
 * @returns {TanzilText}
 */
export function parseTanzilText(raw) {
  const verses = new Map();
  const notice = [];
  for (const line of raw.split('\n')) {
    if (line.startsWith('#')) {
      notice.push(line.slice(1).trimEnd());
      continue;
    }
    const match = /^(\d+)\|(\d+)\|(.*)$/u.exec(line);
    if (match) verses.set(`${match[1]}:${match[2]}`, match[3]);
  }
  const title = notice.find((l) => l.includes('Tanzil Quran Text'))?.trim() ?? null;
  return { verses, notice, title };
}

/**
 * Découpe un verset en mots, aux espaces. Un signe isolé (pause, rubʿ, prosternation) est
 * rattaché au mot qui le précède (au premier mot s'il ouvre le verset) : il ne compte pas comme
 * un mot. Recollés avec des espaces, les mots redonnent exactement le verset.
 * @param {string} text
 * @returns {string[]}
 */
export function splitQuranWords(text) {
  /** @type {string[]} */
  const words = [];
  let leading = ''; // signe placé en tête de verset (ex. ۞) : rattaché au premier mot
  for (const token of text.split(' ')) {
    if (STANDALONE_MARK.test(token)) {
      if (words.length > 0) words[words.length - 1] += ` ${token}`;
      else leading += `${token} `;
    } else {
      words.push(leading + token);
      leading = '';
    }
  }
  if (leading) words.push(leading.trimEnd());
  return words;
}
