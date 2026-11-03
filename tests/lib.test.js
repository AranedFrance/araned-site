// Bibliothèque commune aux outils.
import { describe, it, expect } from 'vitest';
import { parametres } from './helpers.js';
import { impotSocietes } from '../outils/lib/is.js';
import { formatEuro, formatEuroCentimes, formatNombre, formatPourcent, formatDate, formatNombreCSV } from '../outils/lib/format.js';
import { chargerParametres, fichierPourAnnee, valeursPourAnnee, parametresARevoir, derniereVerification, joursEntre, aujourdhuiISO } from '../outils/lib/params.js';

const espaces = (s) => s.replace(/[  ]/g, ' ');

describe('IS', () => {
  const b = { tauxReduit: 0.15, seuilReduit: 42500, tauxNormal: 0.25, eligible: true };
  it('nul sur un déficit', () => expect(impotSocietes(-10, b)).toBe(0));
  it('taux unique sans plancher', () => expect(impotSocietes(-100, { ...b, tauxUnique: 0.25 })).toBe(-25));
});

describe('format', () => {
  it('formats français, sans « -0 »', () => {
    expect(espaces(formatEuro(22882.5))).toBe('22 883 €');
    expect(espaces(formatEuro(-0.001))).toBe('0 €');
    expect(espaces(formatEuroCentimes(1977.777))).toBe('1 977,78 €');
    expect(espaces(formatNombre(18000))).toBe('18 000');
    expect(espaces(formatPourcent(0.314))).toBe('31,4 %');
    expect(formatDate('2026-11-03')).toBe('3 novembre 2026');
    expect(formatNombreCSV(1234.567)).toBe('1234,57');
  });
});

describe('params', () => {
  const P = parametres();
  it('charge les années disponibles et ignore les absentes', async () => {
    const fetchFn = async (url) => (url.endsWith('fiscal-2026.json') ? { ok: true, json: async () => P[2026] } : { ok: false });
    const r = await chargerParametres('/c/', [2026, 2027], fetchFn);
    expect(Object.keys(r)).toEqual(['2026']);
  });
  it('échoue si aucun fichier n’est chargé', async () => {
    await expect(chargerParametres('/c/', [2026], async () => { throw new Error('réseau'); })).rejects.toThrow();
  });
  it('année antérieure au premier fichier : le plus ancien', () => {
    expect(fichierPourAnnee(P, 2020).annee).toBe(2026);
    expect(() => fichierPourAnnee({}, 2026)).toThrow();
  });
  it('surcharges', () => {
    const v = valeursPourAnnee(P, 2026, { 'ir.tmi': 0.41, 'pfu.taux': null });
    expect(v['ir.tmi']).toBe(0.41);
    expect(v['pfu.taux']).toBe(0.314);
  });
  it('détecte les paramètres à revoir', () => {
    const f = { annee: 2026, parametres: { a: { libelle: 'A', verifieLe: '2026-01-01', prochaineEcheance: '2026-12-01' }, b: { libelle: 'B', verifieLe: '2026-11-01', prochaineEcheance: '2027-01-31' } } };
    const l = parametresARevoir(f, '2026-12-02');
    expect(l.map((x) => x.cle)).toEqual(['a']);
    expect(l[0].motif).toMatch(/échéance/);
    expect(l[0].motif).toMatch(/180/);
    expect(derniereVerification(f)).toBe('2026-01-01');
  });
  it('dates', () => {
    expect(joursEntre('2026-01-01', '2026-01-31')).toBe(30);
    expect(aujourdhuiISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
