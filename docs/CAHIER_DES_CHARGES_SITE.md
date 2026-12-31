# Cahier des charges — Site araned.fr, version 2 (quatre activités)

Nov 6, 2026 · @Arnaud Eichholtzer · Version 1.0 — destiné à Claude Code

## 1. Objet

Faire évoluer le site vitrine araned.fr, aujourd'hui centré sur une seule activité (l'accompagnement du dirigeant autour de la cession), vers un site qui présente les quatre activités d'ARANED :

1. **DAF à temps partagé** : direction administrative et financière externalisée, en prestation de service (pas de mandat social).
2. **Architecture patrimoniale / family office** : coordination des professionnels du patrimoine (CGP, expert-comptable, avocat, notaire) pour le compte d'une famille, facturée à la coordination.
3. **Cession — la maîtrise d'ouvrage du dirigeant** : préparer la cession, piloter l'opération, gérer l'après. C'est le contenu actuel du site.
4. **Outils et IA pour dirigeants** : simulateurs publics (rubrique Outils déjà en ligne), outils sur mesure pour DAF et gestionnaires de family office, accompagnement des PME dans l'usage de l'IA.

Le site reste un support de crédibilité et de prise de contact. Il n'a pas de back-office, pas de comptes utilisateurs et pas de contenu dynamique.

Ce document couvre le site. Les simulateurs suivent leur propre cahier des charges (`docs/CAHIER_DES_CHARGES.md` pour le simulateur voiture électrique). La présente version ne modifie pas la rubrique `outils/`, sauf l'en-tête et le pied de page communs.

## 2. Existant

État du dépôt `Arnoe73/araned-site` au 6 novembre 2026 :

| Élément | État |
|---|---|
| Pages | `index.html`, `approche.html`, `ecosysteme.html`, `a-propos.html`, `contact.html`, `mentions-legales.html` |
| Outils | `outils/index.html` (catalogue), simulateur `outils/voiture-electrique/`, page `outils/methode-voiture-electrique.html` |
| Styles | `styles.css` (jetons de design en variables CSS), `outils/outils.css` |
| Script | `script.js` : menu burger uniquement |
| Polices | Montserrat et Inter auto-hébergées (`assets/fonts/`, woff2 variables) |
| Logo | `assets/logo-horizontal.svg`, `logo-icone.svg`, `logo-icone-marine.svg`, `favicon.svg` |
| Tests | Vitest : moteur du simulateur, paramètres fiscaux, mentions légales (aucun `[À COMPLÉTER]` restant, lien vers les mentions et entrée « Outils » sur chaque page) |
| Déploiement | `.github/workflows/deploy.yml` : à chaque push sur `master`, tests puis envoi FTP vers OVH. Si un test échoue, rien n'est publié |
| Veille | `.github/workflows/veille.yml` : contrôle hebdomadaire des paramètres fiscaux |
| Conception d'origine | `docs/superpowers/specs/2026-08-13-araned-website-design.md` |

Conséquence à connaître : `mentions-legales.html` contient encore des champs `[À COMPLÉTER]` (forme sociale, capital, siège, RCS, TVA, directeur de la publication). Le test bloque donc toute publication tant qu'ARANED n'est pas immatriculée. La mise en ligne de cette version 2 dépend de l'immatriculation de l'EURL.

## 3. Principes à conserver

Ces choix de la version 1 restent valables et ne doivent pas être remis en cause sans décision explicite :

- Site 100 % statique, sans framework, sans bundler, sans étape de construction. HTML écrit à la main, un `styles.css` partagé, un `script.js` minimal.
- Aucune dépendance externe chargée par le navigateur : pas de CDN, pas de polices distantes, pas de traceur, pas de cookie.
- Identité visuelle : bleu marine `#152C4B`, bleu-gris `#93A5B3`, bleu-gris clair `#A9BAC7` sur fond marine, fonds `#F9FAFB` / `#F3F5F7`, bordures `#E7EAEE`. Montserrat pour les titres, Inter pour le texte. Logo monogramme existant.
- Registre sobre et institutionnel. Le site doit inspirer confiance à un dirigeant de PME ou à une famille, pas impressionner par des effets.
- Site en français uniquement.
- Tout passe par une branche dédiée et une pull request ; rien n'est poussé directement sur `master`.

