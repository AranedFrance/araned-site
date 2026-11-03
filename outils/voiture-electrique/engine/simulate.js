// @ts-check
/**
 * Point d'entrée du moteur : simulate(entrees, parametres), agrégation par vue, validations et alertes.
 * Aucune dépendance à l'interface ; résultat déterministe pour des entrées et paramètres donnés.
 */
import { valeursPourAnnee } from '../../lib/params.js';
import { formatEuro } from '../../lib/format.js';
import { scenarioA, scenarioB } from './scenarios.js';
import { abattementActif } from './aen.js';
import { DEFAUTS } from './defauts.js';

/**
 * @typedef {Object} Entrees
 * @property {import('./social.js').Statut} statut
 * @property {boolean} associe
 * @property {boolean} eligibleTauxReduit
 * @property {number} benefice                bénéfice fiscal annuel avant opération
 * @property {boolean} confirmationBeneficeNegatif
 * @property {number} anneeDebut              année de mise à disposition
 * @property {number} prix                    prix d'achat TTC avant aides
 * @property {number} revente
 * @property {number} duree                   durée de détention (années)
 * @property {number} cv                      puissance fiscale
 * @property {number} kmTotal                 km par an
 * @property {number} kmPro                   km professionnels par an
 * @property {boolean} ecoScore
 * @property {number} primeParticulier
 * @property {number} primeSociete
 * @property {'reduction'|'imposable'|'nette'} traitementPrimeSociete
 * @property {number} assurance
 * @property {number} entretien
 * @property {number} consoKwh100
 * @property {number} prixKwh
 * @property {number} autresFrais
 * @property {number} dureeAmort
 * @property {number} batterie
 * @property {boolean} deplacementsJustifies
 * @property {'forfait'|'reel'|'auto'} methodeAEN
 * @property {boolean} electricitePriseEnCharge
 * @property {boolean} abattementIR
 * @property {boolean} cotisationsTNSParSociete
 * @property {boolean} compat                 mode de compatibilité (tests de non-régression)
 * @property {Record<string, any>} surcharges valeurs de paramètres modifiées par l'utilisateur (clé du fichier de configuration)
 */

/** @typedef {'consolide'|'personne'|'societe'|'associe'} Vue */

export { DEFAUTS } from './defauts.js';

/**
 * Complète des entrées partielles avec les valeurs par défaut.
 * @param {Partial<Entrees>} entrees
 * @returns {Entrees}
 */
export function normaliser(entrees) {
  return { ...DEFAUTS, ...entrees, surcharges: { ...(entrees.surcharges || {}) } };
}

/**
 * Paramètres de chaque année de détention (index n − 1).
 * @param {Entrees} e
 * @param {import('../../lib/params.js').ParametresParAnnee} parametres
 */
export function valeursParAnnee(e, parametres) {
  return Array.from({ length: e.duree }, (_, i) => valeursPourAnnee(parametres, e.anneeDebut + i, e.surcharges));
}

/**
 * Facteur d'actualisation d'une ligne : milieu d'année pour les flux annuels, fin d'année pour la revente.
 * @param {import('./scenarios.js').Ligne} l
 * @param {number} taux
 */
function facteur(l, taux) {
  if (l.n === 0 || taux === 0) return 1;
  return Math.pow(1 + taux, l.fin ? l.n : l.n - 0.5);
}

/**
 * Lance la simulation des deux scénarios.
 * @param {Partial<Entrees>} entrees
 * @param {import('../../lib/params.js').ParametresParAnnee} parametres
 */
export function simulate(entrees, parametres) {
  const e = normaliser(entrees);
  const valeurs = valeursParAnnee(e, parametres);
  const taux = valeurs[0]['calcul.tauxActualisation'] || 0;
  const pfu = valeurs[0]['pfu.taux'];
  const A = scenarioA(e, valeurs);
  const B = scenarioB(e, valeurs);
  for (const s of [A, B]) for (const l of s.lignes) l.montantActualise = l.montant / facteur(l, taux);
  return { entrees: e, valeurs, A, B, pfu, tauxActualisation: taux, alertes: alertes(e, valeurs, A, B) };
}

/** @typedef {ReturnType<typeof simulate>} Resultat */

