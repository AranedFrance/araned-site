// Contrôle des fichiers de paramètres fiscaux (cahier des charges §13.1).
// - Structure : toujours vérifiée (bloque le déploiement si un champ manque).
// - Fraîcheur : simple avertissement dans `npm test` ; bloquante seulement avec VEILLE=1 (workflow veille.yml),
//   pour qu'une échéance dépassée n'empêche pas de publier une correction de texte sur le site.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parametres } from './helpers.js';
import { CHAMPS_OBLIGATOIRES, parametresARevoir, aujourdhuiISO } from '../outils/lib/params.js';

const P = parametres();
const veille = process.env.VEILLE === '1';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

describe.each(Object.entries(P))('fiscal-%s.json', (annee, fichier) => {
  it('déclare son année', () => expect(fichier.annee).toBe(Number(annee)));

  it.each(Object.entries(fichier.parametres))('%s : champs obligatoires et dates valides', (cle, p) => {
    for (const champ of CHAMPS_OBLIGATOIRES) expect(p, `${cle}.${champ}`).toHaveProperty(champ);
    expect(p.verifieLe).toMatch(DATE);
    expect(p.prochaineEcheance).toMatch(DATE);
    expect(p.source).toMatch(/^https:\/\//);
  });

  it('paramètres à jour (échéance non dépassée, vérification de moins de 180 jours)', () => {
    const aRevoir = parametresARevoir(fichier, aujourdhuiISO());
    if (aRevoir.length && !veille) {
      console.warn(`Paramètres fiscaux à revoir (${annee}) :\n` + aRevoir.map((p) => `- ${p.cle} : ${p.motif}`).join('\n'));
      return;
    }
    expect(aRevoir, aRevoir.map((p) => `${p.cle} : ${p.motif}`).join('\n')).toEqual([]);
  });
});

it('aucune constante fiscale en dur dans le moteur', () => {
  const fichiers = ['ik', 'depreciation', 'aen', 'social', 'scenarios', 'simulate']
    .map((f) => `outils/voiture-electrique/engine/${f}.js`)
    .concat(['outils/lib/is.js']);
  const code = fichiers.map((f) => readFileSync(f, 'utf8').replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, '')).join('\n');
  for (const valeur of ['0.15', '0.25', '42500', '30000', '0.635', '4641', '2026.3', '0.314', '1.2', '0.7', '0.45', '0.22']) {
    expect(code, valeur).not.toContain(valeur);
  }
});

it('annees.json liste exactement les fichiers fiscal-AAAA.json présents', () => {
  const annees = JSON.parse(readFileSync('outils/config/annees.json', 'utf8'));
  expect([...annees].sort()).toEqual(Object.keys(P).map(Number).sort());
});
