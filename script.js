// ---- Attribution: keep ?ref= and campaign params through to dash.terasetia.com ----
const ATTRIBUTION_KEYS = ['ref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
const SESSION_KEY = 'terasetia-attribution';
const REF_KEY = 'terasetia-ref';
const REF_TTL_MS = 60 * 24 * 60 * 60 * 1000; // same 60 days the app remembers a referral code
const cleanParam = (value) => String(value).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 120);
const readStore = (storage, key) => { try { return JSON.parse(storage.getItem(key) || 'null'); } catch (_) { return null; } };
const writeStore = (storage, key, value) => { try { storage.setItem(key, JSON.stringify(value)); } catch (_) {} };

const attribution = (() => {
  const query = new URLSearchParams(window.location.search);
  const stored = readStore(sessionStorage, SESSION_KEY) || {};
  const fresh = {};
  ATTRIBUTION_KEYS.forEach((key) => {
    const value = cleanParam(query.get(key) || '');
    if (value) fresh[key] = value;
  });
  const merged = { ...stored, ...fresh };
  if (!merged.ref) {
    const savedRef = readStore(localStorage, REF_KEY);
    if (savedRef && savedRef.value && savedRef.expires > Date.now()) merged.ref = savedRef.value;
  }
  if (Object.keys(fresh).length) writeStore(sessionStorage, SESSION_KEY, merged);
  if (fresh.ref) writeStore(localStorage, REF_KEY, { value: fresh.ref, expires: Date.now() + REF_TTL_MS });
  return merged;
})();

document.querySelectorAll('a[href^="https://dash.terasetia.com/"]').forEach((link) => {
  const url = new URL(link.href);
  if (url.pathname !== '/register' && url.pathname !== '/login') return;
  Object.entries(attribution).forEach(([key, value]) => {
    if (!url.searchParams.has(key)) url.searchParams.set(key, value);
  });
  link.href = url.toString();
});

// ---- Language-aware labels ----
let currentLang = 'ms';
const menuLabels = { ms: { open: 'Buka menu', close: 'Tutup menu' }, en: { open: 'Open menu', close: 'Close menu' } };
const whatsappText = {
  ms: { default: 'Hai Terasetia, saya nak tahu lebih lanjut.', pricing: 'Hai Terasetia, saya nak tanya tentang pelan Pro RM199.', faq: 'Hai Terasetia, saya ada soalan sebelum sambung nombor WhatsApp.' },
  en: { default: 'Hi Terasetia, I would like to know more.', pricing: 'Hi Terasetia, I have a question about the RM199 Pro plan.', faq: 'Hi Terasetia, I have a question before connecting my WhatsApp number.' }
};

const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('.main-nav');
const mobileCta = document.querySelector('.mobile-cta');
const progress = document.querySelector('.scroll-progress');
const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const quietZones = new Set();
const navLinks = [...document.querySelectorAll('.main-nav a[href^="#"]')];

const updateMobileCta = () => mobileCta?.classList.toggle('visible', window.scrollY > 520 && quietZones.size === 0);

let ticking = false;
const onScroll = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const y = window.scrollY;
    const max = root.scrollHeight - window.innerHeight;
    header?.classList.toggle('scrolled', y > 24);
    progress?.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : '0');
    if (y < 300) navLinks.forEach((link) => link.removeAttribute('aria-current'));
    updateMobileCta();
    ticking = false;
  });
};
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

document.querySelectorAll('[data-stagger]').forEach((group) => {
  [...group.children].filter((el) => el.classList.contains('reveal')).forEach((el, i) => {
    el.style.setProperty('--d', `${(i % 4) * 90}ms`);
  });
});

