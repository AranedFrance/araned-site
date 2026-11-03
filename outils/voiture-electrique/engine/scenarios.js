// @ts-check
/**
 * Construction des flux des deux scénarios, année par année.
 * Chaque flux est une « ligne » : un coût positif, un gain négatif, porté par la personne ou par la société.
 */
import { economieIS, baremeIS } from '../../lib/is.js';
import { indemnitesKm, partNonDeductibleIK } from './ik.js';
import { planAmortissement, resultatCession } from './depreciation.js';
import { aenForfait, aenReel } from './aen.js';
import { coutAEN } from './social.js';

/** @typedef {import('./simulate.js').Entrees} Entrees */
/** @typedef {'achat'|'frais'|'ik'|'is'|'cotisations'|'ir'|'revente'} Poste */

/**
 * @typedef {Object} Ligne
 * @property {string} cle        identifiant de la ligne (libellé, formule et source côté interface)
 * @property {Poste} poste
 * @property {'personne'|'societe'} payeur
 * @property {number} n          année de détention (0 = achat)
 * @property {boolean} [fin]     flux daté de la fin de l'année n (revente)
 * @property {number} montant
 * @property {number} [montantActualise]
 */

/**
 * @typedef {Object} Scenario
 * @property {Ligne[]} lignes
 * @property {Record<string, any>[]} annees   valeurs intermédiaires par année (tableau détaillé)
 * @property {Record<string, any>} infos      valeurs calculées une fois (cession, base fiscale…)
 */

/**
 * Coût annuel de la recharge (TTC).
 * @param {Entrees} e
 */
export function coutRecharge(e) {
  return e.kmTotal * e.consoKwh100 / 100 * e.prixKwh;
}

/**
 * @param {Ligne[]} lignes
 * @returns {(cle: string, poste: Poste, payeur: 'personne'|'societe', n: number, montant: number, fin?: boolean) => void}
 */
function ajouteur(lignes) {
  return (cle, poste, payeur, n, montant, fin) => {
    /** @type {Ligne} */
    const l = { cle, poste, payeur, n, montant };
    if (fin) l.fin = true;
    lignes.push(l);
  };
}

/**
 * Scénario A : achat personnel, indemnités kilométriques versées par la société.
 * @param {Entrees} e
 * @param {Record<string, any>[]} valeurs  paramètres de chaque année de détention (index n − 1)
 * @returns {Scenario}
 */
export function scenarioA(e, valeurs) {
  /** @type {Ligne[]} */
  const lignes = [];
  const add = ajouteur(lignes);
  const annees = [];
  const recharge = coutRecharge(e);
  const frais = e.assurance + e.entretien + recharge + e.autresFrais;

  add('achat', 'achat', 'personne', 0, e.prix);
  if (e.primeParticulier) add('primeParticulier', 'achat', 'personne', 0, -e.primeParticulier);

  for (let n = 1; n <= e.duree; n++) {
    const v = valeurs[n - 1];
    const ik = indemnitesKm(e.kmPro, e.cv, v['ik.bareme'], v['ik.revalorisation']);
    const pnd = !e.compat && v['ik.estimerPartNonDeductible']
      ? Math.min(ik, partNonDeductibleIK({ prix: e.prix, revente: e.revente, duree: e.duree, kmPro: e.kmPro, kmTotal: e.kmTotal, plafond: v['amort.plafondVE'] }))
      : 0;
    const deductible = e.deplacementsJustifies ? ik - pnd : 0;
    const eco = economieIS(e.benefice, deductible, baremeIS(v, e.eligibleTauxReduit, e.compat));

    add('fraisPersonne', 'frais', 'personne', n, frais);
    add('ikPercues', 'ik', 'personne', n, -ik);
    add('ikVersees', 'ik', 'societe', n, ik);
    add('economieIS', 'is', 'societe', n, -eco);
    annees.push({ n, annee: e.anneeDebut + n - 1, recharge, frais, ik, partNonDeductible: pnd, ikDeductibles: deductible, economieIS: eco });
  }
  add('revente', 'revente', 'personne', e.duree, -e.revente, true);
  return { lignes, annees, infos: { recharge, frais } };
}

/**
 * Méthode d'évaluation de l'avantage retenue pour une année.
 * @param {Entrees} e
 * @param {import('./aen.js').EvaluationAEN} forfait
 * @param {import('./aen.js').EvaluationAEN} reel
 */
function choisirAEN(e, forfait, reel) {
  if (e.statut === 'tns' || e.methodeAEN === 'reel') return reel;
  if (e.methodeAEN === 'forfait') return forfait;
  return reel.aen < forfait.aen ? reel : forfait;
}

/**
 * Scénario B : achat par la société, avantage en nature pour la personne.
 * @param {Entrees} e
 * @param {Record<string, any>[]} valeurs
 * @returns {Scenario}
 */