## 4. Cibles et objectifs

| Cible | Ce qu'elle cherche | Activité principale |
|---|---|---|
| Dirigeant de PME, 55 ans et plus, qui envisage de céder | Un interlocuteur de son côté, avant les banquiers | Cession |
| Dirigeant de PME sans DAF à temps plein | Une fonction finance fiable sans recruter | DAF à temps partagé |
| Famille avec un patrimoine significatif, souvent après une cession | Quelqu'un qui coordonne les conseils et suit l'ensemble | Architecture patrimoniale |
| DAF, gestionnaire de family office, dirigeant curieux de l'IA | Des outils concrets et un accompagnement pratique | Outils et IA |

Objectifs mesurables de la version 2 :

- Un visiteur comprend en moins de 10 secondes, depuis l'accueil, qu'ARANED a quatre activités et à qui chacune s'adresse.
- Chaque activité a sa page et un appel à prendre contact.
- Lighthouse : performance ≥ 90, accessibilité ≥ 90, bonnes pratiques ≥ 90, SEO ≥ 90 sur chaque page.

## 5. Arborescence

```
/
├── index.html                    Accueil (refondu)
├── daf-temps-partage.html        Activité 1 (nouvelle)
├── architecture-patrimoniale.html Activité 2 (nouvelle)
├── cession.html                  Activité 3 (reprend approche.html)
├── outils-et-ia.html             Activité 4 (nouvelle, renvoie vers outils/)
├── ecosysteme.html               Élargi aux quatre activités
├── a-propos.html                 Mis à jour
├── contact.html                  Élargi aux quatre activités
├── mentions-legales.html         Complété pour l'EURL
├── 404.html                      Nouvelle
├── sitemap.xml, robots.txt       Nouveaux
├── .htaccess                     Nouveau (redirection, page 404)
└── outils/                       Inchangé, sauf en-tête et pied de page
```

`approche.html` disparaît : son contenu passe dans `cession.html`. Une redirection 301 de `approche.html` vers `cession.html` est ajoutée dans `.htaccess` à la racine (OVH sert du Apache ; `outils/.htaccess` existe déjà).

### Menu

Ordre : Accueil · Activités · Écosystème · Outils · À propos · Contact (bouton).

« Activités » ouvre un sous-menu des quatre pages d'activité. Sur ordinateur, le sous-menu s'ouvre au survol et au clavier (Entrée, Échap pour fermer, `aria-expanded` à jour). Sous 768 px, dans le menu burger, les quatre activités sont listées à plat, en retrait sous « Activités ». Le sous-menu doit rester utilisable sans JavaScript (lien « Activités » qui pointe vers la section correspondante de l'accueil).

L'en-tête et le pied de page restent recopiés dans chaque fichier HTML (pas de templating). Pour éviter les écarts, un test vérifie que le bloc `<nav>` et le `<footer>` sont identiques sur toutes les pages, aux chemins relatifs et à la classe `is-active` près (voir § 10).

## 6. Contenu par page

Règles communes de rédaction :

- Phrases courtes, ton factuel. Pas d'adjectifs promotionnels (« unique », « incontournable », « sur mesure » répété), pas de formule passe-partout qui pourrait s'appliquer à n'importe quel cabinet.
- Aucun chiffre, aucune référence client, aucun nom de prestataire inventé. Toute donnée non fournie par Arnaud est laissée sous la forme `[À COMPLÉTER : …]`, ce qui bloque la publication (§ 10).
- Aucun client nommé ni identifiable, y compris l'employeur actuel d'Arnaud et la famille accompagnée en gestion de patrimoine.
- Les textes existants de la version 1 sont repris tels quels quand ils restent vrais ; ils ne sont pas réécrits pour le plaisir.

### 6.1 `index.html` — Accueil

1. **Hero** : « ARANED », phrase de positionnement commune aux quatre activités (voir point à trancher n° 1), appel « Prendre contact ».
2. **Les quatre activités** : quatre cartes, une par activité, avec picto, intitulé, une phrase « pour qui », une phrase « ce que fait ARANED » et un lien vers la page. Cette section porte l'ancre `#activites`, cible du lien « Activités » sans JavaScript.
3. **Le fil commun** : ce qui relie les activités. Proposition à valider : ARANED se place du côté du dirigeant, définit le besoin, choisit et coordonne les experts, et ne prend le périmètre de personne. Reprise de la logique « maîtrise d'ouvrage / maîtrise d'œuvre » déjà présente.
4. **Bandeau CTA** vers `contact.html`.

Le bloc « Le constat » et le bloc « La réponse » de l'accueil actuel passent dans `cession.html`.

### 6.2 `daf-temps-partage.html`

1. Le besoin : une PME qui a besoin d'une fonction finance de direction sans pouvoir ou vouloir recruter un DAF à temps plein.
2. Le périmètre : pilotage (budget, reporting, trésorerie), relations avec l'expert-comptable, le commissaire aux comptes et les banques, structuration juridique et financière du groupe, préparation des opérations (financement, croissance externe, cession). Liste à valider par Arnaud.
3. Ce qu'ARANED ne fait pas : tenue de la comptabilité, certification des comptes (rôles de l'expert-comptable et du commissaire aux comptes).
4. Les modalités : prestation de service, nombre de jours par mois, durée minimale d'engagement. Valeurs `[À COMPLÉTER]`.
5. CTA.

