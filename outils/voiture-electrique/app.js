// @ts-check
/**
 * Interface du simulateur : lecture du formulaire, affichage des résultats, graphiques, scénarios, exports.
 * Tous les calculs sont faits par le moteur (engine/) ; rien n'est envoyé à un serveur.
 */
import { chargerParametres, fichierPourAnnee, derniereVerification, valeursPourAnnee, aujourdhuiISO } from '../lib/params.js';
import { formatEuro, formatEuroCentimes, formatNombre, formatPourcent, formatDate } from '../lib/format.js';
import { simulate, synthese, totauxParPoste, valider, poidsVue, DEFAUTS, POSTES } from './engine/simulate.js';
import { STATUTS, VUES, VUES_POUR, SCENARIOS, POSTES_LIBELLES, PAYEURS, LIGNES_A, LIGNES_B } from './libelles.js';

const CONFIG = '../config/';
const COMPAT = new URLSearchParams(location.search).get('compat') === '1';
const SVG = 'http://www.w3.org/2000/svg';

/** @type {import('../lib/params.js').ParametresParAnnee} */
let P = {};
/** @type {ReturnType<typeof simulate> | null} */
let resultat = null;
/** @type {import('./engine/simulate.js').Entrees | null} */
let entreesCourantes = null;

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const form = /** @type {HTMLFormElement} */ ($('formulaire'));

/* ---------- Formulaire ---------- */

/** Champs nommés du formulaire. */
function champs() {
  return /** @type {(HTMLInputElement|HTMLSelectElement)[]} */ (Array.from(form.elements).filter((el) => 'name' in el && /** @type {any} */ (el).name));
}

/** Valeurs des paramètres de l'année de mise en service, sans surcharge. */
function valeursConfig() {
  const annee = Number(/** @type {HTMLInputElement} */ (form.elements.namedItem('anneeDebut'))?.value) || DEFAUTS.anneeDebut;
  return valeursPourAnnee(P, annee);
}

/**
 * Lit le formulaire. Les surcharges (« s:clé ») ne sont retenues que si elles diffèrent du fichier de paramètres,
 * pour que les années suivantes gardent leurs propres valeurs.
 * @returns {import('./engine/simulate.js').Entrees}
 */
function lireEntrees() {
  const config = valeursConfig();
  /** @type {Record<string, any>} */
  const e = { surcharges: {} };
  for (const el of champs()) {
    if (el instanceof HTMLInputElement && el.type === 'radio' && !el.checked) continue;
    /** @type {any} */
    let val;
    if (el instanceof HTMLInputElement && el.type === 'checkbox') val = el.checked;
    else if (el.dataset.type === 'nombre') {
      val = parseFloat(el.value.replace(',', '.'));
      if (Number.isNaN(val)) val = el.name === 'prix' ? NaN : 0;
    } else val = el.value;
    if ('pct' in el.dataset) val = Math.round(val * 1e6) / 1e8;
    if (el.name.startsWith('s:')) {
      const cle = el.name.slice(2);
      if (val !== config[cle]) e.surcharges[cle] = val;
    } else e[el.name] = val;
  }
  e.kmPro = Math.round((e.kmTotal || 0) * (e.partPro || 0));
  delete e.partPro;
  e.compat = COMPAT;
  return /** @type {any} */ ({ ...DEFAUTS, ...e });
}

/**
 * Remplit le formulaire.
 * @param {Partial<import('./engine/simulate.js').Entrees>} e
 */
function ecrireEntrees(e) {
  const config = { ...valeursPourAnnee(P, e.anneeDebut || DEFAUTS.anneeDebut), ...(e.surcharges || {}) };
  for (const el of champs()) {
    const surcharge = el.name.startsWith('s:');
    const val = surcharge ? config[el.name.slice(2)]
      : el.name === 'partPro' ? partProfessionnelle(e)
      : /** @type {any} */ (e)[el.name];
    if (val === undefined) continue;
    if (el instanceof HTMLInputElement && el.type === 'radio') el.checked = el.value === String(val);
    else if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = Boolean(val);
    else el.value = 'pct' in el.dataset ? String(Math.round(val * 1e4) / 100) : String(val);
  }
}

/**
 * Part des km professionnels, arrondie au pas de 5 % de la liste.
 * @param {Partial<import('./engine/simulate.js').Entrees>} e
 */
