// Tests complémentaires du moteur : vues, actualisation, cession, statuts, validations, alertes.
import { describe, it, expect } from 'vitest';
import { parametres, valeurs2026 } from '../helpers.js';
import { simulate, synthese, totauxParPoste, poidsVue, valider, normaliser, POSTES } from '../../outils/voiture-electrique/engine/simulate.js';
import { indemnitesKm, partNonDeductibleIK } from '../../outils/voiture-electrique/engine/ik.js';
import { planAmortissement, resultatCession } from '../../outils/voiture-electrique/engine/depreciation.js';
import { coutAEN } from '../../outils/voiture-electrique/engine/social.js';
import { aenForfait, aenReel } from '../../outils/voiture-electrique/engine/aen.js';

const P = parametres();
const v = valeurs2026();
const somme = (lignes, cle) => lignes.filter((l) => l.cle === cle).reduce((s, l) => s + l.montant, 0);

describe('indemnités kilométriques', () => {
  it('applique chaque tranche du barème', () => {
    expect(indemnitesKm(5000, 5, v['ik.bareme'])).toBeCloseTo(5000 * 0.763, 6);
    expect(indemnitesKm(25000, 5, v['ik.bareme'])).toBeCloseTo(25000 * 0.512, 6);
  });
  it('borne la puissance fiscale et gère zéro km', () => {
    expect(indemnitesKm(1000, 9, v['ik.bareme'])).toBeCloseTo(836, 6);
    expect(indemnitesKm(1000, 2, v['ik.bareme'])).toBeCloseTo(635, 6);
    expect(indemnitesKm(0, 5, v['ik.bareme'])).toBe(0);
  });
  it('applique la revalorisation', () => {
    expect(indemnitesKm(10000, 5, v['ik.bareme'], 0.1)).toBeCloseTo(5954 * 1.1, 6);
    const r = simulate({ surcharges: { 'ik.revalorisation': 0.1 } }, P);
    expect(r.A.annees[0].ik).toBeCloseTo(5954 * 1.1, 6);
  });
  it('pas de part non déductible sous le plafond', () => {
    expect(partNonDeductibleIK({ prix: 30000, revente: 10000, duree: 5, kmPro: 1, kmTotal: 2, plafond: 30000 })).toBe(0);
  });
  it('la part non déductible peut être désactivée', () => {
    const r = simulate({ surcharges: { 'ik.estimerPartNonDeductible': false } }, P);
    expect(r.A.annees[0].partNonDeductible).toBe(0);
    expect(r.alertes.map((a) => a.point)).not.toContain(1);
  });
  it('déplacements non justifiés : aucune économie d’IS sur les indemnités', () => {
    const r = simulate({ deplacementsJustifies: false }, P);
    expect(r.A.annees[0].economieIS).toBe(0);
  });
});

describe('amortissement et cession', () => {
  it('limite la base fiscale au plafond, batterie en sus', () => {
    const p = planAmortissement({ base: 40000, batterie: 8000, plafond: 30000, dureeAmort: 5, duree: 5 });
    expect(p.baseFiscale).toBe(38000);
    expect(p.amortNonDeduits).toBeCloseTo(2000, 6);
  });
  it('cession avant la fin de l’amortissement', () => {
    const p = planAmortissement({ base: 38000, batterie: 0, plafond: 30000, dureeAmort: 5, duree: 3 });
    expect(p.vnc).toBeCloseTo(38000 - 3 * 7600, 6);
    expect(p.dotations).toHaveLength(3);
  });
  it('détention au-delà de la durée d’amortissement', () => {
    const p = planAmortissement({ base: 38000, batterie: 0, plafond: 30000, dureeAmort: 4, duree: 6 });
    expect(p.dotations[5]).toEqual({ comptable: 0, deductible: 0 });
    expect(p.vnc).toBeCloseTo(0, 6);
  });
  it('plus-value : méthode d’origine et variante de réintégration', () => {
    expect(resultatCession({ revente: 18000, vnc: 0, amortNonDeduits: 8000, methode: 'origine' }).resultatImposable).toBe(18000);
    expect(resultatCession({ revente: 18000, vnc: 0, amortNonDeduits: 8000, methode: 'reintegration' }).resultatImposable).toBe(10000);
  });
  it('moins-value limitée par les amortissements non déduits', () => {
    expect(resultatCession({ revente: 5000, vnc: 10000, amortNonDeduits: 3000, methode: 'origine' }).resultatImposable).toBe(-2000);
    expect(resultatCession({ revente: 5000, vnc: 10000, amortNonDeduits: 8000, methode: 'origine' }).resultatImposable).toBe(0);
  });
  it('la méthode de cession se règle par surcharge', () => {
    const a = simulate({}, P);
    const b = simulate({ surcharges: { 'cession.methode': 'reintegration' } }, P);
    expect(b.B.infos.isCession).toBeLessThan(a.B.infos.isCession);
  });
});