### 6.3 `architecture-patrimoniale.html`

1. Le besoin : un patrimoine réparti entre plusieurs conseils qui ne se parlent pas, souvent après une cession.
2. Le rôle d'ARANED : rédiger le cahier des charges patrimonial, sélectionner et mettre en concurrence les cabinets, négocier leurs conditions pour le compte de la famille, coordonner les opérations, assurer le suivi et un reporting consolidé.
3. Ce qu'ARANED ne fait pas (reprise de la carte existante) : ne réalise aucun bilan patrimonial, ne recommande aucun produit financier, ne place aucun fonds. Ces actes relèvent des professionnels réglementés qu'ARANED sélectionne.
4. La rémunération : ARANED facture la coordination ; les honoraires des autres professionnels sont négociés pour le compte du client.
5. CTA.

Contrainte de rédaction propre à cette page : voir § 9.1.

### 6.4 `cession.html`

Reprise intégrale du contenu actuel de `approche.html`, précédée du « Constat » et de « La réponse » qui figurent aujourd'hui sur l'accueil. La baseline « La maîtrise d'ouvrage du dirigeant » reste le titre de cette page. Les classes CSS et la structure HTML existantes sont conservées.

### 6.5 `outils-et-ia.html`

1. **Outils publics** : présentation courte de la rubrique Outils et lien vers `outils/index.html`. Mêmes principes que le catalogue : gratuits, calculs dans le navigateur, méthode et sources publiées.
2. **Outils sur mesure** : conception d'outils pour DAF et gestionnaires de family office (simulateurs, tableaux de bord, automatisations). Exemples réels uniquement.
3. **Accompagnement IA des PME** : aide au dirigeant et aux fonctions finance et administration pour intégrer l'IA dans leurs processus. Aucune mention de certification ou de partenariat tant qu'elle n'est pas obtenue.
4. CTA.

### 6.6 `ecosysteme.html`

Conserver la page et l'élargir : le réseau est présenté par métier, avec pour chaque métier les activités concernées. Ajouts probables : CGP indépendants, notaires, banques privées, experts-comptables pour la fonction DAF. La section « La règle » est maintenue, reformulée ou retirée selon la décision sur le point à trancher n° 2.

### 6.7 `a-propos.html`

Mise à jour du parcours : ajout de la fonction de DAF de groupe, mise à jour des chiffres clés (voir point à trancher n° 3). Les deux cartes « Cession » et « Gestion de patrimoine » sont complétées par une carte « Direction financière ». Pas de photo en version 2, sauf si Arnaud en fournit une.

### 6.8 `contact.html`

Le titre actuel, propre à la cession, est remplacé par une accroche commune. Lien `mailto:arnaud@araned.fr` conservé. Le lien vers un outil de prise de rendez-vous dépend du point à trancher n° 5. Toujours pas de formulaire (aucun traitement serveur).