function partProfessionnelle(e) {
  if (e.kmPro === undefined || !e.kmTotal) return undefined;
  return Math.min(Math.round(e.kmPro / e.kmTotal * 20) / 20, 1);
}

/** Affiche les valeurs de paramètres citées dans les textes (data-param). */
function afficherParametresCites() {
  const v = valeursConfig();
  for (const el of document.querySelectorAll('[data-param]')) {
    const cle = /** @type {HTMLElement} */ (el).dataset.param || '';
    const val = v[cle];
    el.textContent = typeof val === 'number' ? formatEuro(val) : (/^\d{4}-\d{2}-\d{2}$/.test(val) ? formatDate(val) : String(val));
  }
}

/** Champs visibles selon le statut et la saisie. */
function adapterFormulaire(/** @type {import('./engine/simulate.js').Entrees} */ e) {
  const tns = e.statut === 'tns';
  $('bloc-methode').classList.toggle('cache', tns);
  $('note-tns').classList.toggle('cache', !tns);
  $('bloc-cotisTNS').classList.toggle('cache', !tns);
  $('bloc-confirmation').classList.toggle('cache', !(e.benefice < 0));
  const radioAssocie = /** @type {HTMLInputElement} */ (document.querySelector('input[name="vue"][value="associe"]'));
  radioAssocie.disabled = !e.associe;
  if (!e.associe && radioAssocie.checked) /** @type {HTMLInputElement} */ (document.querySelector('input[name="vue"][value="consolide"]')).checked = true;
}

/* ---------- Calcul et affichage ---------- */

function vueCourante() {
  return /** @type {import('./engine/simulate.js').Vue} */ (/** @type {HTMLInputElement} */ (document.querySelector('input[name="vue"]:checked')).value);
}

