// @ts-check
/**
 * Indemnités kilométriques (scénario A).
 */

/**
 * @typedef {Object} BaremeIK
 * @property {number[]} seuils  bornes hautes des deux premières tranches (ex. [5000, 20000])
 * @property {Record<string, [number, number][]>} parCV  par puissance : [coefficient, constante] pour chaque tranche
 */

/**
 * Montant annuel d'indemnités kilométriques selon le barème.
 * @param {number} km             kilomètres professionnels de l'année
 * @param {number} cv             puissance fiscale (bornée entre la plus petite et la plus grande puissance du barème)
 * @param {BaremeIK} bareme
 * @param {number} [revalorisation]  taux de revalorisation appliqué au barème (0 par défaut)
 * @returns {number}
 */
export function indemnitesKm(km, cv, bareme, revalorisation = 0) {
  if (km <= 0) return 0;
  const puissances = Object.keys(bareme.parCV).map(Number).sort((a, b) => a - b);
  const p = Math.min(Math.max(cv, puissances[0]), puissances[puissances.length - 1]);
  const tranches = bareme.parCV[String(p)];
  let i = 0;
  while (i < bareme.seuils.length && km > bareme.seuils[i]) i++;
  const [coef, constante] = tranches[i];
  return (km * coef + constante) * (1 + revalorisation);
}

/**
 * Estimation de la part annuelle des indemnités qui correspond à l'amortissement non déductible
 * d'un véhicule personnel dont le prix dépasse le plafond. Méthode d'estimation, non officielle.
 * @param {{prix: number, revente: number, duree: number, kmPro: number, kmTotal: number, plafond: number}} p
 * @returns {number}
 */
export function partNonDeductibleIK({ prix, revente, duree, kmPro, kmTotal, plafond }) {
  if (prix <= plafond || kmTotal <= 0 || duree <= 0) return 0;
  return (prix - revente) / duree * (prix - plafond) / prix * kmPro / kmTotal;
}