### 6.9 `mentions-legales.html`

Informations à reporter une fois l'EURL immatriculée : forme sociale (EURL soumise à l'IS), capital (1 000 €), siège (adresse de domiciliation), greffe et numéro RCS, numéro de TVA, directeur de la publication (Arnaud Eichholtzer, gérant). Le paragraphe sur les outils de simulation est conservé et complété par l'avertissement du § 9.1.

### 6.10 `404.html`

Page simple aux couleurs du site, avec liens vers l'accueil et les quatre activités. Déclarée dans `.htaccess` (`ErrorDocument 404 /404.html`).

## 7. Design

### 7.1 Base

Les jetons de `styles.css` (§ 3) et les composants existants (cartes, badges numérotés, bandeaux marine, tableau comparatif, cartes de chiffres) sont réutilisés. Pas de nouvelle couleur hors de ce qui est prévu au § 7.2.

### 7.2 Distinction des quatre activités

Le pack de design en cours prévoit de distinguer les quatre activités en monochrome, chacune avec un picto. Tant que ce pack n'est pas validé :

- chaque activité reçoit une variable CSS (`--activity-daf`, `--activity-patrimoine`, `--activity-cession`, `--activity-outils`), toutes égales à `--color-navy` par défaut ;
- les pictos sont des SVG provisoires simples dans `assets/pictos/`, remplaçables sans toucher au HTML (même nom de fichier, même `viewBox`) ;
- la couleur d'une activité n'est jamais le seul moyen de la reconnaître : intitulé et picto restent toujours présents.

### 7.3 Contraste

Mesures sur la palette actuelle (WCAG 2.x) :

| Texte / fond | Ratio | Usage autorisé |
|---|---|---|
| `#152C4B` sur blanc | 14,1 | Tout texte |
| `#A9BAC7` sur `#152C4B` | 7,1 | Tout texte |
| `#93A5B3` sur `#152C4B` | 5,5 | Tout texte |
| `#93A5B3` sur blanc | 2,5 | Bordures, puces, éléments décoratifs uniquement |
| `#93A5B3` sur `#F9FAFB` | 2,4 | Idem |

Le bleu-gris sur fond clair n'atteint pas le minimum de 4,5 pour du texte. Il est pourtant utilisé aujourd'hui pour du texte dans `styles.css` (lien actif du menu, `.card__eyebrow`, `.closing-line`, `.compare-table__limit`, `.stat-detail`, libellés du tableau sur mobile). Ces textes passent sur une variante plus foncée, par exemple `--color-text-muted` déjà définie, à valider visuellement. Même vérification à faire dans `outils/outils.css`.

### 7.4 Animations

- Uniquement en CSS, plus un `IntersectionObserver` dans `script.js` pour des apparitions discrètes au défilement (fondu et léger décalage, 400 à 600 ms).
- Tout est désactivé quand `prefers-reduced-motion: reduce` est actif, et le contenu est visible sans JavaScript.
- Pas de GSAP, Lenis ni React Bits en version 2 : ils imposeraient une dépendance ou un framework, contraire au § 3. À réexaminer si le site change un jour d'architecture.

## 8. Technique

### 8.1 SEO

- `<title>` et `<meta name="description">` propres à chaque page, en français, sans bourrage de mots-clés.
- Balises Open Graph (`og:title`, `og:description`, `og:image`, `og:url`) ; image de partage 1200 × 630 dérivée du logo dans `assets/`.
- `<link rel="canonical">` sur chaque page, en `https://araned.fr/…`.
- Données structurées JSON-LD `ProfessionalService` sur l'accueil (nom, URL, e-mail, zone desservie). Pas d'adresse tant que la domiciliation n'est pas signée.
- `sitemap.xml` listant toutes les pages publiques, `robots.txt` qui le référence.
- Un seul `<h1>` par page.

### 8.2 Performance

- Images en SVG ou WebP, avec dimensions déclarées.
- Polices : préchargement (`<link rel="preload">`) des deux woff2 sur l'accueil uniquement.
- Aucune ressource bloquante hors `styles.css`. `script.js` chargé en `defer`.
- Cache : règles de `outils/.htaccess` conservées ; à la racine, cache long sur `assets/fonts/` et `assets/*.svg`, `no-cache` sur HTML, CSS et JS (même logique que les outils).

