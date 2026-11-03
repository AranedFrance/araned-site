// Rapport de veille : liste en Markdown les paramètres fiscaux à revoir (§13.1).
// Utilisé par .github/workflows/veille.yml pour ouvrir ou mettre à jour l'issue « Paramètres fiscaux à revoir ».
// Sortie : le rapport sur stdout ; code de sortie 1 s'il y a au moins un paramètre à revoir.
import { parametres } from './helpers.js';
import { parametresARevoir, aujourdhuiISO } from '../outils/lib/params.js';

const aujourdhui = aujourdhuiISO();
const lignes = [];
for (const [annee, fichier] of Object.entries(parametres())) {
  for (const p of parametresARevoir(fichier, aujourdhui)) {
    lignes.push(`| fiscal-${annee}.json | \`${p.cle}\` | ${p.libelle} | ${p.motif} |`);
  }
}

if (lignes.length === 0) {
  console.log(`Aucun paramètre à revoir au ${aujourdhui}.`);
} else {
  console.log([
    `Contrôle du ${aujourdhui} : ${lignes.length} paramètre(s) à revoir.`,
    '',
    '| Fichier | Clé | Paramètre | Motif |',
    '| --- | --- | --- | --- |',
    ...lignes,
    '',
    'Procédure de mise à jour : `docs/CAHIER_DES_CHARGES.md` §13.4.',
  ].join('\n'));
  process.exitCode = 1;
}
