// @ts-check
/**
 * Amortissement et cession du véhicule acheté par la société (scénario B).
 */

/**
 * @typedef {Object} PlanAmortissement
 * @property {number} base              base amortissable comptable
 * @property {number} baseFiscale       base dont l'amortissement est déductible
 * @property {{comptable: number, deductible: number}[]} dotations  une entrée par année de détention
 * @property {number} vnc               valeur nette comptable à la cession
 * @property {number} amortNonDeduits   cumul des dotations comptables non déduites à la cession
 */

/**
 * @param {{base: number, batterie: number, plafond: number, dureeAmort: number, duree: number}} p
 * @returns {PlanAmortissement}
 */
export function planAmortissement({ base, batterie, plafond, dureeAmort, duree }) {
  const batt = Math.min(Math.max(batterie, 0), base);
  const baseFiscale = Math.min(plafond, base - batt) + batt;
  const dotations = [];
  let cumulComptable = 0;
  let cumulDeductible = 0;
  for (let n = 1; n <= duree; n++) {
    const actif = n <= dureeAmort;
    const comptable = actif ? base / dureeAmort : 0;
    const deductible = actif ? baseFiscale / dureeAmort : 0;
    cumulComptable += comptable;
    cumulDeductible += deductible;
    dotations.push({ comptable, deductible });
  }
  return {
    base,
    baseFiscale,
    dotations,
    vnc: base - cumulComptable,
    amortNonDeduits: cumulComptable - cumulDeductible,
  };
}

/**
 * Résultat de cession imposable.
 * - « origine » : plus-value calculée sur la valeur comptable, sans correction ; une moins-value est
 *   limitée à min(0, résultat + amortissements non déduits).
 * - « reintegration » : une plus-value est diminuée des amortissements non déduits ; la moins-value
 *   est traitée comme en « origine ».
 * @param {{revente: number, vnc: number, amortNonDeduits: number, methode: string}} p
 * @returns {{resultatComptable: number, resultatImposable: number}}
 */
export function resultatCession({ revente, vnc, amortNonDeduits, methode }) {
  const resultatComptable = revente - vnc;
  let resultatImposable;
  if (resultatComptable < 0) {
    resultatImposable = Math.min(0, resultatComptable + amortNonDeduits);
  } else if (methode === 'reintegration') {
    resultatImposable = resultatComptable - amortNonDeduits;
  } else {
    resultatImposable = resultatComptable;
  }
  return { resultatComptable, resultatImposable };
}
