# Site vitrine ARANED — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the 5-page ARANED static marketing website (HTML/CSS/JS, zero dependencies) matching `docs/superpowers/specs/2026-08-13-araned-website-design.md`.

**Architecture:** Five self-contained HTML files sharing one `styles.css` and one `script.js`. No build step, no template engine — the header/nav/footer markup is duplicated identically across the five pages. Logo assets already exist in `assets/` (extracted in a prior session from the brand guideline).

**Tech Stack:** Plain HTML5, CSS3 (custom properties, CSS Grid/Flexbox), vanilla JS (no frameworks). No test runner exists for this project — each task is verified with `grep` assertions against the generated files (see "Testing approach" below) plus opening the page directly in a browser via `file://` (all navigation uses relative paths, so no local server is required).

## Global Constraints

- Two colors only: navy `#152C4B` (primary) and blue-gray `#93A5B3` / `#A9BAC7` (accent, `#A9BAC7` reserved for dark backgrounds) — no gold/mustard, per `docs/superpowers/specs/2026-08-13-araned-website-design.md`.
- Typography: Montserrat (headings, logo) + Inter (body), both sans-serif, self-hosted via `@font-face` with `system-ui` fallback — no Google Fonts CDN.
- Language: French only. Content must match the wording in the spec's "Contenu par page" section verbatim — this is marketing copy already approved by the client, not placeholder text.
- No contact form — mailto link to `arnaud@araned.fr` only.
- No build tools, no npm dependencies, no JS framework.
- Site must work opened directly from the filesystem (`file://index.html`) — all asset and page links are relative, no absolute paths.

## Testing approach

