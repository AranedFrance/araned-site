# Site vitrine ARANED — Design

Date : 2026-08-13
Source de contenu : `ARANED - Presentation.pdf` (12 slides)
Source d'identité visuelle : `araned_charte_graphique.html` (charte graphique v1, août 2026)

## Objectif

Construire un site vitrine multi-pages pour ARANED (« la maîtrise d'ouvrage du dirigeant » — accompagnement des dirigeants de PME dans la préparation, le pilotage et l'après d'une cession d'entreprise). Le site sert de support de prise de contact et de crédibilité : il n'y a pas de back-office, pas de contenu dynamique, pas de blog.

## Architecture technique

Site 100% statique, sans dépendance ni étape de build :

- 5 fichiers HTML autonomes, chacun incluant son propre header/nav/footer (pas de templating)
- Un fichier `styles.css` partagé entre les 5 pages
- Un fichier `script.js` minimal, pour le menu mobile (burger) uniquement
- Assets du logo (SVG) extraits de la charte graphique, stockés dans `assets/`
- Aucune dépendance externe (pas de CDN, pas de framework JS, pas de web fonts distantes — polices système ou auto-hébergées)
- Déployable tel quel sur le domaine déjà réservé `araned.fr` (hébergement à définir séparément)

### Structure de fichiers

```
/
├── index.html
├── approche.html
├── ecosysteme.html
├── a-propos.html
├── contact.html
├── styles.css
├── script.js
└── assets/
    ├── logo-icone.svg          (monogramme seul, fond clair)
    ├── logo-icone-marine.svg   (monogramme seul, fond marine, coins arrondis)
    ├── logo-horizontal.svg     (icône + wordmark ARANED)
    └── favicon.svg             (dérivé de logo-icone.svg)
```

## Identité visuelle

Conforme à la charte graphique officielle (`araned_charte_graphique.html`), qui prévaut sur le rendu visuel du PDF de présentation là où les deux divergent.

### Couleurs

Deux couleurs uniquement — la sobriété fait partie du positionnement, comme énoncé dans la charte :