if ('IntersectionObserver' in window) {
  const zoneObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) quietZones.add(entry.target);
      else quietZones.delete(entry.target);
    });
    updateMobileCta();
  }, { threshold: 0.12 });
  document.querySelectorAll('[data-hide-cta]').forEach((zone) => zoneObserver.observe(zone));

  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting || window.scrollY < 300) return;
      navLinks.forEach((link) => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-30% 0px -60% 0px' });
  navLinks.forEach((link) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) spy.observe(target);
  });

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });

  root.classList.add('reveal-ready');
  const pending = new Set();
  document.querySelectorAll('.reveal').forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('visible');
    else { pending.add(el); revealObserver.observe(el); }
  });
  let settle;
  window.addEventListener('scroll', () => {
    clearTimeout(settle);
    settle = setTimeout(() => pending.forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) { el.classList.add('visible'); revealObserver.unobserve(el); pending.delete(el); }
    }), 140);
  }, { passive: true });
}

const tilt = document.querySelector('.tilt');
if (tilt && !reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const stage = tilt.parentElement;
  stage.addEventListener('pointermove', (event) => {
    const box = stage.getBoundingClientRect();
    tilt.style.setProperty('--ry', `${(((event.clientX - box.left) / box.width) - 0.5) * 5}deg`);
    tilt.style.setProperty('--rx', `${-(((event.clientY - box.top) / box.height) - 0.5) * 4}deg`);
  });
  stage.addEventListener('pointerleave', () => {
    tilt.style.setProperty('--rx', '0deg');
    tilt.style.setProperty('--ry', '0deg');
  });
}

const setMenuLabel = () => {
  menuButton?.setAttribute('aria-label', menuLabels[currentLang][nav?.classList.contains('open') ? 'close' : 'open']);
};

const setMenu = (open) => {
  if (!nav) return;
  nav.classList.toggle('open', open);
  root.classList.toggle('menu-open', open);
  menuButton?.setAttribute('aria-expanded', String(open));
  document.querySelectorAll('main, .site-footer, .announcement, .mobile-cta').forEach((el) => { el.inert = open; });
  setMenuLabel();
  if (open) nav.querySelector('a')?.focus();
};
const closeMenu = () => setMenu(false);

menuButton?.addEventListener('click', () => setMenu(!nav?.classList.contains('open')));
nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav?.classList.contains('open')) {
    closeMenu();
    menuButton?.focus();
  }
});
window.matchMedia('(min-width: 1000px)').addEventListener('change', (event) => { if (event.matches) closeMenu(); });

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

document.querySelectorAll('[data-cta]').forEach((cta) => {
  cta.addEventListener('click', () => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'cta_click', cta_location: cta.dataset.cta });
    if (typeof window.plausible === 'function') window.plausible('cta_click', { props: { cta_location: cta.dataset.cta } });
    if (window.umami && typeof window.umami.track === 'function') window.umami.track('cta_click', { cta_location: cta.dataset.cta });
  });
});

// Mobile: show first 4 feature cards, reveal the rest on demand (or when an anchor targets a hidden one).
const bento = document.querySelector('.bento');
const bentoMore = document.querySelector('.bento-more');
const openBento = () => {
  if (!bento || bento.classList.contains('open')) return;
  bento.classList.add('open');
  if (bentoMore) {
    bentoMore.setAttribute('aria-expanded', 'true');
    const next = bento.children[4]?.querySelector('h3');
    if (next) { next.tabIndex = -1; next.focus({ preventScroll: true }); }
    bentoMore.parentElement.hidden = true;
  }
};
if (bento && bentoMore) {
  bentoMore.addEventListener('click', openBento);
  const openForHash = () => { const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (t && bento.contains(t)) { openBento(); t.scrollIntoView(); } };
  window.addEventListener('hashchange', openForHash);
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { const t = document.getElementById(a.getAttribute('href').slice(1)); if (t && bento.contains(t)) openBento(); } });
  openForHash();
}

let en = null; // English dictionary lives in lang-en.js and is fetched only when English is requested
let enPromise = null;
let wantLang = 'ms';
const loadEnglish = () => enPromise ||= new Promise((resolve) => {
  const el = document.createElement('script');
  el.src = 'lang-en.js?v=2ae503a7';
  el.onload = () => { en = window.TERA_EN; warnMissingEnglish(); resolve(en); };
  el.onerror = () => { enPromise = null; el.remove(); resolve(null); };
  document.head.appendChild(el);
});