### 8.3 Accessibilité

- Niveau visé : WCAG 2.1 AA.
- Navigation complète au clavier, focus visible, lien d'évitement « Aller au contenu ».
- Sous-menu « Activités » conforme au motif « disclosure navigation » (bouton avec `aria-expanded`, fermeture par Échap).
- Pictos décoratifs en `alt=""` ; pictos porteurs de sens avec un texte alternatif.
- Tableaux avec `<th>` et attribut `data-label` pour l'affichage empilé sur mobile, comme aujourd'hui.

### 8.4 Déploiement

Aucun changement de principe : `deploy.yml` reste la seule voie de publication. Vérifier que les nouveaux fichiers (`.htaccess`, `404.html`, `sitemap.xml`, `robots.txt`, `assets/pictos/`) ne sont pas dans les exclusions FTP, et que `docs/`, `tests/`, `node_modules/` et `.superpowers/` le restent.

## 9. Cadre juridique et discrétion

### 9.1 Conseil en investissement

ARANED n'a pas le statut de conseiller en investissements financiers (CIF) et n'en demandera pas. Le conseil en investissement personnalisé est réservé aux professionnels habilités par le Code monétaire et financier. Sur tout le site :

- ne pas employer « conseil en investissement », « conseil patrimonial » ou « gestion de patrimoine » pour décrire ce que fait ARANED elle-même ; employer « coordination patrimoniale », « architecture patrimoniale », « maîtrise d'ouvrage » ;
- ne citer aucun produit, aucune classe d'actifs recommandée, aucune performance ;
- conserver la carte « Ce qu'ARANED ne fait pas » et l'adapter à chaque activité.

La page `architecture-patrimoniale.html` et les mentions légales sont relues par Arnaud, et si possible par un juriste, avant publication.

### 9.2 Discrétion

- Aucun client, employeur ou famille accompagnée n'est nommé ou décrit de façon identifiable.
- La présentation de l'activité DAF à temps partagé doit rester compatible avec la fonction salariée actuelle d'Arnaud (voir point à trancher n° 4).
- L'adresse personnelle d'Arnaud n'apparaît nulle part ; seule l'adresse de domiciliation figure dans les mentions légales.

### 9.3 Données personnelles

Inchangé : aucun cookie, aucun traceur, aucune mesure d'audience. Si un outil de prise de rendez-vous externe est ajouté (point n° 5), le lien ouvre le service tiers dans un nouvel onglet ; aucun script tiers n'est intégré dans les pages, et les mentions légales indiquent le service utilisé.

## 10. Tests et critères d'acceptation

