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

// ---- Shared helpers ----
const root = document.documentElement;
root.classList.add('js');
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
let currentLang = 'ms';

const menuLabels = { ms: { open: 'Buka menu', close: 'Tutup menu' }, en: { open: 'Open menu', close: 'Close menu' } };
const whatsappText = {
  ms: { default: 'Hai Terasetia, saya nak tahu lebih lanjut.', pricing: 'Hai Terasetia, saya nak tanya tentang pelan Pro RM199.', faq: 'Hai Terasetia, saya ada soalan sebelum sambung nombor WhatsApp.' },
  en: { default: 'Hi Terasetia, I would like to know more.', pricing: 'Hi Terasetia, I have a question about the RM199 Pro plan.', faq: 'Hi Terasetia, I have a question before connecting my WhatsApp number.' }
};
// The hero demo is generated here (not in the HTML) so the typed lines can be swapped when the language changes.
const demoText = {
  ms: { m0: 'Hai, ada baju kurung size M?', m1: 'Ada! Baju Kurung Sutera size M, RM129. Nak saya sediakan order sekarang?', m2: 'Boleh, COD ya.', title: 'Order #1042 disahkan', line: 'Baju Kurung M × 1 · RM129 · COD', name: 'Aisyah' },
  en: { m0: 'Hi, do you have the baju kurung in size M?', m1: 'Yes! Silk Baju Kurung size M, RM129. Shall I prepare your order now?', m2: 'Yes please, COD.', title: 'Order #1042 confirmed', line: 'Baju Kurung M × 1 · RM129 · COD', name: 'Aisyah' }
};

const header = $('.hdr');
const menuButton = $('.menu-btn');
const nav = $('.nav');
const mobileCta = $('.mobile-cta');
const bar = $('.bar');
const quietZones = new Set();
const navLinks = $$('.nav > a[href^="#"]');
const updateMobileCta = () => mobileCta?.classList.toggle('visible', window.scrollY > 520 && quietZones.size === 0);

// ---- Scroll-linked effects (one rAF-throttled handler) ----
const story = $('#story');
const storyPanels = $$('.panel', story || document);
const storySteps = $$('.step', story || document);
const storyDots = $$('.dots i', story || document);
const storyRail = $('.steps', story || document);
let storyIdx = -1;
const fills = $$('[data-fill]').map((el) => ({ el, node: el.firstChild, words: [], last: -1 }));
const parallax = reduceMotion ? [] : $$('.photo img, .tc-shot img').map((img) => ({ img, box: img.closest('.photo, .tc-shot') }));

const buildFill = () => {
  if (reduceMotion) return;
  fills.forEach((f) => {
    const text = f.node.nodeValue.trim();
    f.el.replaceChildren(...text.split(/\s+/).flatMap((w, i, all) => {
      const s = document.createElement('span');
      s.className = 'w'; s.textContent = w;
      return i < all.length - 1 ? [s, document.createTextNode(' ')] : [s];
    }));
    f.words = $$('.w', f.el); f.last = -1;
  });
  updateFill();
};
function updateFill() {
  const vh = window.innerHeight;
  fills.forEach((f) => {
    if (!f.words.length) return;
    const r = f.el.getBoundingClientRect();
    // Words are dimmed only while the heading is on screen; off screen it stays at full contrast.
    const p = r.top < vh && r.bottom > 0 ? clamp((vh * 0.86 - r.top) / (vh * 0.45 + r.height * 0.7), 0, 1) : 1;
    if (Math.abs(p - f.last) < 0.003) return;
    f.last = p;
    const n = f.words.length;
    f.words.forEach((w, i) => { w.style.opacity = (0.16 + 0.84 * clamp(p * (n + 2) - i, 0, 1)).toFixed(2); });
  });
}
function updateStory() {
  if (!story) return;
  const r = story.getBoundingClientRect();
  const vh = window.innerHeight;
  if (r.bottom < -100 || r.top > vh + 100) return;
  const p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
  const idx = Math.min(storySteps.length - 1, Math.floor(p * storySteps.length));
  storyRail?.style.setProperty('--sp', p.toFixed(3));
  if (idx === storyIdx) return;
  storyIdx = idx;
  storySteps.forEach((s, i) => s.classList.toggle('on', i === idx));
  storyPanels.forEach((s, i) => s.classList.toggle('on', i === idx));
  storyDots.forEach((s, i) => s.classList.toggle('on', i === idx));
}
function updateParallax() {
  const vh = window.innerHeight;
  parallax.forEach(({ img, box }) => {
    const r = box.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const off = (r.top + r.height / 2 - vh / 2) / vh;
    img.style.setProperty('--py', `${clamp(-off * 0.09 * r.height, -0.045 * r.height, 0.045 * r.height).toFixed(1)}px`);
  });
}

