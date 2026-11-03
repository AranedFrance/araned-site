# Cahier des charges — Simulateur voiture électrique : achat personnel ou société

Nov 3, 2026 · @Arnaud Eichholtzer · Version 1.0 — destiné à Claude Code

## 1. Objet

Construire une application web qui compare, pour une voiture particulière 100 % électrique neuve, deux scénarios :

- **A — Achat personnel** : la personne achète le véhicule, l'utilise pour ses déplacements professionnels et la société lui verse des indemnités kilométriques (IK).
- **B — Achat par la société** : la société achète le véhicule, l'amortit et le met à disposition de la personne, qui l'utilise aussi à titre privé (avantage en nature).

L'application reprend la logique du simulateur publié par gerantdesarl.com (octobre 2026) et la complète sur cinq points que ce simulateur n'intègre pas :

1. Le coût social et fiscal de l'avantage en nature (AEN) dans le scénario B, selon le statut.
2. L'IS calculé en deux tranches (15 % / 25 %) à partir du bénéfice réel de la société.
3. L'estimation de la part non déductible des IK quand le véhicule personnel dépasse 30 000 €.
4. Le coût de sortie de la trésorerie pour un dirigeant associé (une économie d'IS reste dans la société).
5. La fin programmée de l'abattement électrique sur l'AEN (31/12/2027) sur un horizon de 3 à 6 ans.

Trois profils sont couverts : président de SAS (ou gérant minoritaire/égalitaire de SARL, assimilé salarié), gérant majoritaire de SARL (TNS), salarié.

Ce simulateur est le premier d'une série d'outils pour dirigeants publiés sur araned.fr. Les choix d'architecture (bibliothèque commune, fichier de paramètres partagé, page catalogue) anticipent les outils suivants.

## 2. Stack, architecture et intégration au site araned.fr

Le simulateur s'intègre au dépôt `Arnoe73/araned-site` sans étape de construction, comme le reste du site : pages HTML écrites à la main, un `styles.css`, un `script.js`, déploiement FTP vers OVH par GitHub Actions à chaque push sur `master`.

- **Front** : HTML, CSS et JavaScript en modules ES natifs, sans framework ni bundler. Reprise de l'en-tête, du menu, du pied de page et des variables CSS de `styles.css` (marine `#152C4B`, Montserrat, Inter). Styles propres aux outils dans `outils/outils.css`.
- **Moteur de calcul** : modules JS purs, sans dépendance à l'interface. Fonctions communes à tous les outils (IS, formatage, chargement des paramètres) dans `outils/lib/`. Une fonction `simulate(inputs, params)` déterministe. Types documentés en JSDoc, `// @ts-check` en tête de fichier.
- **Paramètres fiscaux** : `outils/config/fiscal-2026.json`, chargé par `fetch`. Aucune constante fiscale en dur dans le code. Chaque paramètre porte `valeur`, `unite`, `source` (URL), `verifieLe` (date) et `prochaineEcheance` (date de revue attendue, voir §13). Un fichier par année (`fiscal-2027.json`, etc.) : chaque année de l'horizon utilise les paramètres de son année, ou les derniers connus.
- **Tests** : Vitest en dépendance de développement (`package.json` à la racine, servant uniquement aux tests). Les cas de la section 8 sont des tests de non-régression. Couverture du moteur ≥ 90 %.
- **Formatage** : `Intl.NumberFormat('fr-FR')`, montants en euros sans décimale à l'affichage, calculs internes non arrondis.
- **Persistance** : scénarios nommés dans `localStorage` (lecture et écriture protégées par try/catch). Pas de compte utilisateur.
- **Exports** : CSV (séparateur `;`, BOM UTF-8) et PDF via une feuille de style d'impression, générés dans le navigateur.
- **Accessibilité** : libellés associés à chaque champ, navigation clavier, contrastes AA.

Arborescence cible :

```
outils/
  index.html                 page catalogue des outils
  outils.css
  methode-voiture-electrique.html   formules, hypothèses, sources (§12)
  lib/        is.js  format.js  params.js      communs à tous les outils
  config/     fiscal-2026.json  CHANGELOG.md
  voiture-electrique/
    index.html
    app.js                   interface
    engine/   ik.js  depreciation.js  aen.js  social.js  scenarios.js  simulate.js
tests/
  voiture-electrique/*.test.js
  config.test.js             contrôle de fraîcheur des paramètres (§13)
.github/workflows/
  deploy.yml                 modifié
  veille.yml                 nouveau (§13)
package.json                 devDependencies : vitest
```

Modifications du site existant :

- Entrée « Outils » dans le menu des cinq pages existantes, avant « Contact ».
- `deploy.yml` : nouveau job `test` (`npm ci` puis `npm test`) dont dépend le job `ftp-deploy`. Si un test échoue, rien n'est publié.
- Exclusions FTP à ajouter : `**/node_modules/**`, `**/tests/**`, `package.json`, `package-lock.json`, `**/*.test.js`.
- `.gitignore` : ajouter `node_modules/`.
- Le cahier des charges est déposé dans `docs/`, déjà exclu du déploiement.
- Travail sur une branche dédiée, fusion dans `master` après validation.

## 3. Paramètres fiscaux (fichier de configuration)

| Clé | Valeur 2026 | Remarque |
| --- | --- | --- |
| `ik.bareme` | voir tableau ci-dessous | Barème électrique, majoration de 20 % incluse |
| `ik.revalorisation` | 0 % | Modifiable. Un amendement au PLF 2027 prévoit un plancher à +10 % pour les revenus 2026 |
| `amort.plafondVE` | 30 000 € | Plafond de déductibilité fiscale de l'amortissement d'un VP électrique |
| `is.tauxReduit` | 15 % | Jusqu'à 42 500 € de bénéfice, PME éligibles |
| `is.seuilReduit` | 42 500 € |  |
| `is.tauxNormal` | 25 % |  |
| `aen.forfaitAchatJusque5ans` | 15 % du coût d'achat TTC | Véhicule mis à disposition depuis le 1/02/2025 |
| `aen.forfaitAchatPlus5ans` | 10 % du coût d'achat TTC |  |
| `aen.reelAmortAnnuel` | 20 % du coût d'achat TTC (10 % au-delà de 5 ans) | Évaluation au réel, véhicule acheté |
| `aen.abattementForfait` | 70 %, plafond 4 641,60 €/an | VE éco-scoré, mis à disposition depuis le 1/02/2025 |
| `aen.abattementReel` | 50 %, plafond 2 026,30 €/an |  |
| `aen.abattementFin` | 2027-12-31 | Après cette date, aucun abattement (paramètre modifiable si prolongation) |
| `aen.electriciteExclue` | true | Électricité payée par l'employeur exclue de l'AEN — à confirmer, voir §9 |
| `pfu.taux` | 31,4 % | Pour le coût de sortie de trésorerie (dividendes) |
| `tva.recuperableElectricite` | 100 % | Société uniquement |
| `tva.recuperableVehiculeEtEntretien` | 0 % | Voiture particulière |

Barème IK électrique (revenus 2025, identique aux années 2023-2024), `d` = km professionnels annuels :

| Puissance | d ≤ 5 000 | 5 001 ≤ d ≤ 20 000 | d > 20 000 |
| --- | --- | --- | --- |
| 3 CV et moins | d × 0,635 | d × 0,379 + 1 278 | d × 0,444 |
| 4 CV | d × 0,727 | d × 0,408 + 1 596 | d × 0,488 |
| 5 CV | d × 0,763 | d × 0,428 + 1 674 | d × 0,512 |
| 6 CV | d × 0,798 | d × 0,449 + 1 748 | d × 0,536 |
| 7 CV et plus | d × 0,836 | d × 0,473 + 1 818 | d × 0,564 |

Paramètres indicatifs que l'utilisateur doit pouvoir modifier (valeurs par défaut à afficher comme « à ajuster ») : taux de cotisations patronales sur l'AEN (45 %), taux de cotisations salariales (22 %), taux de cotisations TNS (45 %), taux marginal d'imposition (30 %), taux d'actualisation (0 %).

## 4. Entrées utilisateur

**Profil**

- Statut : président SAS / gérant minoritaire SARL · gérant majoritaire SARL (TNS) · salarié.
- Associé de la société : oui/non (active le coût de sortie de trésorerie).
- Société éligible au taux réduit d'IS : oui/non.
- Bénéfice fiscal annuel de la société avant opération (€).
- Année de mise à disposition (par défaut 2026).

**Véhicule et usage**

- Prix d'achat TTC avant aides, prix de revente prévu, durée de détention (3 à 6 ans), puissance fiscale (3 à 7 CV+).
- Km totaux par an, km professionnels par an (contrôle : pro ≤ total).
- Véhicule éco-scoré (liste Ademe) : oui/non.

**Aides**

- Prime particulier (« Coup de pouce » CEE), montant saisi.
- Prime société, montant saisi, avec traitement : réduction du prix facturé · versée à part et imposable · nette d'impôt.

**Frais annuels (TTC)**

- Assurance, entretien/pneus, consommation (kWh/100 km), prix moyen du kWh, autres frais.

**Réglages fiscaux**

- Durée d'amortissement (4 ou 5 ans).
- Batterie facturée et comptabilisée séparément (€, 0 par défaut).
- Déplacements professionnels justifiés : oui/non.
- Méthode d'AEN (assimilé salarié et salarié) : forfait · réel · automatique (la moins coûteuse). Le TNS est forcé au réel.
- Prise en charge de l'électricité privée par la société : oui/non.

## 5. Moteur de calcul

Le calcul se fait **année par année** (n = 1 … N, N = durée de détention), puis s'agrège. Cela permet de traiter l'IS à deux tranches, la fin de l'abattement AEN en 2027 et le passage du forfait AEN de 15 % à 10 % après 5 ans.

### 5.1 Frais de fonctionnement

- `recharge = kmTot × conso / 100 × prixKwh`
- `frais = assurance + entretien + recharge + autres`
- Scénario B : la société récupère la TVA sur l'électricité, donc `rechargeSociete = recharge / 1,2`.

### 5.2 Scénario A — achat personnel

- `IK_n = bareme(kmPro, cv) × (1 + revalorisation)`
- Part non déductible estimée si `prix > 30 000` : `ND_n = (prix − revente) / N × (prix − 30 000) / prix × kmPro / kmTot`. Formule d'estimation à afficher comme telle (voir §9).
- Si déplacements non justifiés : IK entièrement non déductibles pour la société (pas de modélisation de requalification).
- `economieIS_IK_n = IS(bénéfice) − IS(bénéfice − (IK_n − ND_n))`
- Coût pour la personne : `prix − primeParticulier + Σ frais − revente − Σ IK`
- Coût pour la société : `Σ IK − Σ economieIS_IK`

### 5.3 Scénario B — achat société

- Base amortissable : `base = prix − primeSociete` si la prime réduit le prix facturé, sinon `prix`.
- Batterie : `batt = min(batterieSaisie, base)`. Base fiscale : `min(30 000, base − batt) + batt`.
- Dotation comptable annuelle : `base / dureeAmort` tant que n ≤ dureeAmort. Dotation déductible : `baseFiscale / dureeAmort`.
- Charge déductible annuelle : `dotationDeductible + fraisSociete + cotisationsPatronales_n` (ou cotisations TNS si prises en charge par la société).
- `economieIS_n = IS(bénéfice) − IS(bénéfice − chargeDeductible_n)`
- Cession en fin d'année N : `VNC = base − Σ dotations comptables`, `resultatCession = revente − VNC`. Si moins-value : `min(0, resultatCession + amortissementsNonDeduits)`. IS sur cession calculé en différentiel sur l'année N.
- Prime société imposable : IS sur la prime l'année 1.
- Coût pour la société : `prix − primeSociete + Σ fraisSociete + Σ cotisationsSociete − revente − Σ economieIS + IS cession + IS prime`.

### 5.4 Avantage en nature (scénario B)

Km privés : `kmPriv = kmTot − kmPro`.

**Forfait** (assimilé salarié, salarié) :

- `brut_n = prix × (âge ≤ 5 ans ? 15 % : 10 %)`
- Si éco-scoré et année ≤ 2027 : `AEN_n = brut_n − min(70 % × brut_n, 4 641,60)`. Sinon `AEN_n = brut_n`.

**Réel** (obligatoire pour le TNS, optionnel sinon) :

- `brut_n = (prix × (âge ≤ 5 ans ? 20 % : 10 %) + assurance + entretien) × kmPriv / kmTot`
- Électricité privée ajoutée seulement si `aen.electriciteExclue = false` et prise en charge par la société.
- Si éco-scoré et année ≤ 2027 : `AEN_n = brut_n − min(50 % × brut_n, 2 026,30)`, pour l'assimilé salarié et le salarié. Pour le TNS, appliquer l'abattement seulement si le paramètre `aen.abattementTNS` est vrai (faux par défaut, voir §9).

**Mode automatique** : retenir pour chaque année la méthode qui donne l'AEN le plus faible, et l'afficher.

### 5.5 Coût social et fiscal de l'AEN

| Statut | Coût personne | Coût société |
| --- | --- | --- |
| Assimilé salarié / salarié | `AEN × tauxSalarial + IR` | `AEN × tauxPatronal` (déductible de l'IS) |
| Gérant majoritaire (TNS) | `IR` (+ cotisations si payées personnellement) | `AEN × tauxTNS` si la société prend en charge les cotisations (déductible) |

`IR = AEN × TMI`, avec abattement de 10 % pour frais professionnels si l'option est cochée.

### 5.6 Agrégation

Trois vues, sélectionnables :

1. **Coût consolidé** = coût personne + coût société (vue de gerantdesarl.com, les IK s'annulent).
2. **Coût pour la personne** et **coût pour la société**, séparément.
3. **Vue associé** (si associé = oui) : coût personne + coût société × (1 − PFU). Une charge payée par la société coûte moins à l'associé qu'une charge payée personnellement, car l'argent devrait sinon sortir en dividendes.

Actualisation optionnelle : chaque flux de l'année n est divisé par `(1 + taux)^(n − 0,5)`, la revente par `(1 + taux)^N`.

### 5.7 Mode compatibilité

Un interrupteur « Mode gerantdesarl.com » désactive les ajouts (AEN, IS à deux tranches, part non déductible des IK, TVA électricité) et applique un taux d'IS unique. Il sert de test de non-régression (cas T1).

## 6. Interface

- Formulaire en quatre blocs repliables (profil, véhicule, aides et frais, réglages fiscaux). Valeurs par défaut identiques au simulateur d'origine.
- Recalcul instantané à chaque saisie.
- Résultat : deux cartes (A et B) avec le coût total sur la durée, l'écart en euros et la solution la moins coûteuse, pour la vue sélectionnée.
- Tableau détaillé par poste et par année, dépliable. Chaque ligne a une infobulle qui affiche la formule appliquée et la source réglementaire.
- Graphique en barres empilées par poste (achat net, frais, IK, IS, cotisations, IR, revente).
- Sensibilité : un curseur sur les km professionnels et un sur le prix, qui redessinent l'écart A − B.
- Bloc « Hypothèses et limites » toujours visible, et bandeau d'alerte quand un paramètre à valider (§9) influence le résultat.
- Comparaison multi-statuts : un bouton affiche le même dossier pour les trois statuts côte à côte.

## 7. Validations et messages

- Erreurs bloquantes : prix ≤ 0 ; km pro > km total ; aide > prix ; batterie > base amortissable ; bénéfice négatif sans confirmation.
- Avertissements : revente > 150 % du prix ; km total = 0 ; véhicule non éco-scoré (perte de l'abattement) ; horizon qui dépasse 2027 (fin de l'abattement) ; prime société imposable (traitement à confirmer) ; véhicule personnel > 30 000 € (part non déductible estimée).

## 8. Cas de test (valeurs attendues)

**T1 — Mode compatibilité, valeurs par défaut** (38 000 €, revente 18 000 €, 5 ans, 18 000 km/an dont 10 000 pro, 5 CV, assurance 800 €, entretien 500 €, 17 kWh/100 km à 0,25 €/kWh, IS 25 %, amortissement 5 ans)

- IK annuelles : 5 954 €
- Frais cumulés : 10 325 €
- Coût consolidé A : 22 882,50 €
- Coût consolidé B : 24 743,75 €

**T2 — AEN forfait, VE éco-scoré, 2026** : prix 38 000 € → brut 5 700 €, abattement 3 990 €, AEN 1 710 €/an.

**T3 — AEN forfait, plafond atteint** : prix 50 000 € → brut 7 500 €, abattement plafonné 4 641,60 €, AEN 2 858,40 €/an.

**T4 — AEN réel, assimilé salarié** : prix 38 000 €, assurance 800 €, entretien 500 €, 8 000 km privés sur 18 000 → brut 3 955,56 €, abattement 1 977,78 €, AEN 1 977,78 €/an. En mode automatique, le forfait (1 710 €, T2) est retenu.

**T5 — AEN réel, TNS, sans abattement** : coût annuel 9 000 €, 40 % d'usage privé → AEN 3 600 €/an.

**T6 — IS différentiel** (déduction de 6 000 €) :

- bénéfice 30 000 € → économie 900 €
- bénéfice 45 000 € → économie 1 150 €
- bénéfice 60 000 € → économie 1 500 €
- société non éligible au taux réduit → économie 1 500 €

**T7 — Part non déductible des IK** : prix 38 000 €, revente 18 000 €, 5 ans, 10 000 km pro sur 18 000 → 467,84 €/an.

**T8 — Fin de l'abattement** : mise à disposition 2026, détention 5 ans, prix 38 000 €, forfait → AEN 1 710 € en 2026 et 2027, puis 5 700 € de 2028 à 2030.

## 9. Points à valider avec l'expert-comptable avant mise en production

1. **Part non déductible des IK** : la formule du §5.2 est une estimation. Le principe (fraction des IK liée à l'amortissement au-delà de 30 000 €) est mentionné par gerantdesarl.com, mais aucune méthode de calcul officielle n'a été trouvée.
2. **Abattement électrique pour le TNS** : l'abattement de 50 % au réel est une règle Urssaf de calcul des cotisations des assimilés salariés. Son application à l'AEN d'un gérant majoritaire n'est pas confirmée.
3. **Exclusion de l'électricité de l'AEN** : règle mentionnée par une source commerciale, à confirmer sur urssaf.fr et sa durée d'application.
4. **Cession avec amortissements excédentaires** : traitement de la plus-value repris du simulateur d'origine (pas de correction en cas de plus-value, moins-value limitée).
5. **Taux de cotisations par défaut** : indicatifs, à remplacer par les taux réels du dirigeant ou de la paie.
6. **Barème IK des revenus 2026** : à mettre à jour dans le fichier de configuration dès sa publication.

## 10. Hors périmètre de la version 1

- Financement (crédit, LLD, LOA) et coût de l'emprunt.
- Véhicules hybrides ou thermiques, utilitaires.
- Taxes annuelles sur les véhicules (les VP 100 % électriques en sont exonérés : à afficher en note).
- Simulation de la requalification des IK en cas de contrôle.
- Calcul fin de l'IR (quotient familial, décote).
- Comptes utilisateurs et stockage serveur.

## 11. Critères d'acceptation

- Les huit cas de test passent.
- Aucune constante fiscale hors de `fiscal-2026.json`.
- Chaque ligne de résultat affiche sa formule et sa source.
- Le mode compatibilité reproduit au centime le simulateur d'origine sur cinq jeux de données différents.
- Lighthouse : performance ≥ 90, accessibilité ≥ 90.
- Export CSV ouvrable directement dans Excel et Google Sheets en français.

## 12. Cadre juridique

L'outil réimplémente des règles fiscales publiques. Il ne reprend ni le code, ni les textes, ni la présentation de gerantdesarl.com, et il est publié comme un outil pédagogique, pas comme un conseil.

### 12.1 Propriété intellectuelle

- Les barèmes, taux, plafonds et règles de calcul issus de la loi, du BOFiP ou de l'Urssaf sont des informations publiques : leur utilisation est libre.
- Interdit : copier ou adapter le JavaScript, le HTML, les textes, les libellés, les exemples rédigés ou la mise en page de gerantdesarl.com. Le code source analysé a servi à comprendre la logique ; il ne doit pas être placé dans le dépôt ni fourni à Claude Code.
- Tous les textes de l'outil (libellés, aides, avertissements, page méthode) sont rédigés à neuf.
- Le nom et la marque gerantdesarl.com n'apparaissent ni dans le titre, ni dans l'URL, ni dans la communication sur l'outil.
- Le mode compatibilité (§5.7) sert uniquement aux tests : il n'apparaît pas dans l'interface et s'active par le paramètre d'URL `?compat=1`.
- Polices Montserrat et Inter : licence SIL Open Font License, compatible avec cet usage.

### 12.2 Responsabilité et information de l'utilisateur

La consultation juridique et fiscale et l'expertise comptable sont des activités réglementées. L'outil doit donc rester dans le registre de l'information générale.

- Avertissement visible au-dessus du résultat, pas seulement en pied de page : estimation pédagogique fondée sur les hypothèses saisies, qui ne constitue pas un conseil fiscal, juridique ou social personnalisé, à faire valider par un expert-comptable.
- Formulation neutre du résultat : « solution la moins coûteuse selon vos hypothèses », jamais « choisissez » ou « nous vous recommandons ».
- Date de dernière vérification des paramètres affichée sur la page, tirée de `fiscal-2026.json`.
- Page `outils/methode-voiture-electrique.html` : formules, hypothèses, limites (§9 et §10) et sources officielles.
- Les points non confirmés de la section 9 sont signalés à l'utilisateur quand ils influencent son résultat.

### 12.3 Mentions légales

Le dépôt ne contient pas de page de mentions légales. Créer `mentions-legales.html` (éditeur : SASU Araned avec forme, capital, siège, RCS ; directeur de publication ; hébergeur OVH avec adresse) et la lier dans le pied de page de toutes les pages. Les informations sur la société sont à fournir par Arnaud ; Claude Code laisse des champs visiblement marqués à compléter et bloque la mise en ligne tant qu'ils ne sont pas remplis.

### 12.4 Données personnelles

- Calcul entièrement dans le navigateur : aucune donnée saisie n'est transmise à un serveur.
- Scénarios stockés uniquement dans le `localStorage` de l'utilisateur, avec un bouton pour tout effacer.
- Version 1 sans cookie, sans traceur, sans outil de mesure d'audience : pas de bandeau de consentement nécessaire. Une mesure d'audience ajoutée plus tard devra être exemptée de consentement selon les critères de la CNIL, ou s'accompagner d'un bandeau.
- Un formulaire de capture d'e-mail (pour utiliser les outils comme produit d'appel) est hors périmètre de la v1 : il exigera une information RGPD et un consentement explicite.

### 12.5 Relecture avant mise en ligne

L'avertissement, la page méthode et les mentions légales sont relus par un expert-comptable ou un avocat fiscaliste avant la première publication.

## 13. Veille réglementaire

Chaque paramètre fiscal porte une date de vérification et une échéance de revue. Trois mécanismes garantissent qu'aucun paramètre périmé ne reste en ligne sans alerte : un contrôle automatique dans le dépôt, une tâche planifiée de vérification par Claude, et un calendrier des échéances.

### 13.1 Contrôle automatique dans le dépôt

- `tests/config.test.js` signale tout paramètre dont `prochaineEcheance` est dépassée ou dont `verifieLe` date de plus de 180 jours.
- Ce contrôle ne bloque pas le déploiement (une modification de texte sur le site doit rester possible). Il tourne dans un workflow séparé `veille.yml`, chaque lundi et à chaque push, et ouvre ou met à jour une issue GitHub « Paramètres fiscaux à revoir » listant les paramètres concernés.
- Côté page : si un paramètre utilisé a dépassé son échéance, un bandeau indique qu'il est en cours de vérification et donne sa date de dernière vérification.

### 13.2 Calendrier des échéances

| Paramètre | Revue | Événement attendu |
| --- | --- | --- |
| Barème IK électrique | février-avril, chaque année | Publication du barème des revenus N−1 (BOFiP, brochure IR). Plancher à +10 % pour les revenus 2026 en discussion dans le PLF 2027 |
| Taux et seuil d'IS, plafond d'amortissement VE, taxes annuelles VP | janvier, chaque année | Loi de finances |
| Forfaits AEN, abattements électriques et leurs plafonds | janvier, chaque année | Barèmes Urssaf. Fin de l'abattement au 31/12/2027 sauf prolongation |
| PFU | janvier, chaque année | Loi de financement de la Sécurité sociale |
| Prime « Coup de pouce » et aides | chaque trimestre | Arrêtés CEE, annonces ministérielles |
| Projets de loi (PLF, PLFSS) | octobre à décembre, chaque mois | Mesures votées touchant un paramètre |

### 13.3 Vérification par Claude (tâche planifiée)

- Tâche planifiée mensuelle, le premier jour ouvré du mois. Elle lit `outils/config/fiscal-*.json` dans le dépôt et vérifie chaque paramètre auprès des sources officielles : BOFiP, Légifrance et Journal officiel, urssaf.fr, impots.gouv.fr, service-public.fr.
- Elle produit un rapport : paramètre, valeur en configuration, valeur trouvée, source consultée, statut (inchangé, modifié, à confirmer).
- En cas d'écart, elle ouvre une issue GitHub avec la correction proposée et la source. Elle ne modifie jamais le fichier de paramètres elle-même : la mise à jour passe par la validation d'Arnaud.
- Une issue pour chaque point de la section 9 reste ouverte jusqu'à sa validation par l'expert-comptable.

### 13.4 Procédure de mise à jour d'un paramètre

1. Modifier `valeur`, `source`, `verifieLe` et `prochaineEcheance` dans le fichier de l'année concernée.
2. Ajouter une ligne datée dans `outils/config/CHANGELOG.md` (paramètre, ancienne valeur, nouvelle valeur, source).
3. Mettre à jour les tests touchés, puis push sur une branche.
4. Fusion dans `master` : les tests passent, le site est déployé, la date affichée sur la page change.
5. Chaque début d'année, créer le fichier de la nouvelle année (`fiscal-2027.json`) à partir du précédent.

## 14. Sources

- gerantdesarl.com, « Voiture électrique : achat personnel ou société ? », code source du simulateur, vérifié le 28/10/2026 : https://www.gerantdesarl.com/fiches-pratiques/voiture-electrique-achat-personnel-ou-societe
- AEN 2026 et abattements (forfait et réel) : https://advizexperts.fr/simulateur-avantage-nature-vehicule/
- Abattement 70 %, éco-score, électricité exclue : https://www.beev.co/?p=181612
- Réel obligatoire pour le gérant majoritaire : https://www.swim.legal/blog/voiture-de-fonction-dirigeant
- Barème IK revenus 2025 et majoration électrique : https://www.legifiscal.fr/actualites-fiscales/4477-ir-revalorisation-2026-bareme-indemnites-kilometriques.html
- Plancher +10 % proposé pour les revenus 2026 : https://selectra.info/finance/actualites/marche/bareme-kilometrique-10-pourcent-frais-reels
- IS 2026, taux réduit et conditions : https://hayot-expertise.fr/blog/is-2026-taux-normal-taux-reduit-15-seuils
- PFU 31,4 % en 2026 : https://www.legifiscal.fr/reperes-fiscaux/flat-tax-pfu-champ-application-taux-applicables.html
- Sources officielles à consulter par Claude Code pour les infobulles : BOFiP (BOI-BIC-AMT-20-40-50-20, BOI-RSA-BASE-20-20), urssaf.fr (avantages en nature), barème kilométrique DGFiP.

## 15. Prompt d'amorçage pour Claude Code

```
Lis docs/CAHIER_DES_CHARGES.md en entier avant d'écrire du code.
Travaille sur une branche dédiée, jamais directement sur master.

Respecte la section 12 : n'utilise ni le code, ni les textes, ni la mise
en page de gerantdesarl.com ; rédige tous les libellés à neuf.

Ordre de travail :
1. outils/config/fiscal-2026.json et outils/lib/, puis le moteur
   outils/voiture-electrique/engine/, avec les tests Vitest T1 à T8 et
   tests/config.test.js. Aucune interface tant que ces tests ne passent pas.
2. La page du simulateur, avec le design du site (styles.css existant),
   la page méthode et la page catalogue outils/index.html.
3. L'entrée « Outils » dans le menu des cinq pages et mentions-legales.html
   avec des champs à compléter clairement marqués.
4. Les workflows : job test dans deploy.yml (avec les nouvelles exclusions
   FTP) et veille.yml.

Pour chaque point de la section 9, expose un paramètre modifiable et un
avertissement visible ; ne tranche pas toi-même. Pose-moi tes questions
avant de démarrer si une règle te paraît ambiguë.
```