describe('avantage en nature et coût social', () => {
  it('forfait et réel au-delà de 5 ans', () => {
    expect(aenForfait({ prix: 40000, age: 6, annee: 2032, ecoScore: true }, v).aen).toBeCloseTo(4000, 6);
    const r = aenReel({ prix: 40000, age: 6, annee: 2032, ecoScore: true, assurance: 0, entretien: 0, kmPrives: 1, kmTotal: 1, electricitePrivee: 0, abattementAutorise: true }, v);
    expect(r.aen).toBeCloseTo(4000, 6);
  });
  it('réel sans kilométrage : avantage nul hors électricité', () => {
    expect(aenReel({ prix: 40000, age: 1, annee: 2026, ecoScore: false, assurance: 0, entretien: 0, kmPrives: 0, kmTotal: 0, electricitePrivee: 0, abattementAutorise: true }, v).aen).toBe(0);
  });
  it('assimilé salarié : cotisations patronales et salariales, IR après 10 %', () => {
    const c = coutAEN({ aen: 1000, statut: 'assimile', abattementIR: true, cotisationsTNSParSociete: true }, v);
    expect(c.cotisationsSociete).toBeCloseTo(450, 6);
    expect(c.cotisationsPersonne).toBeCloseTo(220, 6);
    expect(c.ir).toBeCloseTo(270, 6);
  });
  it('TNS : cotisations prises en charge par la société ou par la personne', () => {
    const s = coutAEN({ aen: 1000, statut: 'tns', abattementIR: false, cotisationsTNSParSociete: true }, v);
    expect([s.cotisationsSociete, s.cotisationsPersonne, s.ir]).toEqual([450, 0, 300]);
    const p = coutAEN({ aen: 1000, statut: 'tns', abattementIR: false, cotisationsTNSParSociete: false }, v);
    expect([p.cotisationsSociete, p.cotisationsPersonne, p.ir]).toEqual([0, 450, 300]);
  });
  it('abattement TNS activable', () => {
    const r = simulate({ statut: 'tns', surcharges: { 'aen.abattementTNS': true } }, P);
    expect(r.B.annees[0].aen.abattement).toBeGreaterThan(0);
    expect(r.alertes.find((a) => a.point === 2).message).toMatch(/appliqué/);
  });
  it('TNS sans abattement : alerte « écarté »', () => {
    const r = simulate({ statut: 'tns' }, P);
    expect(r.alertes.find((a) => a.point === 2).message).toMatch(/écarté/);
    expect(r.alertes.find((a) => a.point === 3).message).toMatch(/exclue/);
  });
  it('méthode réel imposée et électricité incluse si non exclue', () => {
    const sans = simulate({ methodeAEN: 'reel' }, P);
    const avec = simulate({ methodeAEN: 'reel', surcharges: { 'aen.electriciteExclue': false } }, P);
    expect(avec.B.annees[0].aen.brut - sans.B.annees[0].aen.brut).toBeCloseTo(765 * 8000 / 18000, 6);
    expect(avec.alertes.find((a) => a.point === 3).message).toMatch(/ajoutée/);
  });
  it('mode automatique : retient le réel s’il est plus faible', () => {
    const r = simulate({ kmPro: 17000, methodeAEN: 'auto' }, P);
    expect(r.B.annees[0].aen.methode).toBe('reel');
  });
  it('électricité privée non prise en charge : payée par la personne', () => {
    const r = simulate({ electricitePriseEnCharge: false }, P);
    expect(somme(r.B.lignes, 'rechargePrivee')).toBeCloseTo(5 * 765 * 8000 / 18000, 6);
  });
});

describe('scénario B : TVA, primes, IS', () => {
  it('récupère la TVA sur l’électricité hors mode compatibilité', () => {
    const r = simulate({}, P);
    expect(r.B.annees[0].fraisSociete).toBeCloseTo(800 + 500 + 765 / 1.2, 6);
  });
  it('prime en réduction du prix : base amortissable diminuée', () => {
    const r = simulate({ primeSociete: 2000, traitementPrimeSociete: 'reduction' }, P);
    expect(r.B.infos.base).toBe(36000);
  });
  it('prime imposable : IS l’année 1', () => {
    const r = simulate({ primeSociete: 2000, traitementPrimeSociete: 'imposable' }, P);
    expect(r.B.annees[0].isPrime).toBeGreaterThan(0);
    expect(r.B.infos.base).toBe(38000);
  });
  it('prime nette d’impôt : pas d’IS', () => {
    const r = simulate({ primeSociete: 2000, traitementPrimeSociete: 'nette' }, P);
    expect(r.B.annees[0].isPrime).toBeUndefined();
    expect(somme(r.B.lignes, 'primeSociete')).toBe(-2000);
  });
});

