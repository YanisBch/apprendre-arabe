// Petit utilitaire pour créer des éléments DOM de façon lisible et sûre.
// Le texte est toujours inséré comme texte (jamais comme HTML), ce qui
// évite toute injection si le contenu JSON venait à contenir des balises.

/**
 * Crée un élément.
 * @param {string} tag - nom de la balise
 * @param {Record<string, any> | null} [attrs] - attributs ; `onclick` & co. deviennent des écouteurs,
 *   `class` peut être une chaîne, `dataset` un objet, une valeur false/null/undefined est ignorée.
 * @param {...(Node | string | number | false | null | undefined | Array<any>)} children
 * @returns {HTMLElement}
 */
export function h(tag, attrs = null, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === false || value === null || value === undefined) continue;
    if (key.startsWith('on') && typeof value === 'function') {
      element.addEventListener(key.slice(2), value);
    } else if (key === 'dataset') {
      Object.assign(element.dataset, value);
    } else if (value === true) {
      element.setAttribute(key, '');
    } else {
      element.setAttribute(key, String(value));
    }
  }
  appendChildren(element, children);
  return element;
}

/**
 * Ajoute des enfants (nœuds, textes ou tableaux imbriqués) à un élément.
 * Les valeurs false, null et undefined sont ignorées, ce qui permet
 * d'écrire `condition && h(...)`.
 * @param {HTMLElement} element
 * @param {...any} children
 */
export function append(element, ...children) {
  appendChildren(element, children);
}

/**
 * Remplace tout le contenu d'un élément (mêmes règles que `append`).
 * @param {HTMLElement} element
 * @param {...any} children
 */
export function replace(element, ...children) {
  element.replaceChildren();
  appendChildren(element, children);
}

/**
 * @param {HTMLElement} element
 * @param {Array<any>} children
 */
function appendChildren(element, children) {
  for (const child of children.flat(Infinity)) {
    if (child === false || child === null || child === undefined) continue;
    element.append(child instanceof Node ? child : String(child));
  }
}

/**
 * Crée un élément contenant du texte arabe : langue et sens d'écriture
 * sont déclarés pour les lecteurs d'écran et le rendu correct.
 * @param {string} tag
 * @param {string} text
 * @param {Record<string, any>} [attrs]
 */
export function arabic(tag, text, attrs = {}) {
  const className = ['ar', attrs.class].filter(Boolean).join(' ');
  return h(tag, { ...attrs, class: className, lang: 'ar', dir: 'rtl' }, text);
}