There is no JS test framework in this project (it's static HTML/CSS). Each task's "test" is a `grep -c` assertion run from the project root via the Bash tool, checking that specific required markup/copy exists in the generated file with the expected count. Steps follow the same red/green rhythm as TDD: run the grep first (it fails because the file/content doesn't exist yet), implement, run it again (it passes), commit.

---

### Task 1: Design tokens, base stylesheet, and interaction script

**Files:**
- Create: `styles.css`
- Create: `script.js`

**Interfaces:**
- Produces: CSS custom properties `--color-navy`, `--color-blue-gray`, `--color-blue-gray-light`, `--color-bg-neutral`, `--color-bg-neutral-alt`, `--color-border`, `--font-heading`, `--font-body`, `--max-width`, `--radius` (consumed by all page tasks).
- Produces: CSS classes `.container`, `.site-header`, `.site-header__inner`, `.site-header__logo`, `.site-nav`, `.site-nav__list`, `.menu-toggle`, `.btn`, `.btn--cta`, `.btn--cta-light`, `.hero`, `.hero__baseline`, `.hero__tags`, `.section`, `.section--neutral`, `.section__eyebrow`, `.section__intro`, `.card-grid`, `.card`, `.card--numbered`, `.badge-number`, `.banner`, `.compare-table`, `.stat-grid`, `.stat-card`, `.cta-band`, `.contact-block`, `.site-footer`, `.site-footer__inner`, `.site-footer__brand`, `.site-footer__contact`, `.site-footer__copy` (consumed by all page tasks).
- Produces: JS behavior binding click on `#menu-toggle` to toggle `.is-open` on `#site-nav` (consumed by all page tasks — every page must use these exact IDs in its header markup).

- [ ] **Step 1: Write the failing test**

Run: `grep -c "color-navy" styles.css 2>&1 || echo "FILE NOT FOUND"`
Expected: `FILE NOT FOUND` (file doesn't exist yet)

- [ ] **Step 2: Create `styles.css`**

```css
/* ===== Design tokens ===== */
:root {
  --color-navy: #152C4B;
  --color-blue-gray: #93A5B3;
  --color-blue-gray-light: #A9BAC7;
  --color-bg-neutral: #F9FAFB;
  --color-bg-neutral-alt: #F3F5F7;
  --color-border: #E7EAEE;
  --color-white: #FFFFFF;
  --font-heading: 'Montserrat', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --font-body: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --max-width: 1120px;
  --radius: 10px;
}

@font-face {
  font-family: 'Montserrat';
  src: url('assets/fonts/Montserrat-Variable.woff2') format('woff2');
  font-weight: 400 800;
  font-display: swap;
}

@font-face {
  font-family: 'Inter';
  src: url('assets/fonts/Inter-Variable.woff2') format('woff2');
  font-weight: 300 700;
  font-display: swap;
}

/* ===== Reset ===== */
*, *::before, *::after { box-sizing: border-box; }
body, h1, h2, h3, h4, p, ul, ol, figure { margin: 0; }
ul { padding: 0; list-style: none; }
img { max-width: 100%; display: block; }
a { color: inherit; text-decoration: none; }

body {
  font-family: var(--font-body);
  font-weight: 400;
  color: var(--color-navy);
  background: var(--color-white);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

h1, h2, h3 {
  font-family: var(--font-heading);
  font-weight: 700;
  line-height: 1.2;
  color: var(--color-navy);
}

h1 { font-size: clamp(2rem, 4vw + 1rem, 3.25rem); }
h2 { font-size: clamp(1.5rem, 2vw + 1rem, 2.25rem); }
h3 { font-size: 1.125rem; }

p { max-width: 62ch; }

.container {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 24px;
}

/* ===== Header ===== */
.site-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--color-white);
  border-bottom: 1px solid var(--color-border);
}

.site-header__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 72px;
}

.site-header__logo img { height: 36px; width: auto; }

.site-nav__list {
  display: flex;
  align-items: center;
  gap: 32px;
}

.site-nav__list a {
  font-family: var(--font-heading);
  font-weight: 600;
  font-size: 0.9375rem;
  color: var(--color-navy);
}

.site-nav__list a.is-active { color: var(--color-blue-gray); }

.btn {
  display: inline-block;
  padding: 10px 24px;
  border-radius: 6px;
  font-family: var(--font-heading);
  font-weight: 700;
  font-size: 0.9375rem;
}

.btn--cta {
  background: var(--color-navy);
  color: var(--color-white) !important;
}

.btn--cta-light {
  background: var(--color-white);
  color: var(--color-navy) !important;
}

.menu-toggle {
  display: none;
  flex-direction: column;
  gap: 5px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
}

.menu-toggle span {
  width: 24px;
  height: 2px;
  background: var(--color-navy);
}

/* ===== Hero ===== */
.hero {
  background: var(--color-navy);
  color: var(--color-white);
  padding: 96px 0 80px;
}

.hero h1 { color: var(--color-white); }
.hero .hero__baseline { font-size: 1.25rem; margin-top: 16px; color: var(--color-blue-gray-light); max-width: 48ch; }
.hero .hero__tags { margin-top: 24px; font-family: var(--font-heading); font-size: 0.9375rem; letter-spacing: 0.02em; color: var(--color-blue-gray-light); }
.hero .btn { margin-top: 32px; }

/* ===== Sections ===== */
.section { padding: 80px 0; }
.section--neutral { background: var(--color-bg-neutral); }
.section__eyebrow {
  font-family: var(--font-heading);
  font-weight: 700;
  font-size: 0.8125rem;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: var(--color-blue-gray);
  margin-bottom: 12px;
}
.section__intro { margin-top: 16px; max-width: 62ch; color: #445; }

/* ===== Cards grid ===== */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 24px;
  margin-top: 40px;
}

.card {
  background: var(--color-bg-neutral);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 32px;
}

.card h3 { margin-bottom: 8px; }
.card p { color: #556; font-size: 0.9375rem; max-width: none; }
.card .card__eyebrow { font-family: var(--font-heading); font-size: 0.8125rem; font-style: italic; color: var(--color-blue-gray); margin-bottom: 4px; }

.card--numbered { display: flex; gap: 20px; align-items: flex-start; }

.badge-number {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--color-navy);
  color: var(--color-white);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-heading);
  font-weight: 700;
}

.card--numbered ul { margin-top: 12px; }
.card--numbered li { font-size: 0.9375rem; color: #556; padding-left: 16px; position: relative; margin-top: 6px; }
.card--numbered li::before { content: '•'; position: absolute; left: 0; color: var(--color-blue-gray); }

/* ===== Banner ===== */
.banner {
  background: var(--color-navy);
  color: var(--color-white);
  border-radius: var(--radius);
  padding: 32px;
  margin-top: 40px;
  font-family: var(--font-heading);
  font-weight: 600;
  font-size: 1.0625rem;
}
.banner .banner__sub { font-family: var(--font-body); font-weight: 400; font-size: 0.9375rem; margin-top: 8px; color: var(--color-blue-gray-light); }

.closing-line { margin-top: 40px; font-style: italic; color: var(--color-blue-gray); max-width: 62ch; }

/* ===== Comparison table ===== */
.compare-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 40px;
}

.compare-table th, .compare-table td {
  text-align: left;
  padding: 16px;
  border-bottom: 1px solid var(--color-border);
  vertical-align: top;
}

.compare-table th {
  font-family: var(--font-heading);
  font-size: 0.8125rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-blue-gray);
}

.compare-table td.compare-table__limit { color: var(--color-blue-gray); font-style: italic; }

/* ===== Stats ===== */
.stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 24px; margin-top: 40px; }
.stat-card { background: var(--color-bg-neutral); border: 1px solid var(--color-border); border-radius: var(--radius); padding: 32px; }
.stat-card .stat-number { font-family: var(--font-heading); font-weight: 800; font-size: 2.5rem; color: var(--color-navy); }
.stat-card .stat-label { font-family: var(--font-heading); font-weight: 700; font-size: 0.9375rem; margin-top: 8px; }
.stat-card .stat-detail { font-size: 0.875rem; color: var(--color-blue-gray); margin-top: 4px; }

/* ===== CTA band ===== */
.cta-band { background: var(--color-navy); color: var(--color-white); padding: 64px 0; text-align: center; }
.cta-band h2 { color: var(--color-white); margin: 0 auto; }
.cta-band .btn { margin-top: 24px; }

/* ===== Contact ===== */
.contact-block {
  background: var(--color-bg-neutral);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 40px;
  margin-top: 40px;
  max-width: 480px;
}
.contact-block .contact-block__mail { margin-top: 20px; }

/* ===== Footer ===== */
.site-footer {
  background: var(--color-navy);
  color: var(--color-blue-gray-light);
  padding: 48px 0;
}
.site-footer__inner { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 24px; }
.site-footer__brand { display: flex; align-items: center; gap: 12px; }
.site-footer__brand strong { color: var(--color-white); font-family: var(--font-heading); display: block; }
.site-footer__brand p { font-size: 0.8125rem; margin-top: 2px; }
.site-footer__contact a { color: var(--color-white); font-weight: 600; }
.site-footer__copy { font-size: 0.8125rem; }

/* ===== Responsive ===== */
@media (max-width: 768px) {
  .site-nav {
    position: fixed;
    top: 72px;
    left: 0;
    right: 0;
    bottom: 0;
    background: var(--color-white);
    transform: translateX(100%);
    transition: transform 0.25s ease;
    overflow-y: auto;
  }
  .site-nav.is-open { transform: translateX(0); }
  .site-nav__list { flex-direction: column; align-items: flex-start; padding: 32px 24px; gap: 24px; }
  .menu-toggle { display: flex; }
  .hero { padding: 64px 0 56px; }
  .section { padding: 56px 0; }
  .compare-table thead { display: none; }
  .compare-table, .compare-table tbody, .compare-table tr, .compare-table td { display: block; width: 100%; }
  .compare-table tr { border-bottom: 2px solid var(--color-border); padding-bottom: 8px; margin-bottom: 8px; }
  .compare-table td { border-bottom: none; padding: 4px 0; }
  .compare-table td::before { content: attr(data-label); display: block; font-family: var(--font-heading); font-weight: 700; font-size: 0.75rem; text-transform: uppercase; color: var(--color-blue-gray); margin-bottom: 2px; }
  .site-footer__inner { flex-direction: column; align-items: flex-start; }
}
```

- [ ] **Step 3: Create `script.js`**

```js
document.addEventListener('DOMContentLoaded', function () {
  var toggle = document.getElementById('menu-toggle');
  var nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', function () {
    var isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `grep -c "color-navy" styles.css`
Expected: a number greater than 0 (e.g. `12`)

Run: `grep -c "menu-toggle" script.js`
Expected: `2`

- [ ] **Step 5: Commit**

```bash
git add styles.css script.js
git commit -m "Add design tokens, base stylesheet, and mobile menu script"
```

---

### Task 2: Shared header/footer pattern + `index.html` (Accueil)

**Files:**
- Create: `index.html`

**Interfaces:**
- Consumes: CSS classes and JS DOM IDs from Task 1 (`#menu-toggle`, `#site-nav`, all `.site-header*`/`.site-footer*`/`.hero*`/`.section*`/`.card*`/`.banner`/`.cta-band` classes).
- Consumes: `assets/logo-horizontal.svg`, `assets/logo-icone.svg`, `assets/favicon.svg` (already exist in the repo).
- Produces: the canonical header/footer HTML block that Tasks 3–6 copy verbatim, changing only the `is-active` class placement and the `<title>`/`<meta description>`.

The header/footer block (identical in every page, only the `is-active` class on the current page's nav `<a>` changes):

```html
<header class="site-header">
  <div class="container site-header__inner">
    <a href="index.html" class="site-header__logo" aria-label="ARANED — Accueil">
      <img src="assets/logo-horizontal.svg" alt="ARANED" height="36">
    </a>
    <nav class="site-nav" id="site-nav">
      <ul class="site-nav__list">
        <li><a href="index.html" class="is-active">Accueil</a></li>
        <li><a href="approche.html">Approche</a></li>
        <li><a href="ecosysteme.html">Écosystème</a></li>
        <li><a href="a-propos.html">À propos</a></li>
        <li><a href="contact.html" class="btn btn--cta">Contact</a></li>
      </ul>
    </nav>
    <button class="menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Ouvrir le menu">
      <span></span><span></span><span></span>
    </button>
  </div>
</header>
```

```html
<footer class="site-footer">
  <div class="container site-footer__inner">
    <div class="site-footer__brand">
      <img src="assets/logo-icone.svg" alt="" width="32" height="32">
      <div>
        <strong>ARANED</strong>
        <p>La maîtrise d'ouvrage du dirigeant</p>
      </div>
    </div>
    <div class="site-footer__contact">
      <a href="mailto:arnaud@araned.fr">arnaud@araned.fr</a>
    </div>
    <p class="site-footer__copy">© 2026 ARANED</p>
  </div>
</footer>
<script src="script.js"></script>
```

- [ ] **Step 1: Write the failing test**

Run: `grep -c "Un dirigeant vend une fois dans sa vie" index.html 2>&1 || echo "FILE NOT FOUND"`
Expected: `FILE NOT FOUND`

- [ ] **Step 2: Create `index.html`**

```html
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>ARANED — La maîtrise d'ouvrage du dirigeant</title>
<meta name="description" content="ARANED accompagne les dirigeants de PME dans la préparation, le pilotage et l'après d'une cession d'entreprise.">
<link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="site-header">
  <div class="container site-header__inner">
    <a href="index.html" class="site-header__logo" aria-label="ARANED — Accueil">
      <img src="assets/logo-horizontal.svg" alt="ARANED" height="36">
    </a>
    <nav class="site-nav" id="site-nav">
      <ul class="site-nav__list">
        <li><a href="index.html" class="is-active">Accueil</a></li>
        <li><a href="approche.html">Approche</a></li>
        <li><a href="ecosysteme.html">Écosystème</a></li>
        <li><a href="a-propos.html">À propos</a></li>
        <li><a href="contact.html" class="btn btn--cta">Contact</a></li>
      </ul>
    </nav>
    <button class="menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Ouvrir le menu">
      <span></span><span></span><span></span>
    </button>
  </div>
</header>

<main>
  <section class="hero">
    <div class="container">
      <h1>ARANED</h1>
      <p class="hero__baseline">La maîtrise d'ouvrage du dirigeant</p>
      <p class="hero__tags">Préparer la cession · Piloter l'opération · Gérer l'après</p>
      <a href="contact.html" class="btn btn--cta-light">Prendre contact</a>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <p class="section__eyebrow">Le constat</p>
      <h2>Un dirigeant vend une fois dans sa vie. En face, tout le monde le fait dix fois par an.</h2>
      <div class="card-grid">
        <div class="card card--numbered">
          <div class="badge-number">1</div>
          <div>
            <h3>Il ne sait pas ce que vaut sa société</h3>
            <p>Ni ce qui, dans son entreprise, crée ou détruit cette valeur.</p>
          </div>
        </div>
        <div class="card card--numbered">
          <div class="badge-number">2</div>
          <div>
            <h3>Il ne sait pas si son conseil est bon</h3>
            <p>Il le choisit sur une marque, une plaquette et un déjeuner.</p>
          </div>
        </div>
        <div class="card card--numbered">
          <div class="badge-number">3</div>
          <div>
            <h3>Il découvre trop tard ce qu'il fallait préparer</h3>
            <p>Ce qui se joue trois ans avant ne se rattrape pas six mois avant.</p>
          </div>
        </div>
      </div>
      <div class="banner">La cession est la décision financière la plus importante de sa vie — et la seule qu'il prend sans expérience.</div>
    </div>
  </section>

  <section class="section section--neutral">
    <div class="container">
      <p class="section__eyebrow">La réponse</p>
      <h2>ARANED est la maîtrise d'ouvrage du dirigeant.</h2>
      <p class="section__intro">Définir le besoin, sélectionner et négocier les prestataires, coordonner, assurer le suivi. Les experts sont la maîtrise d'œuvre.</p>
      <div class="card-grid">
        <div class="card">
          <h3>Les experts exécutent</h3>
          <p>Évaluateur, boutique M&amp;A, avocat, cabinet patrimonial</p>
        </div>
        <div class="card">
          <h3>ARANED garantit</h3>
          <p>Que ce soient les bons, et qu'ils travaillent ensemble</p>
        </div>
        <div class="card">
          <h3>Le dirigeant décide</h3>
          <p>En connaissance de cause, à chaque étape</p>
        </div>
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="container">
      <h2>Le meilleur moment pour préparer une cession est toujours plus tôt qu'on ne le croit.</h2>
      <a href="contact.html" class="btn btn--cta-light">Discuter de votre situation</a>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="container site-footer__inner">
    <div class="site-footer__brand">
      <img src="assets/logo-icone.svg" alt="" width="32" height="32">
      <div>
        <strong>ARANED</strong>
        <p>La maîtrise d'ouvrage du dirigeant</p>
      </div>
    </div>
    <div class="site-footer__contact">
      <a href="mailto:arnaud@araned.fr">arnaud@araned.fr</a>
    </div>
    <p class="site-footer__copy">© 2026 ARANED</p>
  </div>
</footer>
<script src="script.js"></script>
</body>
</html>
```

- [ ] **Step 3: Run test to verify it passes**

Run: `grep -c "Un dirigeant vend une fois dans sa vie" index.html`
Expected: `1`

Run: `grep -c 'href="approche.html"' index.html && grep -c 'href="ecosysteme.html"' index.html && grep -c 'href="a-propos.html"' index.html && grep -c 'href="contact.html"' index.html`
Expected: each command outputs a number ≥ `1` (contact.html appears twice: nav CTA + closing CTA)

- [ ] **Step 4: Commit**

```bash
git add index.html
git commit -m "Add Accueil page with header/footer pattern"
```

---

### Task 3: `approche.html`

**Files:**
- Create: `approche.html`

**Interfaces:**
- Consumes: same header/footer pattern as Task 2, with `is-active` moved to the "Approche" `<a>`.
- Consumes: `.compare-table` class from Task 1 for the 4-row comparison table.

- [ ] **Step 1: Write the failing test**

Run: `grep -c "Chacun fait son métier" approche.html 2>&1 || echo "FILE NOT FOUND"`
Expected: `FILE NOT FOUND`

- [ ] **Step 2: Create `approche.html`**

```html
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Approche — ARANED</title>
<meta name="description" content="Le besoin du dirigeant, ce qu'ARANED ne fait pas, l'accompagnement en trois moments, l'enjeu économique et le modèle d'engagement.">
<link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="site-header">
  <div class="container site-header__inner">
    <a href="index.html" class="site-header__logo" aria-label="ARANED — Accueil">
      <img src="assets/logo-horizontal.svg" alt="ARANED" height="36">
    </a>
    <nav class="site-nav" id="site-nav">
      <ul class="site-nav__list">
        <li><a href="index.html">Accueil</a></li>
        <li><a href="approche.html" class="is-active">Approche</a></li>
        <li><a href="ecosysteme.html">Écosystème</a></li>
        <li><a href="a-propos.html">À propos</a></li>
        <li><a href="contact.html" class="btn btn--cta">Contact</a></li>
      </ul>
    </nav>
    <button class="menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Ouvrir le menu">
      <span></span><span></span><span></span>
    </button>
  </div>
</header>

<main>
  <section class="section">
    <div class="container">
      <p class="section__eyebrow">Le besoin</p>
      <h2>Chacun fait son métier. Personne ne fait celui du dirigeant.</h2>
      <table class="compare-table">
        <thead>
          <tr><th>Acteur</th><th>Ce qu'il fait</th><th>Sa limite</th></tr>
        </thead>
        <tbody>
          <tr>
            <td data-label="Acteur"><strong>La boutique M&amp;A</strong></td>
            <td data-label="Ce qu'il fait">Trouve un acheteur et mène la transaction</td>
            <td data-label="Sa limite" class="compare-table__limit">Arrive tard, et n'est payée que si la vente se fait</td>
          </tr>
          <tr>
            <td data-label="Acteur"><strong>L'avocat d'affaires</strong></td>
            <td data-label="Ce qu'il fait">Rédige les actes et sécurise juridiquement</td>
            <td data-label="Sa limite" class="compare-table__limit">Intervient sur l'opération, pas sur l'entreprise</td>
          </tr>
          <tr>
            <td data-label="Acteur"><strong>L'expert-comptable</strong></td>
            <td data-label="Ce qu'il fait">Tient les comptes et connaît l'entreprise</td>
            <td data-label="Sa limite" class="compare-table__limit">N'a aucun intérêt économique à anticiper la cession</td>
          </tr>
          <tr>
            <td data-label="Acteur"><strong>Le cabinet patrimonial</strong></td>
            <td data-label="Ce qu'il fait">Place les fonds une fois la vente faite</td>
            <td data-label="Sa limite" class="compare-table__limit">N'entre en jeu qu'après le closing</td>
          </tr>
        </tbody>
      </table>
      <div class="banner">Personne n'est payé pour représenter le dirigeant, du début à la fin.</div>
    </div>
  </section>

  <section class="section section--neutral">
    <div class="container">
      <p class="section__eyebrow">Le périmètre</p>
      <h2>Ce qu'ARANED ne fait pas</h2>
      <div class="card-grid">
        <div class="card">
          <p class="card__eyebrow">ARANED n'est pas</p>
          <h3>Une banque d'affaires</h3>
          <p>Ne démarche pas les acheteurs. Ne mène pas la négociation.</p>
        </div>
        <div class="card">
          <p class="card__eyebrow">ARANED n'est pas</p>
          <h3>Un cabinet d'avocats</h3>
          <p>Ne rédige aucun acte. Ne délivre aucun conseil juridique.</p>
        </div>
        <div class="card">
          <p class="card__eyebrow">ARANED n'est pas</p>
          <h3>Un gestionnaire de patrimoine</h3>
          <p>Ne réalise aucun bilan. Ne place aucun produit.</p>
        </div>
      </div>
      <div class="banner">
        ARANED ne prend le périmètre de personne.
        <div class="banner__sub">Elle sélectionne les meilleurs sur chaque métier, et les fait travailler ensemble.</div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <p class="section__eyebrow">L'accompagnement</p>
      <h2>Trois moments, un seul interlocuteur</h2>
      <div class="card-grid">
        <div class="card card--numbered">
          <div class="badge-number">1</div>
          <div>
            <h3>Préparer</h3>
            <p class="card__eyebrow">3 ans avant</p>
            <ul>
              <li>Évaluation de la société</li>
              <li>Détermination de la valeur cible</li>
              <li>Structuration du groupe et de l'actionnariat</li>
              <li>Autonomisation des équipes</li>
            </ul>
          </div>
        </div>
        <div class="card card--numbered">
          <div class="badge-number">2</div>
          <div>
            <h3>Céder</h3>
            <p class="card__eyebrow">L'opération</p>
            <ul>
              <li>Sélection de la boutique M&amp;A</li>
              <li>Sélection du cabinet d'avocats</li>
              <li>Dossier de vente et data room</li>
              <li>Signing et closing</li>
            </ul>
          </div>
        </div>
        <div class="card card--numbered">
          <div class="badge-number">3</div>
          <div>
            <h3>Gérer l'après</h3>
            <p class="card__eyebrow">10 ans après</p>
            <ul>
              <li>Cahier des charges patrimonial</li>
              <li>Sélection des cabinets</li>
              <li>Montage des projets</li>
              <li>Pilotage de la holding</li>
            </ul>
          </div>
        </div>
      </div>
      <p class="closing-line">La boutique arrive et repart. L'avocat arrive et repart. ARANED couvre les trois moments.</p>
    </div>
  </section>

  <section class="section section--neutral">
    <div class="container">
      <p class="section__eyebrow">L'enjeu économique</p>
      <h2>La préparation ne joue pas sur les honoraires. Elle joue sur le multiple.</h2>
      <div class="card-grid">
        <div class="card">
          <h3>Dépendance au dirigeant</h3>
          <p>Une entreprise qui ne tourne pas sans lui se décote lourdement</p>
        </div>
        <div class="card">
          <h3>Absence d'équipe autonome</h3>
          <p>L'acheteur reprend un poste à pourvoir, pas une organisation</p>
        </div>
        <div class="card">
          <h3>Actionnariat mal structuré</h3>
          <p>La complexité se paie sur le prix ou sur le délai</p>
        </div>
        <div class="card">
          <h3>Comptes approximatifs</h3>
          <p>Diligence longue, confiance entamée, négociation affaiblie</p>
        </div>
      </div>
      <p class="closing-line">Quelques points d'honoraires d'un côté. Des dizaines de points de valorisation de l'autre.</p>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <p class="section__eyebrow">Le modèle</p>
      <h2>Trois moments, trois natures d'engagement</h2>
      <div class="card-grid">
        <div class="card">
          <h3>Préparer</h3>
          <p class="card__eyebrow">Mission à durée déterminée</p>
          <p>Ne dépend pas qu'une opération ait lieu. Se vend aussi après une cession, côté acquéreur.</p>
        </div>
        <div class="card">
          <h3>Céder</h3>
          <p class="card__eyebrow">Mission longue, une fois par client</p>
          <p>C'est le moment où la valeur préparée se matérialise.</p>
        </div>
        <div class="card">
          <h3>Gérer l'après</h3>
          <p class="card__eyebrow">Accompagnement récurrent</p>
          <p>Le dirigeant sort avec une holding qu'il ne souhaite pas gérer. Relation longue.</p>
        </div>
      </div>
      <div class="banner">Un client acquis en préparation reste accompagné dix ans.</div>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="container site-footer__inner">
    <div class="site-footer__brand">
      <img src="assets/logo-icone.svg" alt="" width="32" height="32">
      <div>
        <strong>ARANED</strong>
        <p>La maîtrise d'ouvrage du dirigeant</p>
      </div>
    </div>
    <div class="site-footer__contact">
      <a href="mailto:arnaud@araned.fr">arnaud@araned.fr</a>
    </div>
    <p class="site-footer__copy">© 2026 ARANED</p>
  </div>
</footer>
<script src="script.js"></script>
</body>
</html>
```

- [ ] **Step 3: Run test to verify it passes**

Run: `grep -c "Chacun fait son métier" approche.html`
Expected: `1`

Run: `grep -c "<tr>" approche.html`
Expected: `5` (1 header row + 4 data rows)

- [ ] **Step 4: Commit**

```bash
git add approche.html
git commit -m "Add Approche page"
```

---

### Task 4: `ecosysteme.html`

**Files:**
- Create: `ecosysteme.html`

**Interfaces:**
- Consumes: same header/footer pattern as Task 2, with `is-active` moved to the "Écosystème" `<a>`.

- [ ] **Step 1: Write the failing test**

Run: `grep -c "Un réseau constitué, métier par métier" ecosysteme.html 2>&1 || echo "FILE NOT FOUND"`
Expected: `FILE NOT FOUND`

- [ ] **Step 2: Create `ecosysteme.html`**

```html
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Écosystème — ARANED</title>
<meta name="description" content="Le réseau de prestataires sélectionnés par ARANED et la règle de non-rétrocession qui garantit son indépendance.">
<link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="site-header">
  <div class="container site-header__inner">
    <a href="index.html" class="site-header__logo" aria-label="ARANED — Accueil">
      <img src="assets/logo-horizontal.svg" alt="ARANED" height="36">
    </a>
    <nav class="site-nav" id="site-nav">
      <ul class="site-nav__list">
        <li><a href="index.html">Accueil</a></li>
        <li><a href="approche.html">Approche</a></li>
        <li><a href="ecosysteme.html" class="is-active">Écosystème</a></li>
        <li><a href="a-propos.html">À propos</a></li>
        <li><a href="contact.html" class="btn btn--cta">Contact</a></li>
      </ul>
    </nav>
    <button class="menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Ouvrir le menu">
      <span></span><span></span><span></span>
    </button>
  </div>
</header>

<main>
  <section class="section">
    <div class="container">
      <p class="section__eyebrow">L'écosystème</p>
      <h2>Un réseau constitué, métier par métier</h2>
      <div class="card-grid">
        <div class="card">
          <h3>Évaluation</h3>
          <p>Experts de la valorisation de PME, plusieurs centaines d'opérations au compteur</p>
        </div>
        <div class="card">
          <h3>Boutiques M&amp;A</h3>
          <p>Du mid-market régional aux maisons de premier plan, selon la taille de l'opération</p>
        </div>
        <div class="card">
          <h3>Avocats d'affaires</h3>
          <p>Cabinets nationaux à maillage régional, sur la structuration et la transaction</p>
        </div>
        <div class="card">
          <h3>Audit &amp; expertise comptable</h3>
          <p>Grands cabinets, sur la diligence vendeur et la structuration</p>
        </div>
        <div class="card">
          <h3>Accompagnement des équipes</h3>
          <p>Spécialistes de l'autonomisation des organisations</p>
        </div>
        <div class="card">
          <h3>Conseil patrimonial</h3>
          <p>Cabinets indépendants, sur la phase post-cession</p>
        </div>
      </div>
      <p class="closing-line">Le choix du prestataire n'est pas laissé au hasard : il est instruit, comparé et négocié pour le compte du dirigeant.</p>
    </div>
  </section>

  <section class="section section--neutral">
    <div class="container">
      <p class="section__eyebrow">La règle</p>
      <h2>ARANED n'est payée par aucun prestataire qu'elle recommande.</h2>
      <p class="section__intro">Les rétrocessions proposées par les prestataires ne sont pas encaissées : elles sont répercutées sur les honoraires du client.</p>
      <div class="card-grid">
        <div class="card">
          <h3>La boutique M&amp;A</h3>
          <p>est payée au closing</p>
        </div>
        <div class="card">
          <h3>L'avocat</h3>
          <p>au volume d'actes</p>
        </div>
        <div class="card">
          <h3>Le cabinet patrimonial</h3>
          <p>quand les fonds arrivent</p>
        </div>
      </div>
      <div class="banner">ARANED est le seul acteur qui peut dire à un dirigeant : « ne vendez pas maintenant ».</div>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="container site-footer__inner">
    <div class="site-footer__brand">
      <img src="assets/logo-icone.svg" alt="" width="32" height="32">
      <div>
        <strong>ARANED</strong>
        <p>La maîtrise d'ouvrage du dirigeant</p>
      </div>
    </div>
    <div class="site-footer__contact">
      <a href="mailto:arnaud@araned.fr">arnaud@araned.fr</a>
    </div>
    <p class="site-footer__copy">© 2026 ARANED</p>
  </div>
</footer>
<script src="script.js"></script>
</body>
</html>
```

- [ ] **Step 3: Run test to verify it passes**

Run: `grep -c "Un réseau constitué, métier par métier" ecosysteme.html`
Expected: `1`

Run: `grep -c "ne vendez pas maintenant" ecosysteme.html`
Expected: `1`

- [ ] **Step 4: Commit**

```bash
git add ecosysteme.html
git commit -m "Add Écosystème page"
```

---

### Task 5: `a-propos.html`

**Files:**
- Create: `a-propos.html`

**Interfaces:**
- Consumes: same header/footer pattern as Task 2, with `is-active` moved to the "À propos" `<a>`.
- Consumes: `.stat-grid`/`.stat-card` classes from Task 1 for the 3 key-figure cards.

- [ ] **Step 1: Write the failing test**

Run: `grep -c "Arnaud Eichholtzer" a-propos.html 2>&1 || echo "FILE NOT FOUND"`
Expected: `FILE NOT FOUND`

- [ ] **Step 2: Create `a-propos.html`**

```html
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>À propos — ARANED</title>
<meta name="description" content="Arnaud Eichholtzer, fondateur d'ARANED : 15 ans de conseil, 8 ans de direction opérationnelle, une cession pilotée côté vendeur.">
<link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="site-header">
  <div class="container site-header__inner">
    <a href="index.html" class="site-header__logo" aria-label="ARANED — Accueil">
      <img src="assets/logo-horizontal.svg" alt="ARANED" height="36">
    </a>
    <nav class="site-nav" id="site-nav">
      <ul class="site-nav__list">
        <li><a href="index.html">Accueil</a></li>
        <li><a href="approche.html">Approche</a></li>
        <li><a href="ecosysteme.html">Écosystème</a></li>
        <li><a href="a-propos.html" class="is-active">À propos</a></li>
        <li><a href="contact.html" class="btn btn--cta">Contact</a></li>
      </ul>
    </nav>
    <button class="menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Ouvrir le menu">
      <span></span><span></span><span></span>
    </button>
  </div>
</header>

<main>
  <section class="section">
    <div class="container">
      <p class="section__eyebrow">Qui est derrière</p>
      <h2>Arnaud Eichholtzer</h2>
      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-number">15 ans</div>
          <div class="stat-label">de conseil</div>
          <div class="stat-detail">Vasco'Dym · KPMG<br>Audaperf · Finareg</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">8 ans</div>
          <div class="stat-label">de direction opérationnelle</div>
          <div class="stat-detail">COO d'un groupe éditeur de logiciels médicaux</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">1 cession</div>
          <div class="stat-label">pilotée côté vendeur</div>
          <div class="stat-detail">De la préparation jusqu'au closing</div>
        </div>
      </div>
    </div>
  </section>

  <section class="section section--neutral">
    <div class="container">
      <div class="card-grid">
        <div class="card">
          <h3>Cession</h3>
          <p class="card__eyebrow">Opération conduite côté vendeur</p>
          <ul>
            <li>Sélection et pilotage de la banque d'affaires mandatée</li>
            <li>Gestion des data rooms · analyse des lettres d'intention</li>
            <li>Coordination des cabinets d'avocats · négociation</li>
            <li>Conseil au dirigeant jusqu'au signing et au closing</li>
          </ul>
        </div>
        <div class="card">
          <h3>Gestion de patrimoine</h3>
          <p class="card__eyebrow">Mandat en cours</p>
          <ul>
            <li>Définition de la stratégie patrimoniale du dirigeant</li>
            <li>Sélection et mise en concurrence des cabinets</li>
            <li>Coordination du montage des opérations</li>
            <li>Suivi et reporting consolidé</li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="container site-footer__inner">
    <div class="site-footer__brand">
      <img src="assets/logo-icone.svg" alt="" width="32" height="32">
      <div>
        <strong>ARANED</strong>
        <p>La maîtrise d'ouvrage du dirigeant</p>
      </div>
    </div>
    <div class="site-footer__contact">
      <a href="mailto:arnaud@araned.fr">arnaud@araned.fr</a>
    </div>
    <p class="site-footer__copy">© 2026 ARANED</p>
  </div>
</footer>
<script src="script.js"></script>
</body>
</html>
```

- [ ] **Step 3: Run test to verify it passes**

Run: `grep -c "Arnaud Eichholtzer" a-propos.html`
Expected: a number ≥ `1`

Run: `grep -c "stat-card" a-propos.html`
Expected: `3`

- [ ] **Step 4: Commit**

```bash
git add a-propos.html
git commit -m "Add À propos page"
```

---

### Task 6: `contact.html`

**Files:**
- Create: `contact.html`

**Interfaces:**
- Consumes: same header/footer pattern as Task 2, with `is-active` moved to the "Contact" `<a>`.
- Consumes: `.contact-block` class from Task 1.

- [ ] **Step 1: Write the failing test**

Run: `grep -c "mailto:arnaud@araned.fr" contact.html 2>&1 || echo "FILE NOT FOUND"`
Expected: `FILE NOT FOUND`

- [ ] **Step 2: Create `contact.html`**

```html
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Contact — ARANED</title>
<meta name="description" content="Prendre contact avec Arnaud Eichholtzer, ARANED — la maîtrise d'ouvrage du dirigeant.">
<link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="site-header">
  <div class="container site-header__inner">
    <a href="index.html" class="site-header__logo" aria-label="ARANED — Accueil">
      <img src="assets/logo-horizontal.svg" alt="ARANED" height="36">
    </a>
    <nav class="site-nav" id="site-nav">
      <ul class="site-nav__list">
        <li><a href="index.html">Accueil</a></li>
        <li><a href="approche.html">Approche</a></li>
        <li><a href="ecosysteme.html">Écosystème</a></li>
        <li><a href="a-propos.html">À propos</a></li>
        <li><a href="contact.html" class="btn btn--cta is-active">Contact</a></li>
      </ul>
    </nav>
    <button class="menu-toggle" id="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Ouvrir le menu">
      <span></span><span></span><span></span>
    </button>
  </div>
</header>

<main>
  <section class="section">
    <div class="container">
      <h1>Le meilleur moment pour préparer une cession est toujours plus tôt qu'on ne le croit.</h1>
      <p class="section__intro">La première conversation ne coûte rien et clarifie beaucoup : où en est l'entreprise, ce qui la valorise, ce qui la freine, et à quel horizon l'opération devient réaliste.</p>
      <div class="contact-block">
        <strong>Arnaud Eichholtzer</strong>
        <p>ARANED</p>
        <a href="mailto:arnaud@araned.fr" class="btn btn--cta contact-block__mail">arnaud@araned.fr</a>
      </div>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="container site-footer__inner">
    <div class="site-footer__brand">
      <img src="assets/logo-icone.svg" alt="" width="32" height="32">
      <div>
        <strong>ARANED</strong>
        <p>La maîtrise d'ouvrage du dirigeant</p>
      </div>
    </div>
    <div class="site-footer__contact">
      <a href="mailto:arnaud@araned.fr">arnaud@araned.fr</a>
    </div>
    <p class="site-footer__copy">© 2026 ARANED</p>
  </div>
</footer>
<script src="script.js"></script>
</body>
</html>
```

- [ ] **Step 3: Run test to verify it passes**

Run: `grep -c "mailto:arnaud@araned.fr" contact.html`
Expected: `2` (footer link + contact block link)

- [ ] **Step 4: Commit**

```bash
git add contact.html
git commit -m "Add Contact page"
```

---

### Task 7: Cross-page QA and responsive verification

**Files:**
- Modify (if issues found): any of `index.html`, `approche.html`, `ecosysteme.html`, `a-propos.html`, `contact.html`, `styles.css`

**Interfaces:**
- Consumes: all files from Tasks 1–6. This task has no new interfaces — it verifies the contract between them holds (every page links to every other page, every page loads the same CSS/JS/assets).

- [ ] **Step 1: Write the failing test (link/asset integrity check)**

Run this from the project root — it checks that all 5 pages exist, all 5 pages reference `styles.css` and `script.js`, and each page's nav contains links to all 5 pages:

```bash
for page in index approche ecosysteme a-propos contact; do
  file="$page.html"
  if [ ! -f "$file" ]; then echo "MISSING: $file"; continue; fi
  for target in index approche ecosysteme a-propos contact; do
    grep -q "href=\"$target.html\"" "$file" || echo "MISSING LINK: $file -> $target.html"
  done
  grep -q 'href="styles.css"' "$file" || echo "MISSING CSS: $file"
  grep -q 'src="script.js"' "$file" || echo "MISSING JS: $file"
  grep -q 'href="assets/favicon.svg"' "$file" || echo "MISSING FAVICON: $file"
done
```

Expected: at this point in the plan (Tasks 1–6 done) this should already print nothing — this step exists to catch regressions. If it prints anything, that's the "failing test."

- [ ] **Step 2: Fix any issues reported**

If Step 1 printed `MISSING LINK`, `MISSING CSS`, `MISSING JS`, or `MISSING FAVICON` for any file, open that file and add the missing reference, matching the pattern used in the other pages from Tasks 2–6.

- [ ] **Step 3: Verify exactly one `is-active` per page's nav**

Run:
```bash
for page in index approche ecosysteme a-propos contact; do
  count=$(grep -o 'is-active' "$page.html" | wc -l)
  echo "$page.html: $count"
done
```
Expected: every line shows `1` (each page marks exactly one nav item active — `contact.html` will show its `is-active` on the `<a>` that also has `btn btn--cta`).

- [ ] **Step 4: Manual visual/responsive check**

Open `index.html` directly in a browser (double-click the file, or drag it into a browser window — no server needed since all links are relative). Verify:
- The mobile menu button appears and toggles the nav when the window is narrowed below 768px.
- Every nav link and footer mailto link navigates correctly.
- The comparison table on `approche.html` collapses to a stacked layout with visible row labels below 768px.
- Colors match the two-color palette (navy `#152C4B` sections + neutral gray sections) — no gold/orange anywhere.

Note any visual issues found and fix them in `styles.css` or the relevant page.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "Cross-page QA pass: verify links, active states, and responsive layout"
```

---

### Task 8 (optional, manual): Self-host Montserrat and Inter font files

This task is **optional** — the site already renders correctly with the `system-ui` fallback declared in `--font-heading`/`--font-body` (Task 1), since a missing `@font-face` source simply fails silently and the browser falls back to the next font in the stack. Do this task whenever brand-exact typography matters more than the system-font approximation.

**Files:**
- Create: `assets/fonts/Montserrat-Variable.woff2`
- Create: `assets/fonts/Inter-Variable.woff2`

**Interfaces:**
- Consumes: the `@font-face` rules already written in `styles.css` (Task 1), which point to exactly these two file paths. No CSS changes needed if the files are added with these exact names.

- [ ] **Step 1: Download the two font files**

These are open-source (SIL OFL licensed) variable fonts from Google's official `google/fonts` repository — safe to self-host and redistribute. Download them into `assets/fonts/`:

```bash
mkdir -p assets/fonts
curl -L -o assets/fonts/Montserrat-Variable.woff2 "https://github.com/google/fonts/raw/main/ofl/montserrat/Montserrat%5Bwght%5D.ttf"
curl -L -o assets/fonts/Inter-Variable.woff2 "https://github.com/google/fonts/raw/main/ofl/inter/Inter%5Bopsz,wght%5D.ttf"
```

Note: these URLs serve `.ttf` files (the `google/fonts` repo doesn't host pre-built `.woff2`). Browsers load `.ttf` via `@font-face` correctly, just less compressed than `.woff2`. If you want true `.woff2` compression, run the downloaded `.ttf` files through any offline TTF→WOFF2 converter and replace the files in place — the filenames and `styles.css` don't need to change either way.

If the `google/fonts` repo paths above have moved (GitHub repo structure changes occasionally), download the current variable font files directly from [fonts.google.com](https://fonts.google.com/specimen/Montserrat) and [fonts.google.com](https://fonts.google.com/specimen/Inter) instead, saving them under the same two filenames.

- [ ] **Step 2: Verify the files downloaded correctly**

Run: `ls -la assets/fonts/`
Expected: both files listed with non-zero size (a valid font file is at minimum tens of KB).

- [ ] **Step 3: Verify in browser**

Open `index.html` in a browser, inspect the `<h1>ARANED</h1>` element, and confirm the computed font-family resolves to "Montserrat" (browser dev tools → Computed → font-family) rather than falling through to `system-ui`.

- [ ] **Step 4: Commit**

```bash
git add assets/fonts/
git commit -m "Self-host Montserrat and Inter font files"
```

---

## Self-Review Notes

- **Spec coverage:** every section of `docs/superpowers/specs/2026-08-13-araned-website-design.md`'s "Contenu par page" is implemented in Tasks 2–6, section by section, with exact copy from the source PDF. The two-color palette and Montserrat/Inter typography direction from the spec's "Identité visuelle" section is implemented in Task 1's CSS custom properties. Navigation and footer are implemented once (Task 2) and replicated identically (Tasks 3–6). Responsive behavior (menu burger, stacked comparison table) is implemented in Task 1's media query and verified in Task 7.
- **No form:** confirmed no `<form>` element anywhere in the plan — `contact.html` only has `mailto:` links, per spec.
- **No CDN/build step:** confirmed — all CSS/JS is hand-written, fonts are self-hosted (Task 8, optional), no `package.json` or bundler anywhere in this plan.
