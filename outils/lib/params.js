// @ts-check
/**
 * Chargement et lecture des fichiers de paramètres `outils/config/fiscal-AAAA.json`.
 * Chaque année de calcul utilise le fichier de son année, ou à défaut le dernier fichier connu.
 */

/**
 * @typedef {Object} Parametre
 * @property {string} libelle
 * @property {any} valeur
 * @property {string} unite
 * @property {string} [reference]
 * @property {string} source            URL
 * @property {string} verifieLe         AAAA-MM-JJ
 * @property {string} prochaineEcheance AAAA-MM-JJ
 * @property {number} [pointAValider]   numéro du point à valider (cahier des charges §9)
 * @property {boolean} [indicatif]      valeur par défaut à ajuster par l'utilisateur
 */

/**
 * @typedef {Object} FichierParametres
 * @property {number} annee
 * @property {Record<string, Parametre>} parametres
 */

/** @typedef {Record<number, FichierParametres>} ParametresParAnnee */

/** Champs obligatoires de chaque paramètre. */
export const CHAMPS_OBLIGATOIRES = ['libelle', 'valeur', 'unite', 'source', 'verifieLe', 'prochaineEcheance'];

/** Ancienneté maximale d'une vérification, en jours. */
export const FRAICHEUR_MAX_JOURS = 180;

/**
 * Charge les fichiers des années demandées. Les années sans fichier sont ignorées.
 * @param {string} baseUrl  URL du dossier config, terminée par « / »
 * @param {number[]} annees
 * @param {typeof fetch} [fetchFn]
 * @returns {Promise<ParametresParAnnee>}
 */
export async function chargerParametres(baseUrl, annees, fetchFn = fetch) {
  /** @type {ParametresParAnnee} */
  const resultat = {};
  await Promise.all(annees.map(async (annee) => {
    try {
      const rep = await fetchFn(`${baseUrl}fiscal-${annee}.json`);
      if (rep.ok) resultat[annee] = await rep.json();
    } catch {
      // fichier absent : l'année utilisera le dernier fichier connu
    }
  }));
  if (Object.keys(resultat).length === 0) throw new Error('Aucun fichier de paramètres fiscaux n’a pu être chargé.');
  return resultat;
}

/**
 * Fichier applicable à une année : celui de l'année, sinon le plus récent antérieur, sinon le plus ancien.
 * @param {ParametresParAnnee} parAnnee
 * @param {number} annee
 * @returns {FichierParametres}
 */
export function fichierPourAnnee(parAnnee, annee) {
  const connues = Object.keys(parAnnee).map(Number).sort((a, b) => a - b);
  if (connues.length === 0) throw new Error('Aucun paramètre fiscal disponible.');
  const anterieures = connues.filter((a) => a <= annee);
  const choisie = anterieures.length ? anterieures[anterieures.length - 1] : connues[0];
  return parAnnee[choisie];
}

/**
 * Valeurs à plat (clé → valeur) d'une année, avec les surcharges saisies par l'utilisateur.
 * @param {ParametresParAnnee} parAnnee
 * @param {number} annee
 * @param {Record<string, any>} [surcharges]
 * @returns {Record<string, any>}
 */
export function valeursPourAnnee(parAnnee, annee, surcharges = {}) {
  const fichier = fichierPourAnnee(parAnnee, annee);
  /** @type {Record<string, any>} */
  const v = {};
  for (const [cle, p] of Object.entries(fichier.parametres)) v[cle] = p.valeur;
  for (const [cle, val] of Object.entries(surcharges)) {
    if (val !== undefined && val !== null) v[cle] = val;
  }
  return v;
}

/**
 * Nombre de jours entre deux dates ISO (b − a).
 * @param {string} a
 * @param {string} b
 */
export function joursEntre(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}

/**
 * Paramètres à revoir : échéance de revue dépassée, ou vérification trop ancienne.
 * @param {FichierParametres} fichier
 * @param {string} aujourdhui  AAAA-MM-JJ
 * @returns {{cle: string, libelle: string, motif: string, verifieLe: string, prochaineEcheance: string}[]}
 */
export function parametresARevoir(fichier, aujourdhui) {
  const liste = [];
  for (const [cle, p] of Object.entries(fichier.parametres)) {
    const motifs = [];
    if (p.prochaineEcheance < aujourdhui) motifs.push(`échéance de revue dépassée (${p.prochaineEcheance})`);
    if (joursEntre(p.verifieLe, aujourdhui) > FRAICHEUR_MAX_JOURS) motifs.push(`dernière vérification il y a plus de ${FRAICHEUR_MAX_JOURS} jours (${p.verifieLe})`);
    if (motifs.length) liste.push({ cle, libelle: p.libelle, motif: motifs.join(' ; '), verifieLe: p.verifieLe, prochaineEcheance: p.prochaineEcheance });
  }
  return liste;
}

/**
 * Date de vérification la plus ancienne d'un fichier (affichée sur les pages).
 * @param {FichierParametres} fichier
 * @returns {string}
 */
export function derniereVerification(fichier) {
  return Object.values(fichier.parametres).map((p) => p.verifieLe).sort()[0];
}

/**
 * Date du jour au format AAAA-MM-JJ.
 * @returns {string}
 */
export function aujourdhuiISO() {
  return new Date().toISOString().slice(0, 10);
}
