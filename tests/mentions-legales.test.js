// Bloque la mise en ligne tant que les mentions légales contiennent des champs à compléter (§12.3),
// et vérifie que chaque page du site y renvoie.
import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const PAGES = [
  'index.html', 'approche.html', 'ecosysteme.html', 'a-propos.html', 'contact.html', 'mentions-legales.html',
  'outils/index.html', 'outils/methode-voiture-electrique.html', 'outils/voiture-electrique/index.html',
];

it('mentions-legales.html : aucun champ « À COMPLÉTER » restant', () => {
  const html = readFileSync('mentions-legales.html', 'utf8');
  const restants = html.match(/\[À COMPLÉTER[^\]]*\]/g) || [];
  expect(restants, `Champs à compléter avant publication :\n${restants.join('\n')}`).toEqual([]);
});

it.each(PAGES)('%s : lien vers les mentions légales et entrée « Outils » dans le menu', (page) => {
  const html = readFileSync(page, 'utf8');
  expect(html).toMatch(/href="(\.\.\/)*mentions-legales\.html"/);
  expect(html).toMatch(/<li><a href="[^"]*index\.html"[^>]*>Outils<\/a><\/li>/);
});
