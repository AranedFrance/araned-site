# DESIGN.md — Charte Graphique ARANED (Site Web v2)

## 1. Identité & Positionnement
- **Signature** : « La maîtrise d'ouvrage du dirigeant »
- **Sous-titre Accueil** : « Organiser l'entreprise, conduire la cession, structurer l'après. »
- **Registre** : Sobre, institutionnel, aéré (beaucoup d'espace vide), factuel, sans adjectif promotionnel.
- **Contrainte technique** : HTML5 sémantique et CSS3 pur écrits à la main. Zéro framework, zéro ressource externe (polices hébergées en local), zéro cookie/traceur, zéro JavaScript requis pour la navigation.

## 2. Palette de couleurs (Monochrome froide stricte)
```css
:root {
  --color-marine: #152C4B;         /* Fond principal sombre, titres et texte principal sur fond clair */
  --color-marine-deep: #0B1A2E;    /* Fonds sombres profonds, pied de page, contraste élevé */
  --color-steel: #93A5B3;          /* STRICTEMENT réservé aux filets (1-2px), bordures, pictos et texte sur fond marine */
  --color-steel-text: #5F7282;     /* Texte secondaire sur fond clair (ratio contraste 4.98:1 sur blanc) */
  --color-steel-light: #A9BAC7;    /* Accents, sous-titres et liens sur fond marine */
  --color-bg-subtle: #F2F5F7;      /* Fond des encarts « À retenir » et lignes alternées de tableaux */
  --color-white: #FFFFFF;          /* Fond de page principal, texte principal sur fond marine */
}
```
**Règle d'accessibilité critique** : Interdiction absolue d'utiliser `--color-steel` (`#93A5B3`) pour du texte sur fond blanc (`#FFFFFF`) ou gris très clair (`#F2F5F7`). Toujours utiliser `--color-steel-text` (`#5F7282`) ou `--color-marine` (`#152C4B`).

## 3. Typographie (Hébergée en local `/assets/fonts/`)
- **Titres & Wordmark** : `Montserrat` (Bold 700, SemiBold 600), fallback `'Montserrat', 'Helvetica Neue', Arial, sans-serif`.
- **Corps de texte & UI** : `Inter` (Regular 400, Medium 500, SemiBold 600), fallback `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`.
- **Données chiffrées** : `font-variant-numeric: tabular-nums`.

## 4. Logo & Iconographie
- **Logo header** : `araned-logo-horizontal.svg` (hauteur min. `32px`, zone de protection `1x` autour).
- **Logo footer (fond marine)** : `araned-logo-horizontal-blanc.svg`.
- **Pictogrammes activités** : Trait fin monochrome (`#152C4B` ou `#93A5B3`), géométrique, sans dégradé ni ombre.

## 5. Composants & Mises en page
- **Grille** : Conteneur max `1140px`, gouttières généreuses (`2rem` à `4rem`), espacement vertical entre sections `4.5rem` à `6.5rem`.
- **Cartes méthode / activités** : Fond blanc, bordure `1px solid #93A5B3`, angles nets (`2px`), zéro ombre portée.
- **Encart « À retenir »** : Fond `#F2F5F7`, bordure gauche `3px solid #152C4B`.
- **Tableaux comparatifs** : En-tête fond `#152C4B` texte blanc, 1ère colonne en Montserrat SemiBold, lignes alternées `#FFFFFF` / `#F2F5F7`.
- **Animations** : Apparitions CSS discrètes (`opacity` + `translateY(8px)`), obligatoirement encapsulées dans `@media (prefers-reduced-motion: no-preference)`.