Tests Vitest à ajouter ou étendre dans `tests/` (ils s'exécutent déjà avant chaque déploiement) :

1. `tests/mentions-legales.test.js` : la liste `PAGES` inclut toutes les nouvelles pages.
2. Nouveau `tests/site.test.js` :
   - aucune page publique ne contient `[À COMPLÉTER` ;
   - le `<nav>` et le `<footer>` sont identiques sur toutes les pages, aux préfixes de chemin et à `is-active` près ;
   - chaque page a un `<title>`, une `meta description`, un `canonical` et un seul `<h1>` ;
   - chaque lien interne pointe vers un fichier qui existe ;
   - chaque page publique figure dans `sitemap.xml` ;
   - aucune balise `<script src>` ou `<link href>` ne pointe vers un domaine externe ;
   - aucune occurrence de « conseil en investissement » hors de la phrase d'avertissement des mentions légales.
3. `.htaccess` contient la redirection 301 `approche.html` → `cession.html`.

Critères d'acceptation :

- Tous les tests passent, y compris ceux du simulateur.
- Lighthouse ≥ 90 sur les quatre axes, sur mobile, pour chaque page.
- Le menu et le sous-menu fonctionnent au clavier, à la souris, au toucher et sans JavaScript.
- Aucun texte en bleu-gris sur fond clair.
- Rendu vérifié à 375 px, 768 px et 1280 px de large.

## 11. Lotissement

| Lot | Contenu | Prérequis |
|---|---|---|
| 1 | Structure : nouvelles pages vides, menu et sous-menu, `.htaccess`, `404.html`, test de cohérence du menu | Aucun |
| 2 | Contenus : `cession.html` (reprise), puis les trois autres pages d'activité, accueil, écosystème, à propos, contact | Points à trancher 1 à 4 |
| 3 | Technique : SEO, sitemap, Open Graph, correction des contrastes, cache, tests du § 10 | Lot 1 |
| 4 | Design : pictos et variantes monochromes définitifs, animations | Pack de design validé |
| 5 | Mise en ligne : mentions légales complètes, fusion dans `master` | Immatriculation de l'EURL |

Hors périmètre de la version 2 : nouveaux simulateurs (chacun aura son cahier des charges), formulaire de contact, blog ou actualités, version anglaise, espace client, intégration des publications Substack au-delà d'un simple lien.

## 12. Points à trancher par Arnaud avant le lot 2

Claude Code ne tranche aucun de ces points ; il laisse un `[À COMPLÉTER]` à l'endroit concerné.

1. **Positionnement commun.** « La maîtrise d'ouvrage du dirigeant » reste-t-elle la baseline de tout ARANED, ou devient-elle le titre de la seule activité cession, avec une nouvelle phrase pour l'accueil ?
2. **Règle de non-rémunération par les prestataires.** `ecosysteme.html` affirme qu'ARANED n'est payée par aucun prestataire qu'elle recommande et répercute les rétrocessions sur les honoraires du client. Une activité d'apporteur d'affaires rémunérée par une boutique M&A (commission sur ses honoraires) contredirait cette phrase. Il faut soit maintenir la règle et renoncer à ce type de commission sur les dossiers où ARANED représente le dirigeant, soit la reformuler, soit la retirer.
3. **Chiffres de la page À propos.** Le site indique « 1 cession pilotée côté vendeur » et « 8 ans de direction opérationnelle — COO ». À mettre à jour : fonction actuelle de DAF, nombre d'opérations M&A réalisées, et façon de les présenter (côté vendeur, côté acquéreur, en conseil).
4. **Visibilité de l'activité DAF.** Comment présenter le DAF à temps partagé alors qu'Arnaud est salarié comme DAF de groupe ? Décrire l'offre sans mention de disponibilité, indiquer une capacité limitée, ou attendre pour publier cette page.
5. **Prise de rendez-vous.** Garder le seul `mailto`, ou ajouter un lien vers un outil de réservation (lequel, avec quel compte) ?
6. **Substack.** Quelles publications lier, et où (pied de page, À propos, Outils et IA) ?
7. **Modalités affichées.** Faut-il afficher des éléments de prix ou de format (jours par mois, forfait de coordination), ou seulement « sur devis » ?

## 13. Prompt d'amorçage pour Claude Code

```
Lis docs/CAHIER_DES_CHARGES_SITE.md en entier avant d'écrire du code.
Lis aussi docs/superpowers/specs/2026-08-13-araned-website-design.md
pour comprendre les choix de la version 1.

Crée une branche feature/site-v2 à partir de master. Ne pousse jamais
directement sur master.

Respecte le § 3 : pas de framework, pas de build, aucune ressource
externe. Ne touche pas aux fichiers du simulateur, sauf l'en-tête et
le pied de page de ses pages HTML.

Ordre de travail :
1. Lot 1 : pages vides avec en-tête et pied de page, menu « Activités »
   accessible, .htaccess (301 approche.html → cession.html, 404),
   404.html, et le test de cohérence du menu. Montre-moi le menu avant
   d'aller plus loin.
2. Lot 3 : SEO, sitemap.xml, robots.txt, correction des contrastes
   du § 7.3, tests du § 10.
3. Lot 2 : cession.html d'abord (reprise de l'existant), puis les
   autres pages. N'invente aucun chiffre, aucune référence, aucun nom :
   laisse [À COMPLÉTER : …]. Applique le § 9.1 mot à mot.
4. Lot 4 seulement quand je t'aurai fourni le pack de design.

Les points du § 12 ne sont pas à toi de trancher. Si une consigne te
paraît ambiguë, pose-moi la question avant de coder.
```