let ticking = false;
const onScroll = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    const y = window.scrollY;
    const max = root.scrollHeight - window.innerHeight;
    header?.classList.toggle('scrolled', y > 24);
    bar?.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : '0');
    if (y < 300) navLinks.forEach((link) => link.removeAttribute('aria-current'));
    updateMobileCta();
    updateStory();
    updateFill();
    updateParallax();
    ticking = false;
  });
};
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);

// ---- Reveal, section spy, quiet zones, marquee/timeline observers ----
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); } });
  }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach((el) => reveal.observe(el));

  const zones = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) quietZones.add(e.target); else quietZones.delete(e.target); });
    updateMobileCta();
  }, { threshold: 0.12 });
  $$('[data-hide-cta]').forEach((z) => zones.observe(z));

  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting || window.scrollY < 300) return;
      navLinks.forEach((l) => (l.getAttribute('href') === `#${e.target.id}` ? l.setAttribute('aria-current', 'location') : l.removeAttribute('aria-current')));
    });
  }, { rootMargin: '-30% 0px -60% 0px' });
  navLinks.forEach((l) => { const t = $(l.getAttribute('href')); if (t) spy.observe(t); });

  const pauser = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('paused', !e.isIntersecting));
  });
  $$('.marquee, .giant-row').forEach((m) => pauser.observe(m));

  const tl = $('#timeline');
  if (tl) new IntersectionObserver((entries, o) => { if (entries[0].isIntersecting) { tl.classList.add('in'); o.disconnect(); } }, { threshold: 0.35 }).observe(tl);

  // Animated number counters (final value stays in the markup for no-JS / reduced motion)
  const counters = $$('[data-count]');
  if (!reduceMotion) {
    counters.forEach((el) => { el.dataset.final = el.textContent; el.textContent = '0'; });
    const co = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        const el = e.target, end = Number(el.dataset.final), t0 = performance.now(), dur = 1500;
        const step = (now) => {
          const k = clamp((now - t0) / dur, 0, 1);
          el.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 4))));
          if (k < 1) requestAnimationFrame(step); else el.textContent = el.dataset.final;
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => co.observe(el));
  }
} else {
  $$('.reveal').forEach((el) => el.classList.add('in'));
}

