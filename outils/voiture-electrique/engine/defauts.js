// @ts-check
/**
 * Valeurs par défaut du formulaire (données du dossier, pas des paramètres fiscaux :
 * ceux-ci sont dans outils/config/fiscal-AAAA.json).
 */

/** @type {import('./simulate.js').Entrees} */
export const DEFAUTS = Object.freeze({
  statut: 'assimile',
  associe: true,
  eligibleTauxReduit: true,
  benefice: 60000,
  confirmationBeneficeNegatif: false,
  anneeDebut: 2026,
  prix: 38000,
  revente: 18000,
  duree: 5,
  cv: 5,
  kmTotal: 18000,
  kmPro: 10000,
  ecoScore: true,
  primeParticulier: 0,
  primeSociete: 0,
  traitementPrimeSociete: 'reduction',
  assurance: 800,
  entretien: 500,
  consoKwh100: 17,
  prixKwh: 0.25,
  autresFrais: 0,
  dureeAmort: 5,
  batterie: 0,
  deplacementsJustifies: true,
  methodeAEN: 'auto',
  electricitePriseEnCharge: true,
  abattementIR: true,
  cotisationsTNSParSociete: true,
  compat: false,
  surcharges: {},
});

