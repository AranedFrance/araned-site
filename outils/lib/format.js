// @ts-check
/**
 * Formatage des nombres pour l'affichage (locale fr-FR).
 * Les calculs internes ne sont jamais arrondis : ces fonctions ne servent qu'à l'affichage et aux exports.
 */

const euro0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, minimumFractionDigits: 0 });
const euro2 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2, minimumFractionDigits: 2 });
const nombre0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const pct = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** @param {number} n */
export const formatEuro = (n) => euro0.format(nettoyerZero(n));
/** @param {number} n */
export const formatEuroCentimes = (n) => euro2.format(nettoyerZero(n));
/** @param {number} n */
export const formatNombre = (n) => nombre0.format(nettoyerZero(n));
/** @param {number} n  taux (0,15 → « 15 % ») */
export const formatPourcent = (n) => pct.format(n);
/** @param {string} iso  date AAAA-MM-JJ */
export const formatDate = (iso) => date.format(new Date(iso + 'T00:00:00Z'));

/**
 * Nombre pour un export CSV français : virgule décimale, deux décimales, sans séparateur de milliers.
 * @param {number} n
 */
export function formatNombreCSV(n) {
  return (Math.round(n * 100) / 100).toFixed(2).replace('.', ',');
}

/** Évite l'affichage « -0 € ». @param {number} n */
function nettoyerZero(n) {
  return Math.abs(n) < 0.005 ? 0 : n;
}
