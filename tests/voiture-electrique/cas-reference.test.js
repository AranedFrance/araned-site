// Cas de test T1 à T8 du cahier des charges (§8) : tests de non-régression.
import { describe, it, expect } from 'vitest';
import { parametres, valeurs2026 } from '../helpers.js';
import { simulate, synthese } from '../../outils/voiture-electrique/engine/simulate.js';
import { indemnitesKm, partNonDeductibleIK } from '../../outils/voiture-electrique/engine/ik.js';
import { aenForfait, aenReel } from '../../outils/voiture-electrique/engine/aen.js';
import { economieIS, baremeIS } from '../../outils/lib/is.js';

const P = parametres();
const v = valeurs2026();

describe('T1 — mode compatibilité, valeurs par défaut', () => {
  const r = simulate({ compat: true }, P);
  const s = synthese(r, 'consolide');

  it('indemnités kilométriques annuelles : 5 954 €', () => {
    expect(r.A.annees[0].ik).toBeCloseTo(5954, 2);
  });
  it('frais cumulés : 10 325 €', () => {
    const frais = r.A.annees.reduce((t, a) => t + a.frais, 0);
    expect(frais).toBeCloseTo(10325, 2);
  });
  it('coût consolidé A : 22 882,50 €', () => {
    expect(s.coutA).toBeCloseTo(22882.5, 2);
  });
  it('coût consolidé B : 24 743,75 €', () => {
    expect(s.coutB).toBeCloseTo(24743.75, 2);
  });
});

describe('T2 — avantage au forfait, véhicule éco-scoré, 2026', () => {
  it('38 000 € → brut 5 700 €, abattement 3 990 €, avantage 1 710 €', () => {
    const a = aenForfait({ prix: 38000, age: 1, annee: 2026, ecoScore: true }, v);
    expect(a.brut).toBeCloseTo(5700, 2);
    expect(a.abattement).toBeCloseTo(3990, 2);
    expect(a.aen).toBeCloseTo(1710, 2);
  });
});

describe('T3 — avantage au forfait, plafond atteint', () => {
  it('50 000 € → brut 7 500 €, abattement plafonné 4 641,60 €, avantage 2 858,40 €', () => {
    const a = aenForfait({ prix: 50000, age: 1, annee: 2026, ecoScore: true }, v);
    expect(a.brut).toBeCloseTo(7500, 2);
    expect(a.abattement).toBeCloseTo(4641.6, 2);
    expect(a.aen).toBeCloseTo(2858.4, 2);
  });
});

describe('T4 — avantage au réel, assimilé salarié', () => {
  it('brut 3 955,56 €, abattement 1 977,78 €, avantage 1 977,78 €', () => {
    const a = aenReel({ prix: 38000, age: 1, annee: 2026, ecoScore: true, assurance: 800, entretien: 500, kmPrives: 8000, kmTotal: 18000, electricitePrivee: 0, abattementAutorise: true }, v);
    expect(a.brut).toBeCloseTo(3955.56, 2);
    expect(a.abattement).toBeCloseTo(1977.78, 2);
    expect(a.aen).toBeCloseTo(1977.78, 2);
  });
  it('en mode automatique, le forfait (1 710 €) est retenu', () => {
    const r = simulate({ statut: 'assimile', methodeAEN: 'auto' }, P);
    expect(r.B.annees[0].aen.methode).toBe('forfait');
    expect(r.B.annees[0].aen.aen).toBeCloseTo(1710, 2);
  });
});

describe('T5 — avantage au réel, TNS, sans abattement', () => {
  it('coût annuel 9 000 €, 40 % d’usage privé → 3 600 €', () => {
    // 40 000 × 20 % + 600 + 400 = 9 000 € ; 7 200 km privés sur 18 000 = 40 %
    const a = aenReel({ prix: 40000, age: 1, annee: 2026, ecoScore: true, assurance: 600, entretien: 400, kmPrives: 7200, kmTotal: 18000, electricitePrivee: 0, abattementAutorise: v['aen.abattementTNS'] }, v);
    expect(a.aen).toBeCloseTo(3600, 2);
  });
  it('le TNS est évalué au réel, sans abattement par défaut', () => {
    const r = simulate({ statut: 'tns', methodeAEN: 'forfait' }, P);
    expect(r.B.annees[0].aen.methode).toBe('reel');
    expect(r.B.annees[0].aen.abattement).toBe(0);
  });
});

describe('T6 — économie d’IS en différentiel (déduction de 6 000 €)', () => {
  const eligible = baremeIS(v, true);
  it.each([[30000, 900], [45000, 1150], [60000, 1500]])('bénéfice %i € → économie %i €', (benefice, attendu) => {
    expect(economieIS(benefice, 6000, eligible)).toBeCloseTo(attendu, 2);
  });
  it('société non éligible au taux réduit → 1 500 €', () => {
    expect(economieIS(30000, 6000, baremeIS(v, false))).toBeCloseTo(1500, 2);
  });
});

describe('T7 — part non déductible des indemnités', () => {
  it('38 000 €, revente 18 000 €, 5 ans, 10 000 km pro sur 18 000 → 467,84 €/an', () => {
    const pnd = partNonDeductibleIK({ prix: 38000, revente: 18000, duree: 5, kmPro: 10000, kmTotal: 18000, plafond: v['amort.plafondVE'] });
    expect(pnd).toBeCloseTo(467.84, 2);
  });
  it('est reprise dans la simulation', () => {
    const r = simulate({}, P);
    expect(r.A.annees[0].partNonDeductible).toBeCloseTo(467.84, 2);
    expect(r.A.annees[0].ikDeductibles).toBeCloseTo(5954 - 467.84, 1);
  });
});

describe('T8 — fin de l’abattement électrique', () => {
  it('avantage 1 710 € en 2026 et 2027, puis 5 700 € de 2028 à 2030', () => {
    const r = simulate({ anneeDebut: 2026, duree: 5, prix: 38000, methodeAEN: 'forfait' }, P);
    const aen = r.B.annees.map((a) => [a.annee, Math.round(a.aen.aen * 100) / 100]);
    expect(aen).toEqual([[2026, 1710], [2027, 1710], [2028, 5700], [2029, 5700], [2030, 5700]]);
  });
});

it('barème : 5 CV, 10 000 km → 5 954 €', () => {
  expect(indemnitesKm(10000, 5, v['ik.bareme'])).toBeCloseTo(5954, 2);
});