function recalculer() {
  const e = lireEntrees();
  entreesCourantes = e;
  adapterFormulaire(e);
  afficherParametresCites();
  $('kmPro-calcule').textContent = `soit ${formatNombre(e.kmPro)} km par an`;
  const { erreurs, avertissements } = valider(e, P);
  for (const el of document.querySelectorAll('.erreur')) el.textContent = '';
  for (const el of form.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
  for (const err of erreurs) {
    const msg = document.getElementById('err-' + err.champ);
    if (msg) msg.textContent = err.message;
    form.querySelector(`[name="${err.champ}"]`)?.setAttribute('aria-invalid', 'true');
  }
  $('resultats').setAttribute('aria-busy', 'false');
  if (erreurs.length) {
    resultat = null;
    afficherAlertes([{ classe: 'alerte--erreur', html: '<strong>Saisie à corriger :</strong> ' + erreurs.map((x) => echapper(x.message)).join(' ') }]);
    for (const id of ['carte-A', 'carte-B']) {
      $(id).querySelector('[data-montant]').textContent = '—';
      $(id).querySelector('[data-repartition]').textContent = '';
      $(id).querySelector('[data-badge]').classList.add('cache');
      $(id).querySelector('[data-gain]').classList.add('cache');
    }
    $('ecart').textContent = '';
    return;
  }
  resultat = simulate(e, P);
  const alertes = [];
  if (COMPAT) alertes.push({ classe: '', html: 'Mode de contrôle actif (paramètre d’adresse).' });
  for (const p of parametresEchus(e)) {
    alertes.push({ classe: '', html: `<strong>Paramètre en cours de vérification :</strong> ${echapper(p.libelle)} (dernière vérification le ${formatDate(p.verifieLe)}).` });
  }
  if (resultat.alertes.length) {
    alertes.push({ classe: '', html: `<strong>Points de votre résultat à valider avec votre expert-comptable</strong><ul>${resultat.alertes.map((a) => `<li>${echapper(a.message)}</li>`).join('')}</ul>` });
  }
  if (avertissements.length) {
    alertes.push({ classe: 'alerte--info', html: `<strong>À noter</strong><ul>${avertissements.map((a) => `<li>${echapper(a.message)}</li>`).join('')}</ul>` });
  }
  afficherAlertes(alertes);
  afficherSynthese();
  afficherGraphique();
  initialiserSensibilite(false);
  afficherTableaux();
  if (/** @type {HTMLDetailsElement} */ ($('multi')).open) afficherMultiStatuts();
  preparerDossier();
}

/** Paramètres des années simulées dont l'échéance de revue est dépassée. */
function parametresEchus(/** @type {import('./engine/simulate.js').Entrees} */ e) {
  const aujourdhui = aujourdhuiISO();
  /** @type {Map<string, import('../lib/params.js').Parametre>} */
  const echus = new Map();
  for (let i = 0; i < e.duree; i++) {
    const f = fichierPourAnnee(P, e.anneeDebut + i);
    for (const [cle, p] of Object.entries(f.parametres)) if (p.prochaineEcheance < aujourdhui) echus.set(cle, p);
  }
  return [...echus.values()];
}

/** @param {{classe: string, html: string}[]} liste */
function afficherAlertes(liste) {
  $('alertes').innerHTML = liste.map((a) => `<div class="alerte ${a.classe}">${a.html}</div>`).join('');
}

function afficherSynthese() {
  if (!resultat) return;
  const vue = vueCourante();
  const s = synthese(resultat, vue);
  const pfu = formatPourcent(resultat.pfu);
  $('aide-vue').textContent = {
    consolide: 'Coûts additionnés de la personne et de la société : les indemnités versées et reçues s’annulent.',
    personne: 'Ce que la personne paie de sa poche, net de ce qu’elle reçoit.',
    societe: 'Ce que l’opération coûte à la société, après impôt sur les sociétés.',
    associe: `Un euro dépensé par la société aurait sinon pu être distribué en dividende, imposé à ${pfu} : il ne coûte donc à l’associé que ${formatPourcent(1 - resultat.pfu)} d’euro.`,
  }[vue];
  for (const k of /** @type {const} */ (['A', 'B'])) {
    const carte = $('carte-' + k);
    carte.querySelector('[data-montant]').textContent = formatEuro(k === 'A' ? s.coutA : s.coutB);
    carte.querySelector('[data-repartition]').textContent = `dont personne ${formatEuro(s.personne[k])} · société ${formatEuro(s.societe[k])}`;
    const gagne = s.moinsCouteux === k;
    carte.classList.toggle('est-moins-couteux', gagne);
    carte.querySelector('[data-badge]').classList.toggle('cache', !gagne);
    const gain = carte.querySelector('[data-gain]');
    gain.classList.toggle('cache', !gagne);
    gain.innerHTML = gagne
      ? `−${formatEuro(Math.abs(s.ecart))}${s.ecartPct === null ? '' : ` (−${texteEcartPct(s)})`}<span>par rapport au scénario ${k === 'A' ? 'B' : 'A'}</span>`
      : '';
  }
  const duree = resultat.entrees.duree;
  $('ecart').textContent = s.moinsCouteux === 'egalite'
    ? `Selon vos hypothèses, les deux solutions coûtent autant sur ${duree} ans.`
    : `Selon vos hypothèses, la solution la moins coûteuse sur ${duree} ans est ${s.moinsCouteux === 'A' ? 'l’achat personnel' : 'l’achat par la société'}, avec un écart de ${formatEuro(Math.abs(s.ecart))}${s.ecartPct === null ? '' : `, soit ${texteEcartPct(s)} de moins que l’autre solution`} (coût pour ${VUES_POUR[vue]}).`;
}

/**
 * Écart en % du scénario le plus cher, arrondi à l'unité.
 * @param {{ ecartPct: number | null }} s
 */
function texteEcartPct(s) {
  return s.ecartPct === null ? '—' : formatPourcent(Math.round(s.ecartPct * 100) / 100);
}

/* ---------- Graphique en barres empilées ---------- */

/**
 * @param {string} nom
 * @param {Record<string, string|number>} attrs
 */
function svgEl(nom, attrs = {}) {
  const el = document.createElementNS(SVG, nom);
  for (const [k, val] of Object.entries(attrs)) el.setAttribute(k, String(val));
  return el;
}

function afficherLegende() {
  $('legende').innerHTML = POSTES.map((p) => `<span><i style="background:var(--poste-${p})"></i>${POSTES_LIBELLES[p]}</span>`).join('');
}

function afficherGraphique() {
  if (!resultat) return;
  const vue = vueCourante();
  const series = /** @type {const} */ (['A', 'B']).map((k) => ({ k, totaux: totauxParPoste(resultat[k].lignes, vue, resultat.pfu) }));
  let min = 0;
  let max = 0;
  for (const s of series) {
    const pos = POSTES.reduce((t, p) => t + Math.max(s.totaux[p], 0), 0);
    const neg = POSTES.reduce((t, p) => t + Math.min(s.totaux[p], 0), 0);
    max = Math.max(max, pos);
    min = Math.min(min, neg);
  }
  const L = largeurGraphique('graphique'), gauche = 80, droite = 12, hBarre = 34, ecart = 28, haut = 8;
  const H = haut + series.length * (hBarre + ecart) + 24;
  const etendue = (max - min) || 1;
  const x = (/** @type {number} */ val) => gauche + (val - min) / etendue * (L - gauche - droite);
  const svg = svgEl('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img', 'aria-label': 'Répartition du coût de chaque scénario par poste. Les valeurs détaillées figurent dans le tableau.' });
  // Graduations
  const pas = graduation(etendue);
  for (let t = Math.ceil(min / pas) * pas; t <= max; t += pas) {
    svg.append(svgEl('line', { x1: x(t), x2: x(t), y1: haut, y2: H - 20, class: 'axe' }));
    const lbl = svgEl('text', { x: x(t), y: H - 4, 'text-anchor': 'middle' });
    lbl.textContent = formatNombre(t / 1000) + ' k€';
    svg.append(lbl);
  }
  series.forEach((s, i) => {
    const y = haut + i * (hBarre + ecart) + ecart / 2;
    const nom = svgEl('text', { x: 0, y: y + hBarre / 2 + 4 });
    nom.textContent = 'Scénario ' + s.k;
    svg.append(nom);
    let posCumul = 0;
    let negCumul = 0;
    for (const p of POSTES) {
      const val = s.totaux[p];
      if (Math.abs(val) < 0.5) continue;
      const debut = val > 0 ? posCumul : negCumul + val;
      if (val > 0) posCumul += val; else negCumul += val;
      const rect = svgEl('rect', { x: x(debut), y, width: Math.max(x(debut + Math.abs(val)) - x(debut), 1), height: hBarre, rx: 3, class: 'segment', fill: `var(--poste-${p})`, tabindex: 0 });
      const texte = `Scénario ${s.k} · ${POSTES_LIBELLES[p]} : ${formatEuro(val)}`;
      rect.setAttribute('aria-label', texte);
      rect.addEventListener('pointerenter', (ev) => montrerInfobulle(texte, ev));
      rect.addEventListener('pointermove', (ev) => montrerInfobulle(texte, ev));
      rect.addEventListener('pointerleave', cacherInfobulle);
      rect.addEventListener('focus', () => { const r = rect.getBoundingClientRect(); montrerInfobulle(texte, { clientX: r.left + r.width / 2, clientY: r.top }); });
      rect.addEventListener('blur', cacherInfobulle);
      svg.append(rect);
    }
    const net = posCumul + negCumul;
    svg.append(svgEl('line', { x1: x(net), x2: x(net), y1: y - 6, y2: y + hBarre + 6, stroke: 'var(--color-navy)', 'stroke-width': 3 }));
    const lblNet = svgEl('text', { x: Math.min(x(net) + 6, L - 4), y: y - 4, 'text-anchor': x(net) + 6 > L - 120 ? 'end' : 'start', 'font-weight': 700 });
    lblNet.textContent = 'Coût net ' + formatEuro(net);
    svg.append(lblNet);
  });
  svg.append(svgEl('line', { x1: x(0), x2: x(0), y1: haut, y2: H - 20, class: 'zero' }));
  $('graphique').replaceChildren(svg);
}

