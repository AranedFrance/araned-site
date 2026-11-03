// @ts-check
/**
 * Coût social et fiscal de l'avantage en nature selon le statut.
 */

/** @typedef {'assimile'|'tns'|'salarie'} Statut */

/**
 * @typedef {Object} CoutAEN
 * @property {number} cotisationsSociete   cotisations payées par la société (déductibles de l'IS)
 * @property {number} cotisationsPersonne  cotisations payées par la personne
 * @property {number} ir                   impôt sur le revenu dû sur l'avantage
 */

/**
 * @param {{aen: number, statut: Statut, abattementIR: boolean, cotisationsTNSParSociete: boolean}} p
 * @param {Record<string, any>} v  valeurs des paramètres de l'année (taux éventuellement surchargés)
 * @returns {CoutAEN}
 */
export function coutAEN({ aen, statut, abattementIR, cotisationsTNSParSociete }, v) {
  const ir = aen * (abattementIR ? 1 - v['ir.abattementFraisPro'] : 1) * v['ir.tmi'];
  if (statut === 'tns') {
    const cotisations = aen * v['social.tauxTNS'];
    return cotisationsTNSParSociete
      ? { cotisationsSociete: cotisations, cotisationsPersonne: 0, ir }
      : { cotisationsSociete: 0, cotisationsPersonne: cotisations, ir };
  }
  return {
    cotisationsSociete: aen * v['social.tauxPatronalAEN'],
    cotisationsPersonne: aen * v['social.tauxSalarialAEN'],
    ir,
  };
}
