/* =========================================================
   ARANED — animations (vanilla JS, sans dépendance)
   ========================================================= */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Utilitaires ---------- */
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ---------- Découpage en mots ---------- */
  function wrapWords(el, wrapFn) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    var index = 0;
    nodes.forEach(function (node) {
      var parts = node.textContent.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      parts.forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        frag.appendChild(wrapFn(part, index++));
      });
      node.parentNode.replaceChild(frag, node);
    });
    return index;
  }

  function splitHeadline(el) {
    el.classList.add('split');
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    wrapWords(el, function (word, i) {
      var w = document.createElement('span');
      w.className = 'w';
      w.setAttribute('aria-hidden', 'true');
      var inner = document.createElement('span');
      inner.className = 'w__i';
      inner.style.setProperty('--wi', i);
      inner.textContent = word;
      w.appendChild(inner);
      return w;
    });
  }

  /* ---------- Chargement / rideau ---------- */
  function onReady() {
    $all('[data-split]').forEach(function (el) {
      if (!reduced) splitHeadline(el);
      if (el.dataset.split) el.style.setProperty('--base', el.dataset.split);
    });

    var start = performance.now();
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    fontsReady.then(function () {
      var wait = Math.max(0, 350 - (performance.now() - start));
      setTimeout(function () {
        doc.classList.add('is-loaded');
        $all('.hero [data-split], .page-hero [data-split]').forEach(function (el) { el.classList.add('is-in'); });
        $all('.hero [data-reveal], .page-hero [data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
      }, reduced ? 0 : wait);
    });

    initReveal();
    initScroll();
    initPointer();
    initMenu();
    initTransitions();
    initNetwork();
    initCopy();
  }

  /* ---------- Révélations au défilement ---------- */
  function initReveal() {
    $all('[data-stagger]').forEach(function (group) {
      $all('[data-reveal]', group).forEach(function (el, i) { el.style.setProperty('--d', i); });
    });

    var targets = $all('[data-reveal], [data-split], .banner, [data-count]').filter(function (el) {
      return !el.closest('.hero') && !el.closest('.page-hero') || el.hasAttribute('data-count');
    });

    if (!('IntersectionObserver' in window) || reduced) {
      targets.forEach(function (el) { el.classList.add('is-in'); if (el.hasAttribute('data-count')) setCount(el, 1); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-in');
        if (el.hasAttribute('data-count')) countUp(el);
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });

    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Compteurs ---------- */
  function setCount(el, t) {
    var to = parseFloat(el.dataset.count);
    el.firstChild.nodeValue = Math.round(to * t);
  }
  function countUp(el) {
    var dur = parseInt(el.dataset.duration || '1800', 10);
    var delay = parseInt(el.dataset.delay || '200', 10);
    setCount(el, 0);
    setTimeout(function () {
      var t0 = performance.now();
      (function tick(now) {
        var t = clamp((now - t0) / dur, 0, 1);
        setCount(el, 1 - Math.pow(1 - t, 4));
        if (t < 1) requestAnimationFrame(tick);
      })(t0);
    }, delay);
  }

  /* ---------- Défilement : header, progression, texte, frises ---------- */
  function initScroll() {
    var header = document.querySelector('.site-header');
    var progress = document.querySelector('.scroll-progress');
    var lastY = window.scrollY;

    var scrubs = $all('[data-scrub]').map(function (el) {
      var words = [];
      wrapWords(el, function (word) {
        var s = document.createElement('span');
        s.className = 'sw';
        s.textContent = word;
        words.push(s);
        return s;
      });
      return { el: el, words: words };
    });

    var tracks = $all('[data-progress]').map(function (el) {
      return { el: el, items: $all('[data-step]', el.closest('[data-progress-scope]') || el) };
    });

    var ticking = false;
    function update() {
      ticking = false;
      var y = window.scrollY;
      var vh = window.innerHeight;
      var max = document.documentElement.scrollHeight - vh;

      if (progress) progress.style.setProperty('--progress', max > 0 ? (y / max).toFixed(4) : 0);

      if (header) {
        header.classList.toggle('is-scrolled', y > 24);
        var menuOpen = document.body.classList.contains('menu-open');
        if (!menuOpen) header.classList.toggle('is-hidden', y > lastY && y > 400);
      }
      lastY = y;

      scrubs.forEach(function (s) {
        var r = s.el.getBoundingClientRect();
        var p = reduced ? 1 : clamp((vh * 0.85 - r.top) / (vh * 0.5 + r.height * 0.4), 0, 1);
        var n = s.words.length;
        s.words.forEach(function (w, i) {
          var local = clamp(p * n - i, 0, 1);
          w.style.setProperty('--o', (0.14 + local * 0.86).toFixed(3));
        });
      });

      tracks.forEach(function (t) {
        var r = t.el.getBoundingClientRect();
        var p = reduced ? 1 : clamp((vh * 0.8 - r.top) / (vh * 0.45), 0, 1);
        t.el.style.setProperty('--p', p.toFixed(3));
        var n = t.items.length;
        t.items.forEach(function (item, i) {
          var threshold = n > 1 ? i / (n - 1) : 0;
          item.classList.toggle('is-lit', p >= threshold - 0.001 && p > 0);
        });
      });
    }

    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    var toTop = document.querySelector('.to-top');
    if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); });
  }

  /* ---------- Pointeur : spotlight, magnétisme, parallaxe ---------- */
  function initPointer() {
    if (!finePointer || reduced) return;

    $all('.card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    $all('[data-magnetic]').forEach(function (el) {
      var strength = 0.28;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * strength;
        var y = (e.clientY - (r.top + r.height / 2)) * strength;
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });

    var hero = document.querySelector('.hero, .page-hero');
    if (!hero) return;
    var glow = hero.querySelector('.hero__glow');
    var layers = $all('[data-depth]', hero);
    var raf = null, px = 0, py = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      px = e.clientX - r.left; py = e.clientY - r.top;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        if (glow) { glow.style.setProperty('--gx', px + 'px'); glow.style.setProperty('--gy', py + 'px'); }
        var nx = px / r.width - 0.5, ny = py / r.height - 0.5;
        layers.forEach(function (l) {
          var d = parseFloat(l.dataset.depth);
          l.style.transform = 'translate(' + (nx * d).toFixed(1) + 'px,' + (ny * d).toFixed(1) + 'px)';
        });
      });
    });
  }

  /* ---------- Menu mobile ---------- */
  function initMenu() {
    var toggle = document.getElementById('menu-toggle');
    var nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;
    function set(open) {
      nav.classList.toggle('is-open', open);
      document.body.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    }
    toggle.addEventListener('click', function () { set(!nav.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  }

  /* ---------- Transitions entre pages ---------- */
  function initTransitions() {
    if (reduced) return;
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (a.target && a.target !== '_self') return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|https?:)/.test(href) || a.hasAttribute('download')) return;
      var url = new URL(href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.hash) return;
      e.preventDefault();
      doc.classList.add('is-leaving');
      void doc.offsetWidth; // force le reflow avant la transition
      doc.classList.add('is-leaving-go');
      setTimeout(function () { location.href = url.href; }, 650);
    });
    // Retour arrière (bfcache) : on rouvre la page proprement
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) doc.classList.remove('is-leaving', 'is-leaving-go');
    });
  }

  /* ---------- Réseau (écosystème) ---------- */
  function initNetwork() {
    var net = document.querySelector('.network');
    if (!net) return;
    if (reduced || !('IntersectionObserver' in window)) { net.classList.add('is-in'); }
    else {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { net.classList.add('is-in'); io.disconnect(); }
      }, { threshold: 0.3 });
      io.observe(net);
    }
    $all('[data-key]').forEach(function (el) {
      var key = el.dataset.key;
      function hot(on) { $all('[data-key="' + key + '"]').forEach(function (x) { x.classList.toggle('is-hot', on); }); }
      el.addEventListener('pointerenter', function () { hot(true); });
      el.addEventListener('pointerleave', function () { hot(false); });
    });
  }

  /* ---------- Copier l'e-mail ---------- */
  function initCopy() {
    var btn = document.querySelector('[data-copy]');
    if (!btn) return;
    var fb = document.querySelector('.copy-feedback');
    btn.addEventListener('click', function () {
      var text = btn.dataset.copy;
      var done = function () { if (fb) { fb.textContent = 'Adresse copiée dans le presse-papiers.'; setTimeout(function () { fb.textContent = ''; }, 3000); } };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { if (fb) fb.textContent = text; });
      else if (fb) fb.textContent = text;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();
})();