/** Largeur disponible pour un graphique, en pixels (le texte garde ainsi sa taille réelle). */
function largeurGraphique(/** @type {string} */ id) {
  return Math.max(Math.round($(id).clientWidth), 300);
}

/** Pas de graduation « rond » pour une étendue donnée. */
function graduation(/** @type {number} */ etendue) {
  const brut = etendue / 5;
  const p = Math.pow(10, Math.floor(Math.log10(brut)));
  return [1, 2, 5, 10].map((m) => m * p).find((v) => v >= brut) || p * 10;
}

/** @param {string} texte @param {{clientX: number, clientY: number}} ev */
function montrerInfobulle(texte, ev) {
  const bulle = $('infobulle');
  bulle.textContent = texte;
  bulle.classList.remove('cache');
  bulle.style.left = Math.min(ev.clientX + 12, window.innerWidth - 270) + 'px';
  bulle.style.top = (ev.clientY - 40) + 'px';
}
function cacherInfobulle() { $('infobulle').classList.add('cache'); }

/* ---------- Sensibilité ---------- */

const sensKm = /** @type {HTMLInputElement} */ ($('sens-km'));
const sensPrix = /** @type {HTMLInputElement} */ ($('sens-prix'));

/** @param {boolean} forcer  repositionne les curseurs sur les valeurs saisies */
function initialiserSensibilite(forcer) {
  if (!entreesCourantes) return;
  const e = entreesCourantes;
  const maxKm = String(Math.max(e.kmTotal, 500));
  const minPrix = String(Math.round(e.prix * 0.5 / 500) * 500);
  const maxPrix = String(Math.round(e.prix * 1.5 / 500) * 500);
  const change = sensKm.max !== maxKm || sensPrix.min !== minPrix || sensPrix.max !== maxPrix;
  sensKm.max = maxKm;
  sensPrix.min = minPrix;
  sensPrix.max = maxPrix;
  if (forcer || change) {
    sensKm.value = String(e.kmPro);
    sensPrix.value = String(e.prix);
  }
  afficherSensibilite();
}

