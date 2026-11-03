// @ts-check
/**
 * Libellés, formules et références affichés par l'interface (infobulles du tableau détaillé, graphique, exports).
 * Les sources en ligne sont celles des paramètres cités (champ `source` du fichier de configuration).
 */

/** @type {Record<string, string>} */
export const STATUTS = {
  assimile: 'Président de SAS ou gérant minoritaire de SARL',
  tns: 'Gérant majoritaire de SARL',
  salarie: 'Salarié',
};

/** @type {Record<string, string>} */
export const VUES = {
  consolide: 'Coût total (personne + société)',
  personne: 'Coût pour la personne',
  societe: 'Coût pour la société',
  associe: 'Coût pour l’associé',
};

/** Complément de « Le coût pour… ». @type {Record<string, string>} */
export const VUES_POUR = {
  consolide: 'la personne et la société',
  personne: 'la personne',
  societe: 'la société',
  associe: 'l’associé',
};

/** @type {Record<string, string>} */
export const SCENARIOS = {
  A: 'Achat personnel avec indemnités kilométriques',
  B: 'Achat par la société avec avantage en nature',
};

/** Postes du graphique, dans l'ordre de la palette. @type {Record<string, string>} */
export const POSTES_LIBELLES = {
  achat: 'Achat net des aides',
  frais: 'Frais de fonctionnement',
  ik: 'Indemnités kilométriques',
  is: 'Impôt sur les sociétés',
  cotisations: 'Cotisations sociales',
  ir: 'Impôt sur le revenu',
  revente: 'Revente',
};

/** @type {Record<string, string>} */
export const PAYEURS = { personne: 'Personne', societe: 'Société' };

/**
 * @typedef {Object} DescriptionLigne
 * @property {string} libelle
 * @property {string} formule
 * @property {string} [reference]  texte de référence réglementaire
 * @property {string[]} [params]   paramètres utilisés (leur source est affichée)
 */

/** Lignes du scénario A. @type {Record<string, DescriptionLigne>} */
export const LIGNES_A = {
  achat: { libelle: 'Prix d’achat', formule: 'Prix TTC payé par la personne, avant aide.' },
  primeParticulier: { libelle: 'Aide à l’achat (particulier)', formule: 'Montant saisi, venant en déduction du prix.', reference: 'Programme « Coup de pouce véhicules particuliers électriques » (certificats d’économies d’énergie)' },
  fraisPersonne: { libelle: 'Frais de fonctionnement', formule: 'Assurance + entretien + recharge + autres frais. Recharge = km annuels × consommation ÷ 100 × prix du kWh.' },
  ikPercues: { libelle: 'Indemnités kilométriques reçues', formule: 'Barème électrique appliqué aux km professionnels, × (1 + revalorisation). Non imposables pour la personne dans la limite du barème.', params: ['ik.bareme', 'ik.revalorisation'] },
  ikVersees: { libelle: 'Indemnités kilométriques versées', formule: 'Même montant que les indemnités reçues : une charge pour la société.', params: ['ik.bareme', 'ik.revalorisation'] },
  economieIS: { libelle: 'Économie d’impôt sur les sociétés', formule: 'IS(bénéfice) − IS(bénéfice − indemnités déductibles). Indemnités déductibles = indemnités − part estimée non déductible ; aucune si les déplacements ne sont pas justifiés.', reference: 'CGI art. 39-1 et 39-4, art. 219', params: ['is.tauxReduit', 'is.seuilReduit', 'is.tauxNormal', 'ik.estimerPartNonDeductible', 'amort.plafondVE'] },
  revente: { libelle: 'Prix de revente', formule: 'Montant saisi, encaissé par la personne à la fin de la détention.' },
};

/** Lignes du scénario B. @type {Record<string, DescriptionLigne>} */
export const LIGNES_B = {
  achat: { libelle: 'Prix d’achat', formule: 'Prix TTC payé par la société ; la TVA sur une voiture particulière n’est pas récupérable.', params: ['tva.recuperableVehiculeEtEntretien'] },
  primeSociete: { libelle: 'Aide à l’achat (société)', formule: 'Montant saisi. Selon le traitement choisi, il réduit la base amortissable, est imposé l’année 1 ou n’est pas imposé.' },
  fraisSociete: { libelle: 'Frais de fonctionnement', formule: 'Assurance + (entretien + autres frais) + recharge payée par la société, hors TVA récupérable sur l’électricité.', reference: 'CGI art. 298, 4-1°', params: ['tva.taux', 'tva.recuperableElectricite', 'tva.recuperableVehiculeEtEntretien'] },
  rechargePrivee: { libelle: 'Recharge des trajets privés', formule: 'Quand la société ne paie pas l’électricité des trajets privés : recharge × km privés ÷ km totaux, à la charge de la personne.' },
  cotisationsSociete: { libelle: 'Cotisations sur l’avantage (société)', formule: 'Avantage en nature × taux patronal (assimilé salarié, salarié), ou × taux TNS si la société paie les cotisations du gérant majoritaire. Déductibles de l’IS.', params: ['social.tauxPatronalAEN', 'social.tauxTNS'] },
  cotisationsPersonne: { libelle: 'Cotisations sur l’avantage (personne)', formule: 'Avantage en nature × taux salarial, ou × taux TNS si le gérant majoritaire les paie lui-même.', params: ['social.tauxSalarialAEN', 'social.tauxTNS'] },
  irAEN: { libelle: 'Impôt sur le revenu sur l’avantage', formule: 'Avantage en nature × (1 − déduction de 10 % si cochée) × taux marginal d’imposition. Estimation simplifiée, sans quotient familial ni décote.', reference: 'CGI art. 82 et 83', params: ['ir.tmi', 'ir.abattementFraisPro'] },
  economieIS: { libelle: 'Économie d’impôt sur les sociétés', formule: 'IS(bénéfice) − IS(bénéfice − charges déductibles). Charges = amortissement déductible + frais + cotisations payées par la société. Amortissement déductible calculé sur min(plafond, base − batterie) + batterie.', reference: 'CGI art. 39-4, art. 219 ; BOI-BIC-AMT-20-40-50-20', params: ['amort.plafondVE', 'is.tauxReduit', 'is.seuilReduit', 'is.tauxNormal'] },
  isPrime: { libelle: 'Impôt sur l’aide reçue', formule: 'IS supplémentaire de l’année 1 quand l’aide est versée à part et imposable.', params: ['is.tauxReduit', 'is.seuilReduit', 'is.tauxNormal'] },
  isCession: { libelle: 'Impôt sur la cession', formule: 'Résultat = revente − valeur nette comptable. Une moins-value est limitée à min(0, résultat + amortissements non déduits). Variante possible pour la plus-value (réglages fiscaux).', reference: 'BOI-BIC-AMT-20-40-50-20', params: ['cession.methode'] },
  revente: { libelle: 'Prix de revente', formule: 'Montant saisi, encaissé par la société à la fin de la détention.' },
};