describe('vues et agrégation', () => {
  const r = simulate({ primeParticulier: 1000 }, P);
  it('le consolidé est la somme personne + société', () => {
    const s = synthese(r, 'consolide');
    expect(s.coutA).toBeCloseTo(s.personne.A + s.societe.A, 6);
    expect(s.coutB).toBeCloseTo(s.personne.B + s.societe.B, 6);
    expect(['A', 'B']).toContain(s.moinsCouteux);
  });
  it('vue associé : coût société pondéré par (1 − PFU)', () => {
    const s = synthese(r, 'associe');
    expect(s.coutA).toBeCloseTo(s.personne.A + s.societe.A * (1 - 0.314), 6);
  });
  it('poids des vues', () => {
    expect(poidsVue('personne', 0.3)).toEqual({ personne: 1, societe: 0 });
    expect(poidsVue('societe', 0.3)).toEqual({ personne: 0, societe: 1 });
  });
  it('totaux par poste cohérents avec le coût total', () => {
    const t = totauxParPoste(r.B.lignes, 'consolide', r.pfu);
    expect(Object.keys(t)).toEqual([...POSTES]);
    expect(Object.values(t).reduce((a, b) => a + b, 0)).toBeCloseTo(synthese(r, 'consolide').coutB, 6);
  });
  it('égalité détectée', () => {
    const s = synthese({ A: { lignes: [] }, B: { lignes: [] }, pfu: 0 }, 'consolide');
    expect(s.moinsCouteux).toBe('egalite');
    expect(s.ecartPct).toBe(0);
  });
  it('écart en % du scénario le plus cher', () => {
    const s = synthese(r, 'consolide');
    expect(s.ecartPct).toBeCloseTo(Math.abs(s.ecart) / Math.max(s.coutA, s.coutB), 10);
    const negatif = synthese({ A: { lignes: [{ montant: -100, payeur: 'personne' }] }, B: { lignes: [{ montant: -300, payeur: 'personne' }] }, pfu: 0 }, 'consolide');
    expect(negatif.ecartPct).toBeNull();
  });
  it('actualisation : flux en milieu d’année, revente en fin de période', () => {
    const a = simulate({ surcharges: { 'calcul.tauxActualisation': 0.03 } }, P);
    const revente = a.A.lignes.find((l) => l.cle === 'revente');
    expect(revente.montantActualise).toBeCloseTo(-18000 / 1.03 ** 5, 6);
    const frais1 = a.A.lignes.find((l) => l.cle === 'fraisPersonne' && l.n === 1);
    expect(frais1.montantActualise).toBeCloseTo(2065 / 1.03 ** 0.5, 6);
    const achat = a.A.lignes.find((l) => l.cle === 'achat');
    expect(achat.montantActualise).toBe(38000);
  });
});

describe('alertes (points à valider)', () => {
  it('liste les points qui influencent le résultat par défaut (le réel est retenu après 2027)', () => {
    const points = simulate({}, P).alertes.map((a) => a.point);
    expect(points).toEqual([1, 3, 4, 5, 6]);
  });
  it('aucune alerte en mode compatibilité', () => {
    expect(simulate({ compat: true }, P).alertes).toEqual([]);
  });
});

describe('validations', () => {
  it('aucune erreur avec les valeurs par défaut', () => {
    const r = valider({}, P);
    expect(r.erreurs).toEqual([]);
    expect(r.avertissements.map((a) => a.code)).toEqual(['finAbattement', 'plafond']);
  });
  it('erreurs bloquantes', () => {
    const r = valider({ prix: 0, kmPro: 20000, primeParticulier: 1, primeSociete: 1, batterie: 10, benefice: -1, duree: 0 }, P);
    expect(r.erreurs.map((x) => x.champ)).toEqual(['prix', 'kmPro', 'primeParticulier', 'primeSociete', 'batterie', 'benefice', 'duree']);
  });
  it('bénéfice négatif confirmé', () => {
    expect(valider({ benefice: -1, confirmationBeneficeNegatif: true }, P).erreurs).toEqual([]);
  });
  it('avertissements', () => {
    const r = valider({ prix: 20000, revente: 31000, kmTotal: 0, kmPro: 0, ecoScore: false, primeSociete: 100, traitementPrimeSociete: 'imposable', duree: 2 }, P);
    expect(r.avertissements.map((a) => a.code)).toEqual(['revente', 'kmZero', 'ecoScore', 'primeImposable']);
  });
  it('normaliser complète les entrées', () => {
    expect(normaliser({ prix: 1 }).duree).toBe(5);
  });
});

describe('paramètres multi-années', () => {
  it('une année sans fichier reprend le dernier fichier connu', () => {
    const P2 = { 2026: P[2026], 2027: structuredClone(P[2026]) };
    P2[2027].parametres['is.tauxNormal'].valeur = 0.5;
    const r = simulate({ compat: true, duree: 3 }, P2);
    expect(r.valeurs[0]['is.tauxNormal']).toBe(0.25);
    expect(r.valeurs[1]['is.tauxNormal']).toBe(0.5);
    expect(r.valeurs[2]['is.tauxNormal']).toBe(0.5);
  });
});
