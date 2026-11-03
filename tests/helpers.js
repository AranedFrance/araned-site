import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const dossierConfig = fileURLToPath(new URL('../outils/config/', import.meta.url));

/** Tous les fichiers fiscal-AAAA.json, indexés par année. */
export function parametres() {
  const parAnnee = {};
  for (const f of readdirSync(dossierConfig)) {
    const m = /^fiscal-(\d{4})\.json$/.exec(f);
    if (m) parAnnee[Number(m[1])] = JSON.parse(readFileSync(dossierConfig + f, 'utf8'));
  }
  return parAnnee;
}

/** Valeurs à plat de l'année 2026. */
export function valeurs2026() {
  return Object.fromEntries(Object.entries(parametres()[2026].parametres).map(([k, p]) => [k, p.valeur]));
}