/**
 * Poids appliqués aux coûts de la personne et de la société selon la vue.
 * @param {Vue} vue
 * @param {number} pfu
 * @returns {{personne: number, societe: number}}
 */
export function poidsVue(vue, pfu) {
  switch (vue) {
    case 'personne': return { personne: 1, societe: 0 };
    case 'societe': return { personne: 0, societe: 1 };
    case 'associe': return { personne: 1, societe: 1 - pfu };
    default: return { personne: 1, societe: 1 };
  }
}

/**
 * Coût d'un ensemble de lignes dans une vue (montants actualisés).
 * @param {import('./scenarios.js').Ligne[]} lignes
 * @param {Vue} vue
 * @param {number} pfu
 */
export function coutLignes(lignes, vue, pfu) {
  const w = poidsVue(vue, pfu);
  return lignes.reduce((s, l) => s + (l.montantActualise ?? l.montant) * w[l.payeur], 0);
}

/**
 * Synthèse comparative pour une vue.
 * @param {Resultat} r
 * @param {Vue} vue
 */
export function synthese(r, vue) {
  const coutA = coutLignes(r.A.lignes, vue, r.pfu);
  const coutB = coutLignes(r.B.lignes, vue, r.pfu);
  const ecart = coutA - coutB;
  const egalite = Math.abs(ecart) < 0.005;
  // Économie relative : écart rapporté au coût du scénario le plus cher (null si ce coût n'est pas positif)
  const plusCher = Math.max(coutA, coutB);
  return {
    vue,
    coutA,
    coutB,
    ecart,
    ecartPct: egalite ? 0 : (plusCher > 0.005 ? Math.abs(ecart) / plusCher : null),
    moinsCouteux: egalite ? 'egalite' : (ecart > 0 ? 'B' : 'A'),
    personne: { A: coutLignes(r.A.lignes, 'personne', r.pfu), B: coutLignes(r.B.lignes, 'personne', r.pfu) },
    societe: { A: coutLignes(r.A.lignes, 'societe', r.pfu), B: coutLignes(r.B.lignes, 'societe', r.pfu) },
  };
}

/** Postes du graphique, dans l'ordre d'empilement. */
export const POSTES = /** @type {const} */ (['achat', 'frais', 'ik', 'is', 'cotisations', 'ir', 'revente']);

/**
 * Totaux par poste dans une vue.
 * @param {import('./scenarios.js').Ligne[]} lignes
 * @param {Vue} vue
 * @param {number} pfu
 * @returns {Record<string, number>}
 */
export function totauxParPoste(lignes, vue, pfu) {
  /** @type {Record<string, number>} */
  const t = Object.fromEntries(POSTES.map((p) => [p, 0]));
  const w = poidsVue(vue, pfu);
  for (const l of lignes) t[l.poste] += (l.montantActualise ?? l.montant) * w[l.payeur];
  return t;
}

/**
 * Points à valider (cahier des charges §9) qui influencent le résultat.
 * @param {Entrees} e
 * @param {Record<string, any>[]} valeurs
 * @param {import('./scenarios.js').Scenario} A
 * @param {import('./scenarios.js').Scenario} B
 * @returns {{point: number, cle: string, message: string}[]}
 */