export function scenarioB(e, valeurs) {
  /** @type {Ligne[]} */
  const lignes = [];
  const add = ajouteur(lignes);
  const annees = [];
  const N = e.duree;
  const base = e.traitementPrimeSociete === 'reduction' ? e.prix - e.primeSociete : e.prix;
  const plan = planAmortissement({ base, batterie: e.batterie, plafond: valeurs[0]['amort.plafondVE'], dureeAmort: e.dureeAmort, duree: N });
  const recharge = coutRecharge(e);
  const partPro = e.kmTotal > 0 ? Math.min(e.kmPro / e.kmTotal, 1) : 0;
  const kmPrives = Math.max(e.kmTotal - e.kmPro, 0);
  const rechargeSocieteTTC = e.electricitePriseEnCharge ? recharge : recharge * partPro;
  const rechargePrivee = recharge - rechargeSocieteTTC;
  /** @type {Record<string, any>} */
  const infos = { base, baseFiscale: plan.baseFiscale, vnc: plan.vnc, amortNonDeduits: plan.amortNonDeduits, recharge };

  add('achat', 'achat', 'societe', 0, e.prix);
  if (e.primeSociete) add('primeSociete', 'achat', 'societe', 0, -e.primeSociete);

  for (let n = 1; n <= N; n++) {
    const v = valeurs[n - 1];
    const annee = e.anneeDebut + n - 1;
    const tva = v['tva.taux'];
    const recupElec = e.compat ? 0 : tva * v['tva.recuperableElectricite'];
    const recupVeh = e.compat ? 0 : tva * v['tva.recuperableVehiculeEtEntretien'];
    const fraisSociete = e.assurance + (e.entretien + e.autresFrais) / (1 + recupVeh) + rechargeSocieteTTC / (1 + recupElec);
    add('fraisSociete', 'frais', 'societe', n, fraisSociete);
    if (rechargePrivee > 0) add('rechargePrivee', 'frais', 'personne', n, rechargePrivee);

    /** @type {Record<string, any>} */
    const detail = { n, annee, fraisSociete, dotationComptable: plan.dotations[n - 1].comptable, dotationDeductible: plan.dotations[n - 1].deductible };
    let cotisationsSociete = 0;
    if (!e.compat) {
      const electriciteAEN = !v['aen.electriciteExclue'] && e.electricitePriseEnCharge && e.kmTotal > 0
        ? recharge * kmPrives / e.kmTotal
        : 0;
      const forfait = aenForfait({ prix: e.prix, age: n, annee, ecoScore: e.ecoScore }, v);
      const reel = aenReel({
        prix: e.prix, age: n, annee, ecoScore: e.ecoScore, assurance: e.assurance, entretien: e.entretien,
        kmPrives, kmTotal: e.kmTotal, electricitePrivee: electriciteAEN,
        abattementAutorise: e.statut !== 'tns' || Boolean(v['aen.abattementTNS']),
      }, v);
      const retenu = choisirAEN(e, forfait, reel);
      const cout = coutAEN({ aen: retenu.aen, statut: e.statut, abattementIR: e.abattementIR, cotisationsTNSParSociete: e.cotisationsTNSParSociete }, v);
      cotisationsSociete = cout.cotisationsSociete;
      if (cout.cotisationsSociete) add('cotisationsSociete', 'cotisations', 'societe', n, cout.cotisationsSociete);
      if (cout.cotisationsPersonne) add('cotisationsPersonne', 'cotisations', 'personne', n, cout.cotisationsPersonne);
      if (cout.ir) add('irAEN', 'ir', 'personne', n, cout.ir);
      Object.assign(detail, { aenForfait: forfait, aenReel: reel, aen: retenu, ...cout });
    }

    const bareme = baremeIS(v, e.eligibleTauxReduit, e.compat);
    const charge = plan.dotations[n - 1].deductible + fraisSociete + cotisationsSociete;
    const eco = economieIS(e.benefice, charge, bareme);
    add('economieIS', 'is', 'societe', n, -eco);
    Object.assign(detail, { chargeDeductible: charge, economieIS: eco });

    const beneficeApres = e.benefice - charge;
    if (n === 1 && e.traitementPrimeSociete === 'imposable' && e.primeSociete > 0) {
      const isPrime = economieIS(beneficeApres + e.primeSociete, e.primeSociete, bareme);
      add('isPrime', 'is', 'societe', n, isPrime);
      detail.isPrime = isPrime;
    }
    if (n === N) {
      const cession = resultatCession({ revente: e.revente, vnc: plan.vnc, amortNonDeduits: plan.amortNonDeduits, methode: v['cession.methode'] });
      const isCession = economieIS(beneficeApres + cession.resultatImposable, cession.resultatImposable, bareme);
      add('isCession', 'is', 'societe', n, isCession);
      Object.assign(infos, cession, { isCession });
      detail.isCession = isCession;
    }
    annees.push(detail);
  }
  add('revente', 'revente', 'societe', N, -e.revente, true);
  return { lignes, annees, infos };
}