function afficherSensibilite() {
  if (!entreesCourantes) return;
  const e = entreesCourantes;
  const vue = vueCourante();
  const km = Number(sensKm.value);
  const prix = Number(sensPrix.value);
  $('sens-km-val').textContent = formatNombre(km) + ' km';
  $('sens-prix-val').textContent = formatEuro(prix);
  const ecartPour = (/** @type {number} */ k) => synthese(simulate({ ...e, kmPro: k, prix }, P), vue).ecart;
  const sCourant = synthese(simulate({ ...e, kmPro: km, prix }, P), vue);
  const ecart = sCourant.ecart;
  $('sens-ecart').textContent = Math.abs(ecart) < 0.5
    ? 'Écart A − B : nul'
    : `Écart A − B : ${formatEuro(ecart)}${sCourant.ecartPct === null ? '' : ` (${texteEcartPct(sCourant)})`} — ${ecart > 0 ? 'l’achat par la société' : 'l’achat personnel'} est moins coûteux selon ces hypothèses.`;
  // Courbe de l'écart selon les km professionnels, au prix choisi
  const n = 24;
  const points = Array.from({ length: n + 1 }, (_, i) => {
    const k = e.kmTotal * i / n;
    return { k, ecart: ecartPour(k) };
  });
  const L = largeurGraphique('graphique-sensibilite'), H = 170, g = 70, d = 12, h = 12, b = 28;
  const ys = points.map((p) => p.ecart).concat([0]);
  const ymin = Math.min(...ys), ymax = Math.max(...ys), et = (ymax - ymin) || 1;
  const X = (/** @type {number} */ k) => g + (e.kmTotal ? k / e.kmTotal : 0) * (L - g - d);
  const Y = (/** @type {number} */ v) => h + (ymax - v) / et * (H - h - b);
  const svg = svgEl('svg', { viewBox: `0 0 ${L} ${H}`, role: 'img', 'aria-label': `Écart A − B selon les kilomètres professionnels, au prix de ${formatEuro(prix)}. Au-dessus de zéro, l’achat par la société est moins coûteux.` });
  svg.append(svgEl('line', { x1: g, x2: L - d, y1: Y(0), y2: Y(0), class: 'zero' }));
  for (const [v, txt] of [[ymax, formatEuro(ymax)], [ymin, formatEuro(ymin)]]) {
    const t = svgEl('text', { x: g - 6, y: Y(Number(v)) + 4, 'text-anchor': 'end' });
    t.textContent = String(txt);
    svg.append(t);
  }
  for (const k of [0, e.kmTotal]) {
    const t = svgEl('text', { x: X(k), y: H - 6, 'text-anchor': k ? 'end' : 'start' });
    t.textContent = formatNombre(k) + ' km pro';
    svg.append(t);
  }
  svg.append(svgEl('polyline', { points: points.map((p) => `${X(p.k)},${Y(p.ecart)}`).join(' '), fill: 'none', stroke: 'var(--poste-achat)', 'stroke-width': 2 }));
  svg.append(svgEl('circle', { cx: X(km), cy: Y(ecart), r: 5, fill: 'var(--color-navy)', stroke: 'var(--color-white)', 'stroke-width': 2 }));
  $('graphique-sensibilite').replaceChildren(svg);
}

/* ---------- Tableaux détaillés ---------- */

/**
 * @param {'A'|'B'} k
 * @param {Record<string, import('./libelles.js').DescriptionLigne>} descriptions
 */