| Rôle | Couleur | Hex |
|---|---|---|
| Principale (fonds d'emphase, texte, boutons) | Bleu marine | `#152C4B` |
| Accent (bordures, texte secondaire, liens) | Bleu-gris | `#93A5B3` |
| Accent sur fond marine uniquement | Bleu-gris clair | `#A9BAC7` |
| Fond neutre des sections standard | Gris très clair | `#F9FAFB` / `#F3F5F7` |
| Bordures de cartes | Gris clair | `#E7EAEE` |

Pas de doré/moutarde (présent dans le PDF mais absent de la charte officielle — la charte prévaut).

### Typographie

- **Logo / titres de page (H1, H2)** : Montserrat Bold, majuscules, tracking large (~150) pour le wordmark du logo ; Montserrat Bold ou SemiBold (casse normale) pour les titres de section.
- **Corps de texte, sous-titres, listes** : Inter Regular/Medium.
- Polices auto-hébergées (fichiers `.woff2` dans `assets/fonts/`, chargées via `@font-face`) pour garantir le rendu exact de la charte sans dépendre d'un CDN externe (Google Fonts). Fallback `system-ui, sans-serif` si le chargement échoue.

### Logo

Monogramme "A" en chevrons entrelacés, symbolisant la coordination entre professionnels autour du dirigeant.

- Version icône seule : favicon, réseaux sociaux
- Version icône fond marine (coins arrondis) : usage sur fond sombre
- Version horizontale (icône + wordmark) : header du site, pied de page
- Zone de protection : espace libre autour du logo ≥ hauteur du "A"
- Taille minimale : 28px de hauteur pour l'icône seule ; en dessous, ne pas utiliser le logo horizontal

### Composants réutilisables

- Cartes à fond `#F9FAFB`, bordure `1px solid #E7EAEE`, radius ~10px
- Badges numérotés circulaires (fond marine, texte blanc) pour les listes à étapes (ex. « 3 moments »)
- Bandeaux d'accroche : fond marine plein, texte blanc, pour les phrases de clôture de section
- Tableau comparatif à 3 colonnes (ex. rôle / ce qu'il fait / sa limite) pour la page Approche

## Navigation

Header fixe sur toutes les pages :
- Logo horizontal à gauche (lien vers l'accueil)
- Menu : Accueil / Approche / Écosystème / À propos / Contact
- CTA "Contact" mis en avant (bouton plein marine ou bordure marine)
- En dessous de 768px : menu burger, `script.js` gère l'ouverture/fermeture

Footer commun aux 5 pages :
- Logo icône + "ARANED"
- Baseline : « La maîtrise d'ouvrage du dirigeant »
- Lien mailto `arnaud@araned.fr`
- Mention année

## Contenu par page

### `index.html` — Accueil

1. **Hero** : titre "ARANED", baseline "La maîtrise d'ouvrage du dirigeant", sous-titre "Préparer la cession · Piloter l'opération · Gérer l'après", CTA vers Contact. (PDF p.1)
2. **Le constat** : intro "Un dirigeant vend une fois dans sa vie. En face, tout le monde le fait dix fois par an." + 3 points numérotés (ne sait pas ce que vaut sa société / ne sait pas si son conseil est bon / découvre trop tard ce qu'il fallait préparer) + phrase de clôture en bandeau. (PDF p.2)
3. **La réponse** (résumé) : "ARANED est la maîtrise d'ouvrage du dirigeant." + les 3 cartes (Les experts exécutent / ARANED garantit / Le dirigeant décide). (PDF p.4)
4. **Bandeau CTA** : invitation à prendre contact, lien vers `contact.html`.

### `approche.html` — Approche

1. **Le besoin** : intro "Chacun fait son métier. Personne ne fait celui du dirigeant." + tableau comparatif à 3 colonnes (Boutique M&A / Avocat d'affaires / Expert-comptable / Cabinet patrimonial × ce qu'il fait × sa limite) + bandeau de clôture. (PDF p.3)
2. **Le périmètre** : "Ce qu'ARANED ne fait pas" + 3 cartes (banque d'affaires / cabinet d'avocats / gestionnaire de patrimoine) + bandeau de clôture. (PDF p.5)
3. **L'accompagnement** : "Trois moments, un seul interlocuteur" + 3 cartes (Préparer / Céder / Gérer l'après) avec leurs listes à puces + phrase de clôture. (PDF p.6)
4. **L'enjeu économique** : "La préparation ne joue pas sur les honoraires. Elle joue sur le multiple." + 4 cartes (dépendance au dirigeant / absence d'équipe autonome / actionnariat mal structuré / comptes approximatifs) + phrase de clôture. (PDF p.7)
5. **Le modèle** : "Trois moments, trois natures d'engagement" + 3 cartes (Préparer : mission à durée déterminée / Céder : mission longue, une fois par client / Gérer l'après : accompagnement récurrent) + bandeau de clôture. (PDF p.8)

### `ecosysteme.html` — Écosystème

1. **Un réseau constitué** : "Un réseau constitué, métier par métier" + 6 cartes (Évaluation / Boutiques M&A / Avocats d'affaires / Audit & expertise comptable / Accompagnement des équipes / Conseil patrimonial) + phrase de clôture. (PDF p.9)
2. **La règle** : "ARANED n'est payée par aucun prestataire qu'elle recommande." + explication des rétrocessions répercutées + 3 cartes (boutique M&A / avocat / cabinet patrimonial, chacun avec son mode de rémunération) + bandeau de clôture "ARANED est le seul acteur qui peut dire à un dirigeant : « ne vendez pas maintenant »." (PDF p.10)

### `a-propos.html` — À propos

1. **Présentation** : "Arnaud Eichholtzer" + 3 chiffres clés en cartes (15 ans de conseil — Vasco'Dym · KPMG · Audaperf · Finareg / 8 ans de direction opérationnelle — COO groupe éditeur logiciels médicaux / 1 cession pilotée côté vendeur — de la préparation jusqu'au closing). (PDF p.11)
2. **Cession** : carte détaillant l'opération conduite côté vendeur (sélection et pilotage de la banque d'affaires, data rooms, coordination avocats/négociation, conseil jusqu'au closing).
3. **Gestion de patrimoine** : carte détaillant le mandat en cours (stratégie patrimoniale, sélection des cabinets, montage des opérations, suivi/reporting).

### `contact.html` — Contact

1. **Citation de clôture** : "Le meilleur moment pour préparer une cession est toujours plus tôt qu'on ne le croit." + paragraphe d'accroche sur la première conversation gratuite. (PDF p.12)
2. **Bloc contact** : nom "Arnaud Eichholtzer", "ARANED", lien mailto `arnaud@araned.fr` en bouton visible.
3. Pas de formulaire — uniquement le lien mailto, conformément au choix "site 100% statique, zéro backend".

## Responsive

Mobile-first : grilles de cartes en colonnes multiples au-delà de 768px, une seule colonne en dessous. Typographie fluide (`clamp()`), header avec menu burger sous 768px, tableau comparatif de la page Approche passant en liste empilée sur mobile.

## Hors périmètre (explicitement exclu)

- Pas de CMS, pas de back-office, pas de contenu éditable dynamiquement
- Pas de formulaire de contact (mailto uniquement)
- Pas de blog / actualités
- Pas de photos (portrait, bureaux) — cohérent avec le style épuré de la charte ; pourra être ajouté plus tard sur `a-propos.html` si une photo devient disponible
- Pas de version anglaise (site en français uniquement)
- Pas de build/framework (HTML/CSS/JS statique uniquement)