// ---- Pointer micro-interactions: card tilt + spotlight, magnetic buttons ----
if (finePointer && !reduceMotion) {
  $$('.card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const b = card.getBoundingClientRect();
      const x = e.clientX - b.left, y = e.clientY - b.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
      card.style.setProperty('--rx', `${((0.5 - y / b.height) * 5).toFixed(2)}deg`); // only the screenshot tilts, so the copy stays crisp
      card.style.setProperty('--ry', `${((x / b.width - 0.5) * 6).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  });
  $$('.magnetic').forEach((btn) => {
    const zone = btn.parentElement;
    zone.addEventListener('pointermove', (e) => {
      const b = btn.getBoundingClientRect();
      const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      if (Math.hypot(dx, dy) > 140) return reset();
      btn.style.setProperty('--tx', `${clamp(dx * 0.18, -9, 9).toFixed(1)}px`);
      btn.style.setProperty('--ty', `${clamp(dy * 0.28, -7, 7).toFixed(1)}px`);
    });
    const reset = () => { btn.style.setProperty('--tx', '0px'); btn.style.setProperty('--ty', '0px'); };
    zone.addEventListener('pointerleave', reset);
  });
}

// ---- Mobile menu ----
const setMenuLabel = () => menuButton?.setAttribute('aria-label', menuLabels[currentLang][nav?.classList.contains('open') ? 'close' : 'open']);
const setMenu = (open) => {
  if (!nav) return;
  nav.classList.toggle('open', open);
  root.classList.toggle('menu-open', open);
  menuButton?.setAttribute('aria-expanded', String(open));
  $$('main, .site-footer, .mobile-cta').forEach((el) => { el.inert = open; });
  setMenuLabel();
  if (open) nav.querySelector('a')?.focus();
};
const closeMenu = () => setMenu(false);
menuButton?.addEventListener('click', () => setMenu(!nav?.classList.contains('open')));
nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav?.classList.contains('open')) { closeMenu(); menuButton?.focus(); }
});
window.matchMedia('(min-width: 1000px)').addEventListener('change', (event) => { if (event.matches) closeMenu(); });

const year = $('#year');
if (year) year.textContent = new Date().getFullYear();

$$('[data-cta]').forEach((cta) => {
  cta.addEventListener('click', () => {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'cta_click', cta_location: cta.dataset.cta });
    if (typeof window.plausible === 'function') window.plausible('cta_click', { props: { cta_location: cta.dataset.cta } });
    if (window.umami && typeof window.umami.track === 'function') window.umami.track('cta_click', { cta_location: cta.dataset.cta });
  });
});

// Product tour: tabs over the large real screenshots. Auto-advances while on screen until the visitor picks a tab.
const tour = $('#tour');
if (tour) {
  const tabs = $$('[role=tab]', tour);
  const panels = $$('.tour-panel', tour);
  const select = (i, focus) => {
    tabs.forEach((t, n) => { const on = n === i; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    panels.forEach((p, n) => p.classList.toggle('on', n === i));
    if (focus) tabs[i].focus();
  };
  const manual = () => tour.classList.remove('run');
  let auto = !reduceMotion;
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { auto = false; manual(); select(i); });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); auto = false; manual(); select((i + d + tabs.length) % tabs.length, true); }
    });
    t.addEventListener('animationend', (e) => { if (e.animationName === 'tfill' && auto) select((i + 1) % tabs.length); });
  });
  tour.addEventListener('pointerdown', () => { auto = false; manual(); });
  tour.addEventListener('pointerenter', () => { if (finePointer) manual(); });
  tour.addEventListener('pointerleave', () => { if (auto) tour.classList.add('run'); });
  if (auto && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => es.forEach((e) => tour.classList.toggle('run', auto && e.isIntersecting)), { threshold: 0.35 }).observe(tour);
  }
  // footer / nav links to #pipeline open that tab
  const forHash = (h) => { if (h === '#pipeline') { auto = false; manual(); select(3); } };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) forHash(a.getAttribute('href')); });
  forHash(location.hash);
  // on phones the screenshot pans sideways; make that region keyboard reachable
  $$('.tour-img', tour).forEach((b) => { if (matchMedia('(max-width:719px)').matches) b.tabIndex = 0; });
}

// Mobile: first 3 feature cards, rest on demand (or when an anchor targets a hidden one)
const bento = $('#bento');
const bentoMore = $('.bento-more');
const openBento = () => {
  if (!bento || bento.classList.contains('open')) return;
  bento.classList.add('open');
  if (bentoMore) {
    bentoMore.setAttribute('aria-expanded', 'true');
    const next = bento.children[3]?.querySelector('h3');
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

// ---- Hero demo: a looping, typed WhatsApp conversation → order → toast → pipeline card to Won ----
const demo = (() => {
  const el = $('#demo');
  if (!el) return null;
  const msgs = [0, 1, 2, 3].map((i) => $(`[data-m="${i}"]`, el));
  const typing = $$('[data-typing]', el);
  const toast = $('.toast', el), pc = $('.pcard', el), won = $('.col-won', el);
  const phoneBoard = $$('.phone, .board', el);
  const count = { lead: $('[data-count-lead]', el), q: $('[data-count-q]', el), won: $('[data-count-won]', el) };
  let timers = [], lang = 'ms', running = false;
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  const setCounts = (l, q, w) => { count.lead.textContent = l; count.q.textContent = q; count.won.textContent = w; };
  const setText = (m, full, n) => { m.querySelector('.t').textContent = full.slice(0, n); m.querySelector('.r').textContent = full.slice(n); };
  const pop = (m) => { m.classList.add('vis'); requestAnimationFrame(() => requestAnimationFrame(() => m.classList.add('show'))); };
  const type = (i, key, ms) => {
    const full = demoText[lang][key];
    setText(msgs[i], full, 0); pop(msgs[i]);
    const t0 = performance.now();
    const id = setInterval(() => {
      const n = Math.ceil(full.length * clamp((performance.now() - t0) / ms, 0, 1));
      setText(msgs[i], full, n);
      if (n >= full.length) clearInterval(id);
    }, 32);
    timers.push(id);
  };
  const fillTexts = () => {
    const d = demoText[lang];
    $('[data-o="title"]', el).textContent = d.title;
    $('[data-o="line"]', el).textContent = d.line;
    $('[data-pc="name"]', el).textContent = d.name;
    $('[data-pc="phone"]', el).textContent = 'RM129';
    $('.pav', el).textContent = d.name[0];
  };
  const clear = () => {
    timers.forEach((t) => { clearTimeout(t); clearInterval(t); }); timers = [];
    msgs.forEach((m) => m.classList.remove('vis', 'show'));
    typing.forEach((t) => t.classList.remove('on'));
    toast.classList.remove('show'); pc.classList.remove('show', 'won', 'c2'); pc.style.setProperty('--c', 0);
    won.classList.remove('hit'); setCounts(0, 0, 0); el.classList.remove('rs');
    fillTexts();
  };
  const finalState = () => {
    clear();
    [['m0', 0], ['m1', 1], ['m2', 2]].forEach(([k, i]) => { setText(msgs[i], demoText[lang][k], 99); msgs[i].classList.add('vis', 'show'); });
    msgs[3].classList.add('vis', 'show'); toast.classList.add('show');
    pc.style.setProperty('--c', 2); pc.classList.add('show', 'won'); won.classList.add('hit'); setCounts(0, 0, 1);
  };
  // The finished scene is in the HTML, so the hero is never empty (no JS, reduced motion, background tab).
  // Playback only replaces it once the demo is on screen and frames are really being drawn.
  const play = () => {
    clear();
    type(0, 'm0', 1200); // first bubble starts in the same frame as the reset
    at(1600, () => { pc.classList.add('show'); setCounts(1, 0, 0); });
    at(1900, () => typing[0].classList.add('on'));
    at(3000, () => { typing[0].classList.remove('on'); type(1, 'm1', 1700); });
    at(5600, () => type(2, 'm2', 700));
    at(6000, () => { pc.style.setProperty('--c', 1); setCounts(0, 1, 0); });
    at(6600, () => typing[1].classList.add('on'));
    at(7500, () => { typing[1].classList.remove('on'); pop(msgs[3]); });
    at(8000, () => toast.classList.add('show'));
    at(9100, () => { pc.style.setProperty('--c', 2); pc.classList.add('won'); setCounts(0, 0, 1); won.classList.add('hit'); });
    at(13500, () => el.classList.add('rs'));
    at(14200, play);
  };
  let wanted = false;
  const start = () => { if (running || !wanted || document.hidden) return; running = true; play(); };
  const stop = () => { wanted = false; if (running) { running = false; finalState(); } };
  if ('IntersectionObserver' in window && !reduceMotion) {
    new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { wanted = true; requestAnimationFrame(start); } else stop();
    }), { threshold: 0.25 }).observe(el);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else { wanted = true; requestAnimationFrame(start); } });
  }
  return { setLang(l) { lang = l; if (running) play(); else finalState(); } };
})();

// ---- Language (BM default; English dictionary lazy-loaded from lang-en.js) ----
let en = null;
let enPromise = null;
let wantLang = 'ms';
const loadEnglish = () => enPromise ||= new Promise((resolve) => {
  const el = document.createElement('script');
  el.src = 'lang-en.js?v=6fe93238';
  el.onload = () => { en = window.TERA_EN; warnMissingEnglish(); resolve(en); };
  el.onerror = () => { enPromise = null; el.remove(); resolve(null); };
  document.head.appendChild(el);
});

const pageCopy = {
  ms: { title: 'Terasetia — Sistem Sales WhatsApp Untuk Bisnes Malaysia', description: 'Terasetia mengautomasi pertanyaan, lead, booking, follow-up, pembayaran dan order melalui WhatsApp rasmi untuk pelbagai jenis bisnes Malaysia.' },
  en: { title: 'Terasetia — WhatsApp Sales System for Malaysian Businesses', description: 'Terasetia automates enquiries, leads, bookings, follow-ups, payments and orders through official WhatsApp for Malaysian businesses.' }
};

const textTargets = [];
const textWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
  acceptNode(node) {
    if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
    if (node.parentElement?.closest('script, style, [data-i18n-skip]')) return NodeFilter.FILTER_REJECT;
    return NodeFilter.FILTER_ACCEPT;
  }
});
while (textWalker.nextNode()) {
  const node = textWalker.currentNode;
  textTargets.push({ node, original: node.nodeValue, key: node.nodeValue.trim() });
}
buildFill(); // after targets are captured: the fill nodes stay in textTargets (detached) and keep receiving translations

const warnMissingEnglish = () => {
  if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) return;
  textTargets.forEach(({ key }) => {
    if (!(key in en.text) && !en.same.has(key) && /[a-z]{3}/i.test(key)) console.warn(`[i18n] No English text for: "${key}"`);
  });
};

const attributeTargets = [];
$$('[alt], [aria-label], [title]').forEach((element) => {
  ['alt', 'aria-label', 'title'].forEach((attribute) => {
    if (element !== menuButton && element.hasAttribute(attribute)) attributeTargets.push({ element, attribute, original: element.getAttribute(attribute) });
  });
});

const languageButtons = $$('[data-language]');
const applyLanguage = (language, updateUrl = true) => {
  const lang = language === 'en' ? 'en' : 'ms';
  wantLang = lang;
  if (lang === 'en' && !en) { loadEnglish().then((d) => { if (d && wantLang === 'en') applyLanguage('en', updateUrl); }); return; }
  currentLang = lang;
  document.documentElement.lang = lang;
  document.title = pageCopy[lang].title;
  const setMeta = (selector, value) => $(selector)?.setAttribute('content', value);
  setMeta('meta[name="description"]', pageCopy[lang].description);
  setMeta('meta[property="og:title"]', pageCopy[lang].title);
  setMeta('meta[property="og:description"]', pageCopy[lang].description);
  setMeta('meta[name="twitter:title"]', pageCopy[lang].title);
  setMeta('meta[name="twitter:description"]', pageCopy[lang].description);
  setMeta('meta[property="og:locale"]', lang === 'en' ? 'en_US' : 'ms_MY');
  setMenuLabel();
  $$('[data-wa]').forEach((link) => {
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
  languageButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.language === lang)));
  buildFill();
  demo?.setLang(lang);
  try { localStorage.setItem('terasetia-language', lang); } catch (_) {}
  if (updateUrl) {
    const url = new URL(window.location.href);
    url.searchParams.set('lang', lang);
    history.replaceState({}, '', url);
  }
};
languageButtons.forEach((button) => button.addEventListener('click', () => applyLanguage(button.dataset.language)));

const urlLanguage = new URLSearchParams(window.location.search).get('lang');
let savedLanguage = 'ms';
try { savedLanguage = localStorage.getItem('terasetia-language') || 'ms'; } catch (_) {}
applyLanguage(urlLanguage || savedLanguage, Boolean(urlLanguage));
onScroll();