function tableauScenario(k, descriptions) {
  if (!resultat) return '';
  const r = resultat;
  const s = r[k];
  const N = r.entrees.duree;
  const annees = Array.from({ length: N }, (_, i) => r.entrees.anneeDebut + i);
  const vue = vueCourante();
  const w = poidsVue(vue, r.pfu);
  /** @type {Map<string, {cle: string, payeur: 'personne'|'societe', valeurs: number[]}>} */
  const groupes = new Map();
  for (const l of s.lignes) {
    const id = l.cle + '|' + l.payeur;
    if (!groupes.has(id)) groupes.set(id, { cle: l.cle, payeur: l.payeur, valeurs: Array(N + 1).fill(0) });
    groupes.get(id).valeurs[l.n] += l.montantActualise ?? l.montant;
  }
  const config = fichierPourAnnee(P, r.entrees.anneeDebut).parametres;
  let html = `<table class="tableau"><caption>Scénario ${k} — ${SCENARIOS[k]}</caption><thead><tr><th scope="col">Poste</th><th scope="col">Payé par</th><th scope="col">Achat</th>`;
  html += annees.map((a) => `<th scope="col">${a}</th>`).join('') + `<th scope="col">Total</th></tr></thead><tbody>`;
  let i = 0;
  for (const g of groupes.values()) {
    const d = descriptions[g.cle];
    const idBulle = `bulle-${k}-${i++}`;
    const sources = (d.params || []).map((cle) => config[cle]).filter(Boolean)
      .map((p) => `<br><a href="${echapper(p.source)}" target="_blank" rel="noopener">${echapper(p.libelle)}</a> (vérifié le ${formatDate(p.verifieLe)})`).join('');
    const bulle = `<span class="aide-ligne"><button type="button" aria-describedby="${idBulle}" aria-label="Formule : ${echapper(d.libelle)}">?</button><span role="tooltip" id="${idBulle}">${echapper(d.formule)}${d.reference ? `<br><em>${echapper(d.reference)}</em>` : ''}${sources}</span></span>`;
    const total = g.valeurs.reduce((a, b) => a + b, 0);
    html += `<tr><th scope="row">${echapper(d.libelle)}${bulle}</th><td>${PAYEURS[g.payeur]}</td>`;
    html += g.valeurs.map((v) => `<td>${Math.abs(v) < 0.005 ? '' : formatEuro(v)}</td>`).join('');
    html += `<td>${formatEuro(total)}</td></tr>`;
  }
  // Lignes d'information
  if (k === 'A') {
    html += ligneInfo('Part des indemnités estimée non déductible', s.annees.map((a) => a.partNonDeductible));
  } else if (!r.entrees.compat) {
    html += ligneInfo('Avantage en nature retenu', s.annees.map((a) => a.aen.aen), s.annees.map((a) => a.aen.methode === 'forfait' ? 'forfait' : 'réel'));
    html += ligneInfo('Amortissement comptable', s.annees.map((a) => a.dotationComptable));
    html += ligneInfo('dont déductible', s.annees.map((a) => a.dotationDeductible));
  }
  const totalVue = s.lignes.reduce((t, l) => t + (l.montantActualise ?? l.montant) * w[l.payeur], 0);
  html += `</tbody><tfoot><tr><th scope="row" colspan="${N + 3}">${VUES[vue]}</th><td>${formatEuro(totalVue)}</td></tr></tfoot></table>`;
  return html;
}

/**
 * @param {string} libelle
 * @param {number[]} valeurs  une valeur par année
 * @param {string[]} [notes]
 */
function ligneInfo(libelle, valeurs, notes) {
  return `<tr class="info"><th scope="row">${echapper(libelle)}</th><td>—</td><td></td>${valeurs.map((v, i) => `<td>${formatEuro(v)}${notes ? ` (${notes[i]})` : ''}</td>`).join('')}<td></td></tr>`;
}

function afficherTableaux() {
  $('tableau-A').innerHTML = tableauScenario('A', LIGNES_A);
  $('tableau-B').innerHTML = tableauScenario('B', LIGNES_B);
}

