// @ts-check
/**
 * Impôt sur les sociétés, commun à tous les outils.
 * Les taux et le seuil viennent du fichier de paramètres de l'année.
 */

/**
 * @typedef {Object} BaremeIS
 * @property {number} tauxReduit   taux réduit (ex. 0,15)
 * @property {number} seuilReduit  plafond du bénéfice imposé au taux réduit
 * @property {number} tauxNormal   taux normal (ex. 0,25)
 * @property {boolean} eligible    la société bénéficie du taux réduit
 * @property {number} [tauxUnique] si présent : taux proportionnel appliqué à tout montant, sans tranche ni plancher
 */

/**
 * IS dû sur un bénéfice fiscal. Nul si le bénéfice est négatif ou nul.
 * @param {number} benefice
 * @param {BaremeIS} b
 * @returns {number}
 */
export function impotSocietes(benefice, b) {
  if (b.tauxUnique !== undefined) return benefice * b.tauxUnique;
  if (benefice <= 0) return 0;
  if (!b.eligible) return benefice * b.tauxNormal;
  const tranche1 = Math.min(benefice, b.seuilReduit);
  return tranche1 * b.tauxReduit + (benefice - tranche1) * b.tauxNormal;
}

/**
 * Économie d'IS procurée par une charge déductible, calculée en différentiel :
 * IS(bénéfice) − IS(bénéfice − charge). Une charge négative donne un surcoût d'IS (valeur négative).
 * @param {number} benefice  bénéfice avant la charge
 * @param {number} charge    montant déduit
 * @param {BaremeIS} b
 * @returns {number}
 */
export function economieIS(benefice, charge, b) {
  return impotSocietes(benefice, b) - impotSocietes(benefice - charge, b);
}

/**
 * Construit le barème d'IS à partir des valeurs de paramètres d'une année.
 * @param {Record<string, any>} v  valeurs à plat (clé → valeur)
 * @param {boolean} eligible
 * @param {boolean} [tauxUnique]  applique le taux normal sans tranche (mode compatibilité)
 * @returns {BaremeIS}
 */
export function baremeIS(v, eligible, tauxUnique = false) {
  /** @type {BaremeIS} */
  const b = {
    tauxReduit: v['is.tauxReduit'],
    seuilReduit: v['is.seuilReduit'],
    tauxNormal: v['is.tauxNormal'],
    eligible,
  };
  if (tauxUnique) b.tauxUnique = v['is.tauxNormal'];
  return b;
}