function alertes(e, valeurs, A, B) {
  if (e.compat) return [];
  const liste = [];
  if (A.annees.some((a) => a.partNonDeductible > 0) && e.deplacementsJustifies) {
    liste.push({ point: 1, cle: 'ik.estimerPartNonDeductible', message: 'La part non déductible des indemnités est une estimation, faute de méthode de calcul officielle.' });
  }
  if (e.statut === 'tns' && valeurs.some((v, i) => abattementActif(e.anneeDebut + i, e.ecoScore, v))) {
    const actif = valeurs[0]['aen.abattementTNS'];
    liste.push({ point: 2, cle: 'aen.abattementTNS', message: `L'abattement électrique est ${actif ? 'appliqué' : 'écarté'} pour le gérant majoritaire : son application à un TNS n'est pas confirmée.` });
  }
  if (e.electricitePriseEnCharge && B.annees.some((a) => a.aen && a.aen.methode === 'reel')) {
    const exclue = valeurs[0]['aen.electriciteExclue'];
    liste.push({ point: 3, cle: 'aen.electriciteExclue', message: `L'électricité payée par la société est ${exclue ? 'exclue de' : 'ajoutée à'} l'avantage en nature : règle à confirmer auprès de l'Urssaf.` });
  }
  if (B.infos.amortNonDeduits > 0.005) {
    liste.push({ point: 4, cle: 'cession.methode', message: 'Une partie de l’amortissement n’est pas déductible : le calcul de l’impôt sur la cession reste à valider.' });
  }
  if (B.annees.some((a) => a.aen && a.aen.aen > 0)) {
    liste.push({ point: 5, cle: 'social.tauxPatronalAEN', message: 'Les taux de cotisations utilisés sont indicatifs : remplacez-les par vos taux réels.' });
  }
  if (A.annees.some((a) => a.ik > 0)) {
    liste.push({ point: 6, cle: 'ik.bareme', message: 'Le barème kilométrique applicable aux revenus 2026 n’est pas encore publié : le dernier barème connu est utilisé.' });
  }
  return liste;
}

/**
 * Erreurs bloquantes et avertissements sur les entrées.
 * @param {Partial<Entrees>} entrees
 * @param {import('../../lib/params.js').ParametresParAnnee} parametres
 * @returns {{erreurs: {champ: string, message: string}[], avertissements: {code: string, message: string}[]}}
 */
export function valider(entrees, parametres) {
  const e = normaliser(entrees);
  const erreurs = [];
  const avertissements = [];
  const v = valeursPourAnnee(parametres, e.anneeDebut, e.surcharges);
  const base = e.traitementPrimeSociete === 'reduction' ? e.prix - e.primeSociete : e.prix;

  if (!(e.prix > 0)) erreurs.push({ champ: 'prix', message: 'Le prix d’achat doit être supérieur à zéro.' });
  if (e.kmPro > e.kmTotal) erreurs.push({ champ: 'kmPro', message: 'Les kilomètres professionnels ne peuvent pas dépasser le kilométrage total.' });
  if (e.primeParticulier > e.prix) erreurs.push({ champ: 'primeParticulier', message: 'L’aide dépasse le prix du véhicule.' });
  if (e.primeSociete > e.prix) erreurs.push({ champ: 'primeSociete', message: 'L’aide dépasse le prix du véhicule.' });
  if (e.batterie > base) erreurs.push({ champ: 'batterie', message: 'Le prix de la batterie dépasse la base amortissable.' });
  if (e.benefice < 0 && !e.confirmationBeneficeNegatif) erreurs.push({ champ: 'benefice', message: 'Le bénéfice saisi est négatif : cochez la case de confirmation pour continuer.' });
  if (!(e.duree >= 1)) erreurs.push({ champ: 'duree', message: 'La durée de détention doit être d’au moins un an.' });

  if (e.revente > 1.5 * e.prix) avertissements.push({ code: 'revente', message: 'Le prix de revente dépasse 150 % du prix d’achat : vérifiez la saisie.' });
  if (e.kmTotal === 0) avertissements.push({ code: 'kmZero', message: 'Kilométrage nul : les frais de recharge et les indemnités sont à zéro.' });
  if (!e.ecoScore) avertissements.push({ code: 'ecoScore', message: 'Véhicule sans éco-score : aucun abattement électrique sur l’avantage en nature.' });
  const finAbattement = Number(String(v['aen.abattementFin']).slice(0, 4));
  if (e.anneeDebut + e.duree - 1 > finAbattement) avertissements.push({ code: 'finAbattement', message: `La détention se prolonge après ${finAbattement} : l’abattement électrique disparaît pour les années suivantes.` });
  if (e.traitementPrimeSociete === 'imposable' && e.primeSociete > 0) avertissements.push({ code: 'primeImposable', message: 'Prime imposable pour la société : ce traitement est à confirmer avec votre expert-comptable.' });
  if (e.prix > v['amort.plafondVE']) avertissements.push({ code: 'plafond', message: `Prix supérieur à ${formatEuro(v['amort.plafondVE'])} : une part des indemnités est estimée non déductible (scénario A) et une part de l’amortissement n’est pas déductible (scénario B).` });
  return { erreurs, avertissements };
}