function afficherMultiStatuts() {
  if (!entreesCourantes) return;
  const vue = vueCourante();
  let html = `<table class="tableau"><caption>${VUES[vue]}, même dossier pour chaque statut</caption><thead><tr><th scope="col">Statut</th><th scope="col">Scénario A</th><th scope="col">Scénario B</th><th scope="col">Écart A − B</th><th scope="col">Écart en %</th><th scope="col">Moins coûteux selon vos hypothèses</th></tr></thead><tbody>`;
  for (const [statut, libelle] of Object.entries(STATUTS)) {
    const s = synthese(simulate({ ...entreesCourantes, statut: /** @type {any} */ (statut) }, P), vue);
    const choix = s.moinsCouteux === 'egalite' ? 'Égalité' : 'Scénario ' + s.moinsCouteux;
    html += `<tr><th scope="row">${libelle}</th><td>${formatEuro(s.coutA)}</td><td>${formatEuro(s.coutB)}</td><td>${formatEuro(s.ecart)}</td><td>${texteEcartPct(s)}</td><td>${choix}</td></tr>`;
  }
  $('tableau-statuts').innerHTML = html + '</tbody></table>';
}

/* ---------- Dossier PDF ---------- */

/** Texte d'un libellé, sans les éléments d'interface qu'il contient. */
function texteLibelle(/** @type {Element | null | undefined} */ el) {
  if (!el) return '';
  const copie = /** @type {Element} */ (el.cloneNode(true));
  for (const x of copie.querySelectorAll('.a-ajuster, input')) x.remove();
  return (copie.textContent || '').replace(/\s+/g, ' ').trim();
}

/** Données saisies, bloc par bloc, telles qu'elles apparaissent dans le formulaire. */
function donneesSaisies() {
  return Array.from(form.querySelectorAll('details')).map((details) => {
    /** @type {[string, string][]} */
    const lignes = [];
    const radiosVus = new Set();
    for (const el of /** @type {NodeListOf<HTMLInputElement|HTMLSelectElement>} */ (details.querySelectorAll('input[name], select[name]'))) {
      if (el.closest('.cache') || el.closest('details') !== details) continue;
      if (el instanceof HTMLInputElement && el.type === 'radio') {
        if (radiosVus.has(el.name)) continue;
        radiosVus.add(el.name);
        const coche = details.querySelector(`input[name="${el.name}"]:checked`);
        lignes.push([texteLibelle(el.closest('fieldset')?.querySelector('legend')), texteLibelle(coche?.closest('label'))]);
      } else if (el instanceof HTMLInputElement && el.type === 'checkbox') {
        lignes.push([texteLibelle(el.closest('label')), el.checked ? 'Oui' : 'Non']);
      } else if (el instanceof HTMLSelectElement) {
        const texte = el.selectedOptions[0]?.textContent || '';
        lignes.push([texteLibelle(form.querySelector(`label[for="${el.id}"]`)), el.id === 'partPro' && entreesCourantes ? `${texte} (${formatNombre(entreesCourantes.kmPro)} km par an)` : texte]);
      } else {
        const n = parseFloat(el.value.replace(',', '.'));
        lignes.push([texteLibelle(form.querySelector(`label[for="${el.id}"]`)), Number.isNaN(n) ? el.value : n.toLocaleString('fr-FR', { useGrouping: !('sansSeparateur' in el.dataset) })]);
      }
    }
    return { titre: texteLibelle(details.querySelector('summary')), lignes };
  });
}

/** Remplit la partie du dossier réservée à l'impression : données saisies et coût pour la personne, la société et l’associé. */
function preparerDossier() {
  $('dossier-date').textContent = formatDate(aujourdhuiISO());
  $('dossier-verif').textContent = $('date-verification').textContent || '';
  if (!resultat) return;
  const r = resultat;
  $('dossier-donnees').innerHTML = donneesSaisies().map((b) =>
    `<table class="tableau tableau--dossier"><caption>${echapper(b.titre)}</caption><tbody>${b.lignes.map(([l, v]) => `<tr><th scope="row">${echapper(l)}</th><td>${echapper(v)}</td></tr>`).join('')}</tbody></table>`).join('');
  const vues = /** @type {import('./engine/simulate.js').Vue[]} */ (Object.keys(VUES)).filter((v) => v !== 'associe' || r.entrees.associe);
  let html = `<table class="tableau"><caption>Coût sur ${r.entrees.duree} ans</caption><thead><tr><th scope="col">Le coût pour</th><th scope="col">Scénario A</th><th scope="col">Scénario B</th><th scope="col">Écart A − B</th><th scope="col">Écart en %</th><th scope="col">Moins coûteux selon vos hypothèses</th></tr></thead><tbody>`;
  for (const vue of vues) {
    const s = synthese(r, vue);
    const pour = VUES_POUR[vue];
    html += `<tr><th scope="row">${pour.charAt(0).toUpperCase() + pour.slice(1)}</th><td>${formatEuro(s.coutA)}</td><td>${formatEuro(s.coutB)}</td><td>${formatEuro(s.ecart)}</td><td>${texteEcartPct(s)}</td><td>${s.moinsCouteux === 'egalite' ? 'Égalité' : 'Scénario ' + s.moinsCouteux}</td></tr>`;
  }
  $('dossier-synthese').innerHTML = html + `</tbody></table><p class="aide">Scénario A : ${SCENARIOS.A.toLowerCase()}. Scénario B : ${SCENARIOS.B.toLowerCase()}. L’écart en % est rapporté au coût du scénario le plus cher. Le graphique et le détail par année qui suivent sont présentés en coût total (personne + société).</p>`;
}

