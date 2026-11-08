// Outils de tirage aléatoire.
// Chaque fonction accepte un générateur `random` (par défaut Math.random),
// ce qui permet aux tests d'obtenir des résultats reproductibles.

/**
 * Renvoie une copie mélangée du tableau (algorithme de Fisher-Yates).
 * @template T
 * @param {T[]} items
 * @param {() => number} [random]
 * @returns {T[]}
 */
export function shuffle(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Tire `count` éléments distincts, chacun avec une probabilité proportionnelle à son poids.
 * Un élément de poids nul ou négatif n'est jamais tiré.
 * @template T
 * @param {T[]} items
 * @param {number[]} weights - un poids par élément, dans le même ordre
 * @param {number} count
 * @param {() => number} [random]
 * @returns {T[]}
 */
export function weightedSample(items, weights, count, random = Math.random) {
  const pool = items.map((item, i) => ({ item, weight: weights[i] })).filter((e) => e.weight > 0);
  const picked = [];
  while (picked.length < count && pool.length > 0) {
    const total = pool.reduce((sum, e) => sum + e.weight, 0);
    let threshold = random() * total;
    let index = pool.findIndex((e) => (threshold -= e.weight) < 0);
    if (index === -1) index = pool.length - 1; // garde-fou contre les arrondis
    picked.push(pool[index].item);
    pool.splice(index, 1);
  }
  return picked;
}
