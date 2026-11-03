// @ts-check
/**
 * Avantage en nature « véhicule » (scénario B).
 */

/**
 * @typedef {Object} EvaluationAEN
 * @property {'forfait'|'reel'} methode
 * @property {number} brut         avantage avant abattement
 * @property {number} abattement   abattement électrique appliqué
 * @property {number} aen          avantage retenu
 */

/**
 * L'abattement électrique s'applique-t-il cette année civile ?
 * @param {number} annee
 * @param {boolean} ecoScore
 * @param {Record<string, any>} v  valeurs des paramètres de l'année
 */
export function abattementActif(annee, ecoScore, v) {
  return ecoScore && annee <= Number(String(v['aen.abattementFin']).slice(0, 4));
}

/**
 * Évaluation forfaitaire (véhicule acheté).
 * @param {{prix: number, age: number, annee: number, ecoScore: boolean}} p
 * @param {Record<string, any>} v
 * @returns {EvaluationAEN}
 */
export function aenForfait({ prix, age, annee, ecoScore }, v) {
  const taux = age <= v['aen.ageBascule'] ? v['aen.forfaitAchatJusque5ans'] : v['aen.forfaitAchatPlus5ans'];
  const brut = prix * taux;
  const abattement = abattementActif(annee, ecoScore, v)
    ? Math.min(v['aen.abattementForfaitTaux'] * brut, v['aen.abattementForfaitPlafond'])
    : 0;
  return { methode: 'forfait', brut, abattement, aen: brut - abattement };
}

/**
 * Évaluation au réel (véhicule acheté) : amortissement forfaitaire du prix, assurance et entretien,
 * au prorata des kilomètres privés, plus l'électricité privée si elle entre dans l'avantage.
 * @param {{prix: number, age: number, annee: number, ecoScore: boolean, assurance: number, entretien: number,
 *   kmPrives: number, kmTotal: number, electricitePrivee: number, abattementAutorise: boolean}} p
 * @param {Record<string, any>} v
 * @returns {EvaluationAEN}
 */
export function aenReel({ prix, age, annee, ecoScore, assurance, entretien, kmPrives, kmTotal, electricitePrivee, abattementAutorise }, v) {
  const taux = age <= v['aen.ageBascule'] ? v['aen.reelAmortJusque5ans'] : v['aen.reelAmortPlus5ans'];
  const prorata = kmTotal > 0 ? kmPrives / kmTotal : 0;
  const brut = (prix * taux + assurance + entretien) * prorata + electricitePrivee;
  const abattement = abattementAutorise && abattementActif(annee, ecoScore, v)
    ? Math.min(v['aen.abattementReelTaux'] * brut, v['aen.abattementReelPlafond'])
    : 0;
  return { methode: 'reel', brut, abattement, aen: brut - abattement };
}