/* ---------- Utilitaires ---------- */

function echapper(/** @type {string} */ s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);
}

/* ---------- Démarrage ---------- */

async function demarrer() {
  try {
    const rep = await fetch(CONFIG + 'annees.json');
    const annees = rep.ok ? await rep.json() : [DEFAUTS.anneeDebut];
    P = await chargerParametres(CONFIG, annees);
  } catch {
    afficherAlertes([{ classe: 'alerte--erreur', html: 'Les paramètres fiscaux n’ont pas pu être chargés. Rechargez la page.' }]);
    return;
  }
  $('date-verification').textContent = formatDate(derniereVerification(fichierPourAnnee(P, DEFAUTS.anneeDebut)));
  const prixBorne = fichierPourAnnee(P, DEFAUTS.anneeDebut).parametres['energie.prixKwhBornePublique'];
  ecrireEntrees({ ...DEFAUTS, prixKwh: prixBorne.valeur });
  $('aide-prixKwh').innerHTML = `Proposé : prix moyen observé sur les bornes publiques, ${formatEuroCentimes(prixBorne.valeur)} le kWh (<a href="${echapper(prixBorne.source)}" target="_blank" rel="noopener">source</a>, vérifié le ${formatDate(prixBorne.verifieLe)}). Modifiez-le si vous rechargez surtout à domicile ou connaissez votre tarif.`;
  afficherLegende();
  form.addEventListener('input', recalculer);
  form.addEventListener('change', recalculer);
  form.addEventListener('submit', (ev) => ev.preventDefault());
  $('vues').addEventListener('change', () => { afficherSynthese(); afficherGraphique(); afficherSensibilite(); afficherTableaux(); if (/** @type {HTMLDetailsElement} */ ($('multi')).open) afficherMultiStatuts(); });
  sensKm.addEventListener('input', afficherSensibilite);
  sensPrix.addEventListener('input', afficherSensibilite);
  let largeur = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === largeur) return;
    largeur = window.innerWidth;
    afficherGraphique();
    afficherSensibilite();
  });
  $('sens-reset').addEventListener('click', () => initialiserSensibilite(true));
  $('multi').addEventListener('toggle', () => { if (/** @type {HTMLDetailsElement} */ ($('multi')).open) afficherMultiStatuts(); });
  $('imprimer').addEventListener('click', () => { avantImpression(); window.print(); });
  // Le dossier PDF a un format fixe : vue « personne + société », tous les détails ouverts.
  /** @type {HTMLDetailsElement[]} */
  let fermes = [];
  /** @type {HTMLInputElement | null} */
  let vueAvant = null;
  let enImpression = false;
  const avantImpression = () => {
    if (enImpression) return;
    enImpression = true;
    vueAvant = document.querySelector('input[name="vue"]:checked');
    /** @type {HTMLInputElement} */ (document.querySelector('input[name="vue"][value="consolide"]')).checked = true;
    fermes = /** @type {HTMLDetailsElement[]} */ (Array.from(document.querySelectorAll('.outil-resultats details:not([open])')));
    for (const d of fermes) d.open = true;
    preparerDossier();
    afficherGraphique();
    afficherTableaux();
    afficherMultiStatuts();
  };
  window.addEventListener('beforeprint', avantImpression);
  window.addEventListener('afterprint', () => {
    if (!enImpression) return;
    enImpression = false;
    for (const d of fermes) d.open = false;
    if (vueAvant) vueAvant.checked = true;
    afficherSynthese();
    afficherGraphique();
    afficherTableaux();
  });
  recalculer();
  initialiserSensibilite(true);
}

demarrer();