const pageCopy = {
  ms: {
    title: 'Terasetia — Sistem Sales WhatsApp Untuk Bisnes Malaysia',
    description: 'Terasetia mengautomasi pertanyaan, lead, booking, follow-up, pembayaran dan order melalui WhatsApp rasmi untuk pelbagai jenis bisnes Malaysia.'
  },
  en: {
    title: 'Terasetia — WhatsApp Sales System for Malaysian Businesses',
    description: 'Terasetia automates enquiries, leads, bookings, follow-ups, payments and orders through official WhatsApp for Malaysian businesses.'
  }
};

const textTargets = [];
const textWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
  acceptNode(node) {
    if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
    if (node.parentElement?.closest('script, style')) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }
});

while (textWalker.nextNode()) {
  const node = textWalker.currentNode;
  const key = node.nodeValue.trim();
  textTargets.push({ node, original: node.nodeValue, key });
}

const warnMissingEnglish = () => {
  if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) return;
  textTargets.forEach(({ key }) => {
    if (!(key in en.text) && !en.same.has(key) && /[a-z]{3}/i.test(key)) console.warn(`[i18n] No English text for: "${key}"`);
  });
};

const attributeTargets = [];
document.querySelectorAll('[alt], [aria-label], [title]').forEach((element) => {
  ['alt', 'aria-label', 'title'].forEach((attribute) => {
    if (element !== menuButton && element.hasAttribute(attribute)) {
      attributeTargets.push({ element, attribute, original: element.getAttribute(attribute) });
    }
  });
});

const languageButtons = document.querySelectorAll('[data-language]');

const applyLanguage = (language, updateUrl = true) => {
  const lang = language === 'en' ? 'en' : 'ms';
  wantLang = lang;
  if (lang === 'en' && !en) { loadEnglish().then((d) => { if (d && wantLang === 'en') applyLanguage('en', updateUrl); }); return; }
  currentLang = lang;
  document.documentElement.lang = lang;
  document.title = pageCopy[lang].title;
  const setMeta = (selector, value) => document.querySelector(selector)?.setAttribute('content', value);
  setMeta('meta[name="description"]', pageCopy[lang].description);
  setMeta('meta[property="og:title"]', pageCopy[lang].title);
  setMeta('meta[property="og:description"]', pageCopy[lang].description);
  setMeta('meta[name="twitter:title"]', pageCopy[lang].title);
  setMeta('meta[name="twitter:description"]', pageCopy[lang].description);
  setMeta('meta[property="og:locale"]', lang === 'en' ? 'en_US' : 'ms_MY');
  setMenuLabel();
  document.querySelectorAll('[data-wa]').forEach((link) => {
    link.href = `${link.href.split('?')[0]}?text=${encodeURIComponent(whatsappText[lang][link.dataset.wa] || whatsappText[lang].default)}`;
  });

  textTargets.forEach(({ node, original, key }) => {
    const leading = original.match(/^\s*/)?.[0] || '';
    const trailing = original.match(/\s*$/)?.[0] || '';
    node.nodeValue = `${leading}${lang === 'en' ? (en.text[key] || key) : key}${trailing}`;
  });

  attributeTargets.forEach(({ element, attribute, original }) => {
    element.setAttribute(attribute, lang === 'en' ? (en.attrs[original] || original) : original);
  });

  languageButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.language === lang));
  });

  try { localStorage.setItem('terasetia-language', lang); } catch (_) {}
  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('lang', lang);
    history.replaceState({}, '', url);
  }
};

languageButtons.forEach((button) => {
  button.addEventListener('click', () => applyLanguage(button.dataset.language));
});

const urlLanguage = new URLSearchParams(window.location.search).get('lang');
let savedLanguage = 'ms';
try { savedLanguage = localStorage.getItem('terasetia-language') || 'ms'; } catch (_) {}
applyLanguage(urlLanguage || savedLanguage, Boolean(urlLanguage));
