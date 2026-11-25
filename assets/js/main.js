/* João Vitor Constantino — portfolio interactions (vanilla JS, no dependencies). */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var STORAGE_KEY = 'jvc-lang';
  var LANGS = ['en', 'pt'];
  var PT = window.I18N_PT || {};
  var EN_EXTRA = window.I18N_EN_EXTRA || {};
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------- ticker */
  // Duplicate the ticker content once so the CSS loop is seamless.
  var ticker = doc.querySelector('[data-ticker]');
  if (ticker) {
    var items = Array.prototype.slice.call(ticker.children);
    items.forEach(function (node) { ticker.appendChild(node.cloneNode(true)); });
  }

  /* ------------------------------------------------------------------ i18n */
  var textNodes = Array.prototype.slice.call(doc.querySelectorAll('[data-i18n]'));
  var attrNodes = Array.prototype.slice.call(doc.querySelectorAll('[data-i18n-attr]'));
  var metaDesc = doc.querySelector('meta[name="description"]');
  var ogLocale = doc.querySelector('meta[property="og:locale"]');
  var ogLocaleAlt = doc.querySelector('meta[property="og:locale:alternate"]');

  // English is the source of truth in the HTML: remember it before translating.
  var EN = Object.assign({}, EN_EXTRA);
  EN['meta.title'] = doc.title;
  if (metaDesc) EN['meta.description'] = metaDesc.getAttribute('content');
  textNodes.forEach(function (node) {
    var key = node.getAttribute('data-i18n');
    if (!(key in EN)) EN[key] = node.textContent;
  });
  function parseAttrSpec(node) {
    return node.getAttribute('data-i18n-attr').split(';').map(function (pair) {
      var parts = pair.split(':');
      return { attr: parts[0].trim(), key: parts[1].trim() };
    });
  }
  attrNodes.forEach(function (node) {
    parseAttrSpec(node).forEach(function (spec) {
      if (!(spec.key in EN)) EN[spec.key] = node.getAttribute(spec.attr) || '';
    });
  });

  var currentLang = 'en';

  function t(key) {
    if (currentLang === 'pt') {
      if (key in PT) return PT[key];
      if (window.console) console.warn('[i18n] missing PT key:', key);
    }
    return EN[key] !== undefined ? EN[key] : key;
  }

  function readStoredLang() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }
  function storeLang(lang) {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage unavailable */ }
  }

  function setLang(lang, options) {
    if (LANGS.indexOf(lang) === -1) lang = 'en';
    currentLang = lang;

    textNodes.forEach(function (node) { node.textContent = t(node.getAttribute('data-i18n')); });
    // Nodes created after load (e.g. map labels) are picked up here too.
    Array.prototype.forEach.call(doc.querySelectorAll('svg [data-i18n]'), function (node) {
      node.textContent = t(node.getAttribute('data-i18n'));
    });
    attrNodes.forEach(function (node) {
      parseAttrSpec(node).forEach(function (spec) { node.setAttribute(spec.attr, t(spec.key)); });
    });

    doc.title = t('meta.title');
    if (metaDesc) metaDesc.setAttribute('content', t('meta.description'));
    root.setAttribute('lang', lang === 'pt' ? 'pt-BR' : 'en');
    if (ogLocale) ogLocale.setAttribute('content', lang === 'pt' ? 'pt_BR' : 'en_US');
    if (ogLocaleAlt) ogLocaleAlt.setAttribute('content', lang === 'pt' ? 'en_US' : 'pt_BR');

    Array.prototype.forEach.call(doc.querySelectorAll('[data-lang]'), function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-lang') === lang));
    });
    updateMenuLabel();

    if (!options || options.persist !== false) storeLang(lang);

    // Keep a shareable ?lang= in sync if the visitor arrived with one.
    if (window.history && window.history.replaceState && window.URL) {
      var url = new URL(window.location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', lang);
        window.history.replaceState(null, '', url.toString());
      }
    }
  }

  function initialLang() {
    var fromUrl = null;
    try { fromUrl = new URL(window.location.href).searchParams.get('lang'); } catch (e) { /* old browser */ }
    if (fromUrl && LANGS.indexOf(fromUrl) !== -1) return { lang: fromUrl, persist: true };
    var stored = readStoredLang();
    if (stored && LANGS.indexOf(stored) !== -1) return { lang: stored, persist: false };
    return { lang: 'en', persist: false };
  }

  Array.prototype.forEach.call(doc.querySelectorAll('[data-lang]'), function (btn) {
    btn.addEventListener('click', function () { setLang(btn.getAttribute('data-lang')); });
  });

  /* ------------------------------------------------------------ mobile menu */
  var header = doc.querySelector('.site-header');
  var menuBtn = doc.querySelector('.menu-toggle');
  var nav = doc.getElementById('site-nav');

  function isMenuOpen() { return menuBtn && menuBtn.getAttribute('aria-expanded') === 'true'; }
  function updateMenuLabel() {
    if (menuBtn) menuBtn.setAttribute('aria-label', t(isMenuOpen() ? 'menu.close' : 'menu.open'));
  }
  function setMenu(open) {
    if (!menuBtn) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    root.classList.toggle('menu-open', open);
    updateMenuLabel();
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!isMenuOpen()); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isMenuOpen()) { setMenu(false); menuBtn.focus(); }
    });
    if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960 && isMenuOpen()) setMenu(false); });
  }

  /* --------------------------------------------------------- header state */
  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 12); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------- active section in nav */
  var navLinks = {};
  Array.prototype.forEach.call(doc.querySelectorAll('[data-nav]'), function (a) { navLinks[a.getAttribute('data-nav')] = a; });

  function setActive(id) {
    Object.keys(navLinks).forEach(function (key) {
      var on = key === id;
      navLinks[key].classList.toggle('is-active', on);
      if (on) navLinks[key].setAttribute('aria-current', 'location');
      else navLinks[key].removeAttribute('aria-current');
    });
  }

  if ('IntersectionObserver' in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var target = entry.target;
        setActive(target.getAttribute('data-nav-parent') || target.id);
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    Array.prototype.forEach.call(doc.querySelectorAll('main > section[id]'), function (s) { sectionObserver.observe(s); });
  }

  /* ---------------------------------------------------------- reveal + draw */
  Array.prototype.forEach.call(doc.querySelectorAll('path.draw, .wm-route-lived'), function (p) {
    p.setAttribute('pathLength', '1');
  });

  var reveals = Array.prototype.slice.call(doc.querySelectorAll('.reveal'));
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (n) { n.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (n) { revealObserver.observe(n); });
  }

  /* ------------------------------------------------------------ copy email */
  var copyBtn = doc.querySelector('[data-copy]');
  var copyStatus = doc.querySelector('[data-copy-status]');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var value = copyBtn.getAttribute('data-copy');
      var done = function () {
        var labelEl = copyBtn.querySelector('[data-copy-label]');
        if (labelEl) labelEl.textContent = t('contact.copied');
        if (copyStatus) copyStatus.textContent = t('contact.copied');
        copyBtn.classList.add('is-done');
        setTimeout(function () {
          if (labelEl) labelEl.textContent = t('contact.copy');
          if (copyStatus) copyStatus.textContent = '';
          copyBtn.classList.remove('is-done');
        }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done, function () { window.location.href = 'mailto:' + value; });
      } else {
        window.location.href = 'mailto:' + value;
      }
    });
  }

  /* ------------------------------------------------------------------ init */
  var init = initialLang();
  if (init.lang !== 'en') setLang(init.lang, { persist: init.persist });
  else {
    if (init.persist) storeLang('en');
    updateMenuLabel();
  }
  root.classList.add('is-ready');
})();
