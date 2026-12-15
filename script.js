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
  setMenuLabel();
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
  if (bentoMore) { bentoMore.setAttribute('aria-expanded', 'true'); bentoMore.parentElement.hidden = true; }
};
if (bento && bentoMore) {
  bentoMore.addEventListener('click', openBento);
  const openForHash = () => { const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (t && bento.contains(t)) openBento(); };
  window.addEventListener('hashchange', openForHash);
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a) { const t = document.getElementById(a.getAttribute('href').slice(1)); if (t && bento.contains(t)) openBento(); } });
  openForHash();
}

const englishText = {
  'Terus ke kandungan': 'Skip to content',
  'Baru:': 'New:',
  'Bina automation dengan AI': 'Build automations with AI',
  'Lihat AI Generator': 'See AI Generator',
  'Masalah': 'Problem',
  'Cara berfungsi': 'How it works',
  'Fungsi': 'Features',
  'Harga': 'Pricing',
  'Log masuk': 'Log in',
  'Mula percuma': 'Start free',
  'WhatsApp Growth & Operations untuk Malaysia': 'WhatsApp Growth & Operations for Malaysian Businesses',
  'Satu sistem WhatsApp untuk': 'One WhatsApp system for',
  'dan follow-up.': 'and follow-up.',
  'Bina automation dengan AI, jawab pertanyaan 24/7, susun customer dalam CRM dan gerakkan tindakan seterusnya—untuk bisnes produk, servis, appointment atau sales team.': 'Build AI automations, answer enquiries 24/7, organise customers in a CRM and move every next action forward—for product businesses, services, appointments or sales teams.',
  'Tanya kami di WhatsApp': 'Chat with us on WhatsApp',
  'Tiada kad diperlukan': 'No card required',
  'Tiada kad': 'No card',
  'Tiada trial expiry': 'No expiring trial',
  'Upgrade bila bersedia': 'Upgrade when ready',
  'Automasi tanpa hilang sentuhan': 'Automate without losing the human touch',
  'Masalah sebenar owner': 'The real problem for business owners',
  'Berapa banyak peluang terlepas kerana lambat reply dan lupa tindakan seterusnya?': 'How many opportunities are lost to slow replies and forgotten next steps?',
  'Apabila chat, lead, booking, order dan follow-up berada di tempat berbeza, owner tetap perlu memantau semuanya sendiri.': 'When chats, leads, bookings, orders and follow-ups live in different places, the owner still has to monitor everything manually.',
  'Customer menunggu terlalu lama': 'Customers wait too long',
  'Pertanyaan masuk ketika team sibuk atau selepas waktu bekerja.': 'Enquiries arrive while the team is busy or after business hours.',
  'Lead dan booking hilang dalam chat': 'Leads and bookings get lost in chat',
  'Tiada pipeline jelas untuk tahu siapa perlu di-follow-up.': 'There is no clear pipeline showing who needs follow-up.',
  'Team buat kerja berulang': 'The team repeats the same work',
  'Soalan, reminder, booking dan status pesanan dijawab satu persatu.': 'Questions, reminders, bookings and order updates are handled one by one.',
  'Satu customer journey': 'One connected customer journey',
  'Daripada mesej pertama hingga tindakan seterusnya—semuanya bersambung.': 'From the first message to the next action—everything stays connected.',
  'Sama ada matlamat anda ialah lead, appointment, bayaran atau order, Terasetia menyatukan proses yang biasanya memerlukan banyak aplikasi.': 'Whether your goal is a lead, appointment, payment or order, Terasetia connects processes that normally require multiple apps.',
  'Customer masuk': 'Customer enters',
  'AI jawab & tapis': 'AI responds & qualifies',
  'Team ambil alih': 'Team takes over',
  'Booking, order atau follow-up': 'Booking, order or follow-up',
  'Pilih FAQ, lead, booking atau order. TeraAI hasilkan draft—anda semak sebelum live.': 'Choose FAQ, lead, booking or order. TeraAI creates a draft for you to review before going live.',
  'Nampak semua flow. Hidupkan bila bersedia.': 'See every flow. Activate it when ready.',
  'Di dalam flow': 'Inside the flow',
  'Customer mesej. Sistem terus bertindak.': 'Customer messages. The system takes action.',
  'Flow mengumpul maklumat, mengikut pilihan customer, memproses bayaran dan menghantar order ke OMS secara automatik.': 'Flows collect customer details, follow their choices, process payment and send orders to the OMS automatically.',
  'Prospek belum balas? Follow-up terus berjalan.': 'No reply from the prospect? Follow-up keeps running.',
  'Follow-up bermula berdasarkan tag, status order atau flow—dan berhenti secara automatik apabila objektif tercapai.': 'Follow-up starts from a tag, order status or flow—and stops automatically when the objective is reached.',
  'Hantar mesej yang tepat kepada customer yang tepat.': 'Send the right message to the right customer.',
  'Bahagikan customer mengikut kumpulan, gunakan template Meta yang diluluskan dan pantau status mesej dihantar, diterima serta dibaca.': 'Segment customers, use approved Meta templates and track sent, delivered and read status.',
  'Otak Chatbot': 'Chatbot Brain',
  'Customer bertanya. Sistem pilih jawapan yang paling sesuai.': 'Customers ask. The system selects the most suitable answer.',
  'Soalan biasa dijawab melalui flow atau keyword. Jika tiada jawapan yang sepadan, TeraAI membantu—dan team boleh ambil alih bila perlu.': 'Common questions are answered through flows or keywords. If nothing matches, TeraAI helps—and your team can take over whenever needed.',
  'Satu bot utama. Pakar berbeza untuk setiap topik.': 'One main bot. Different specialists for every topic.',
  'Route pricing, booking atau support kepada subchatbot yang paling sesuai.': 'Route pricing, booking or support enquiries to the most suitable sub-chatbot.',
  'WhatsApp ke OMS': 'WhatsApp to OMS',
  'Daripada “nak order” terus menjadi pesanan dalam TeraOrder.': 'Turn “I want to order” into a TeraOrder order.',
  'Kumpul detail, pilih COD atau CHIP, kemudian cipta order hanya selepas status disahkan.': 'Collect details, choose COD or CHIP, then create the order only after confirmation.',
  'Sales Pipeline Fleksibel': 'Flexible Sales Pipeline',
  'Setiap prospek jelas berada di peringkat mana.': 'Know exactly where every prospect stands.',
  'Susun database customer mengikut proses bisnes anda. Nama stage boleh ditukar dan contact boleh dipindahkan apabila deal bergerak.': 'Organise your customer database around your own sales process. Rename stages and move contacts as each deal progresses.',
  'Nama stage boleh tukar': 'Rename every stage',
  'Pindah contact': 'Move contacts',
  'TeraChat untuk Android': 'TeraChat for Android',
  'Laptop tutup, operasi WhatsApp tetap berjalan.': 'Close the laptop. WhatsApp operations keep running.',
  'Layan WhatsApp rasmi, lihat tags dan ambil alih daripada AI terus dari Android.': 'Handle official WhatsApp conversations, view tags and take over from AI directly on Android.',
  'Cuba Terasetia percuma': 'Try Terasetia free',
  'Bukan untuk satu jenis bisnes sahaja': 'Built for more than one type of business',
  'Jika customer menghubungi anda melalui WhatsApp, Terasetia boleh membantu.': 'If customers contact you on WhatsApp, Terasetia can help.',
  'Klinik & kecantikan': 'Clinics & beauty',
  'Property & automotive': 'Property & automotive',
  'Servis & konsultasi': 'Services & consulting',
  'Retail & wholesale': 'Retail & wholesale',
  'Pendidikan & latihan': 'Education & training',
  'Setup tanpa coding': 'No-code setup',
  'Daripada idea kepada automation dalam empat langkah.': 'Go from idea to automation in four steps.',
  'Sambung WhatsApp': 'Connect WhatsApp',
  'Masukkan konteks': 'Add your business context',
  'Generate dengan AI': 'Generate with AI',
  'Uji & aktifkan': 'Test & activate',
  'Satu platform': 'One platform',
  'Dan semua tools penting dalam satu tempat.': 'All the essential tools in one place.',
  'Harga yang mudah difahami': 'Straightforward pricing',
  'Mula percuma. Upgrade apabila bersedia untuk live.': 'Start free. Upgrade when you are ready to go live.',
  'Terokai sistem dahulu tanpa kad dan tanpa trial yang tamat.': 'Explore the platform first—no card and no expiring trial.',
  'Untuk cuba platform': 'To try the platform',
  'Cuba CRM, chatbot playground dan asas platform.': 'Explore the CRM, chatbot playground and platform essentials.',
  'selamanya': 'forever',
  'Playground sandbox (tiada nombor WhatsApp live)': 'Playground sandbox (no live WhatsApp number)',
  'Paling popular': 'Most popular',
  'Untuk bisnes yang mahu berkembang': 'For growing businesses',
  'Live WhatsApp, AI dan automation untuk team sales.': 'Live WhatsApp, AI and automation for sales teams.',
  '/ bulan': '/ month',
  'Kurang daripada RM7 sehari': 'Less than RM7 per day',
  'Aktifkan Terasetia Pro': 'Activate Terasetia Pro',
  'Webhooks, API dan TeraOrder': 'Webhooks, API and TeraOrder',
  'Dibina atas WhatsApp Business API': 'Built on the WhatsApp Business API',
  'WhatsApp API rasmi': 'Official WhatsApp API',
  'Template & had mesej ikut peraturan Meta': 'Templates and limits follow Meta rules',
  'Sokongan WhatsApp': 'WhatsApp support',
  'Tanya terus melalui WhatsApp': 'Ask us directly on WhatsApp',
  'Perniagaan Malaysia': 'Malaysian business',
  'Berdaftar: Tera Digital Solution': 'Registered: Tera Digital Solution',
  'Harga jelas': 'Clear pricing',
  'RM0 atau RM199 sebulan': 'RM0 or RM199 a month',
  'Chat daripada iklan, link atau WhatsApp anda.': 'Chats from your ads, links or WhatsApp.',
  'Soalan biasa dijawab, lead ditapis.': 'Common questions answered, leads qualified.',
  'Bila perlu, team sambung chat yang sama.': 'When needed, your team continues the same chat.',
  'Direkod dalam CRM; follow-up berjalan.': 'Logged in the CRM; follow-up keeps running.',
  'Guna nombor WhatsApp Business anda.': 'Use your WhatsApp Business number.',
  'Terangkan bisnes, harga dan soalan lazim.': 'Describe your business, prices and common questions.',
  'AI draf flow; anda boleh edit.': 'AI drafts the flow; you can edit it.',
  'Cuba dalam sandbox, kemudian live.': 'Try it in the sandbox, then go live.',
  'Lihat semua fungsi': 'See all features',
  'Juga termasuk': 'Also included',
  'Kos yang telus': 'Transparent costs',
  'Langganan': 'Subscription',
  'Free Forever RM0, atau Pro RM199 sebulan untuk WhatsApp live, AI dan automation.': 'Free Forever is RM0, or Pro is RM199 a month for live WhatsApp, AI and automation.',
  'Mesej WhatsApp': 'WhatsApp messages',
  'Kos mesej mengikut kategori dan kadar semasa Meta, melalui broadcast wallet. Kadar boleh berubah; semak sebelum mengaktifkan.': 'Message costs follow Meta’s categories and current rates, paid through the broadcast wallet. Rates can change; check before you go live.',
  'AI & add-on': 'AI & add-ons',
  'Token AI dan add-on seperti akaun WhatsApp tambahan (RM97) dikenakan berasingan.': 'AI tokens and add-ons such as an extra WhatsApp account (RM97) are charged separately.',
  'Dikendalikan oleh': 'Operated by',
  'No. pendaftaran 202603143392': 'Reg. no. 202603143392',
  'Nombor saya boleh disekat ke?': 'Can my number get banned?',
  'Tiada sistem yang boleh menjamin nombor anda tidak akan dihadkan atau disekat. Meta boleh mengehadkan nombor yang banyak diblok atau dilaporkan. Hantar hanya kepada customer yang bersetuju (opt-in), guna template yang diluluskan dan jaga kualiti mesej. Terasetia menggunakan laluan WhatsApp Business API rasmi, bukan sambungan tidak rasmi, dan tidak sesuai untuk blast kepada senarai tanpa opt-in.': 'No system can guarantee your number will never be limited or banned. Meta can restrict numbers that are blocked or reported often. Message only customers who opted in, use approved templates and keep message quality high. Terasetia uses the official WhatsApp Business API route, not unofficial connections, and is not suited to blasting lists without opt-in.',
  'Soalan biasa': 'Frequently asked questions',
  'Sebelum anda sambungkan WhatsApp.': 'Before connecting WhatsApp.',
  'Masih ada soalan? Mulakan Free Forever dan terokai dashboard dahulu.': 'Still have questions? Start with Free Forever and explore the dashboard.',
  'Adakah Terasetia menggunakan WhatsApp rasmi?': 'Does Terasetia use the official WhatsApp platform?',
  'Ya. Terasetia dibina untuk laluan WhatsApp Business API dengan approved templates, quality monitoring dan messaging limits daripada Meta.': 'Yes. Terasetia is built for the WhatsApp Business API with Meta-approved templates, quality monitoring and messaging limits.',
  'Boleh kekalkan nombor WhatsApp Business sedia ada?': 'Can I keep my existing WhatsApp Business number?',
  'Terasetia menyediakan pilihan Coexistence untuk nombor yang layak, atau anda boleh menggunakan nombor baru melalui Cloud API. Kelayakan akan disemak semasa sambungan.': 'Terasetia offers Coexistence for eligible numbers, or you can use a new number through the Cloud API. Eligibility is checked during connection.',
  'Boleh sambung nombor WhatsApp sebenar dengan pelan percuma?': 'Can I connect a real WhatsApp number on the free plan?',
  'Tidak. Pelan Free Forever menggunakan playground sandbox tanpa nombor WhatsApp live. Untuk menyambung nombor sebenar, anda perlukan pelan Pro atau add-on akaun WhatsApp tambahan (RM97).': 'No. Free Forever uses a playground sandbox without a live WhatsApp number. To connect a real number you need the Pro plan or an extra WhatsApp account add-on (RM97).',
  'Adakah saya perlu tahu coding?': 'Do I need to know how to code?',
  'Tidak. Nombor, templates, chatbot, automation dan campaigns boleh dikonfigurasi melalui dashboard.': 'No. Numbers, templates, chatbots, automations and campaigns can be configured through the dashboard.',
  'Apa yang AI Automation Generator boleh bina?': 'What can the AI Automation Generator build?',
  'Anda boleh meminta AI menyediakan draft flow untuk FAQ, lead qualification, booking atau appointment, serta order dengan COD atau bayaran online. Draft boleh diedit dan tidak akan live sehingga anda mengaktifkannya.': 'You can ask AI to draft flows for FAQs, lead qualification, bookings or appointments, and orders with COD or online payment. Drafts remain editable and do not go live until you activate them.',
  'Adakah Terasetia hanya untuk bisnes ecommerce?': 'Is Terasetia only for ecommerce businesses?',
  'Tidak. Flow boleh disesuaikan untuk bisnes servis, klinik, kecantikan, property, automotive, pendidikan, retail dan mana-mana operasi yang menerima pertanyaan atau lead melalui WhatsApp.': 'No. Flows can be adapted for services, clinics, beauty, property, automotive, education, retail and any operation that receives enquiries or leads through WhatsApp.',
  'Bila AI akan serahkan chat kepada manusia?': 'When will AI hand a chat over to a person?',
  'AI boleh menyerahkan conversation apabila tidak yakin, apabila flow menetapkan handover atau apabila agent memilih Intervene.': 'AI can hand over a conversation when confidence is low, when a flow requests handover or when an agent selects Intervene.',
  'Boleh urus WhatsApp tanpa membuka laptop?': 'Can I manage WhatsApp without opening a laptop?',
  'Ya. TeraChat untuk Android membolehkan team melihat inbox, filter conversation, melihat CRM tags dan mengambil alih chat daripada AI.': 'Yes. TeraChat for Android lets your team view the inbox, filter conversations, see CRM tags and take over chats from AI.',
  'Ada caj lain selain langganan?': 'Are there charges beyond the subscription?',
  'Penggunaan Meta/WhatsApp, broadcast wallet, AI tokens dan add-ons boleh mempunyai caj berasingan. Kos sebenar bergantung pada penggunaan dan kategori mesej.': 'Meta/WhatsApp usage, broadcast wallet, AI tokens and add-ons may carry separate charges. Actual cost depends on usage and message category.',
  'Mula hari ini': 'Start today',
  'Jangan biarkan peluang customer berhenti setakat satu chat.': 'Do not let a customer opportunity end with one chat.',
  'Bina sistem WhatsApp yang menjawab, menyusun lead, mengurus booking atau order dan membuat follow-up bersama team anda.': 'Build a WhatsApp system that answers, organises leads, manages bookings or orders and follows up alongside your team.',
  'Mula percuma sekarang': 'Start free now',
  'Sistem WhatsApp untuk lead, booking, order dan follow-up bisnes Malaysia.': 'A WhatsApp system for leads, bookings, orders and follow-up for Malaysian businesses.',
  'Create account': 'Create account',
  'Kembali ke atas ↑': 'Back to top ↑',
  'Order baharu': 'New order',
  'Masuk ke TeraOrder': 'Sent to TeraOrder',
  'Hai, ada slot esok?': 'Hi, any slots tomorrow?',
  'Ada! Pukul 10:00 atau 14:00?': 'Yes! 10:00 or 14:00?',
  'Dipercayai oleh': 'Trusted by',
  'Fungsi utama': 'Key features',
  'Semua yang anda perlukan untuk jual melalui WhatsApp.': 'Everything you need to sell through WhatsApp.',
  'Daripada AI yang membina flow hingga pipeline jualan—dalam satu dashboard.': 'From AI that builds your flows to your sales pipeline—in one dashboard.',
  'Terangkan sahaja. AI bina flow yang boleh anda edit.': 'Just describe it. AI builds a flow you can edit.',
  'Flow automation': 'Automation flows',
  'Sequence automatik': 'Automated sequences',
  'Lead baru': 'New lead',
  'Langkah berjadual': 'Timed steps',
  'Broadcast rasmi': 'Official broadcast',
  'Tersasar': 'Targeted',
  'Berjadual': 'Scheduled',
  'Analitik': 'Analytics',
  'Routing intent': 'Intent routing',
  'Bot pakar': 'Specialist bot',
  'Handover terkawal': 'Controlled handover',
  '100 perbualan kenalan': '100 contact conversations',
  'Analitik asas dan CRM': 'Basic analytics and CRM',
  '1 pengguna': '1 user seat',
  '1 profil chatbot': '1 chatbot profile',
  'Webhooks dan akses API': 'Webhooks and API access',
  'Perbualan kenalan tanpa had': 'Unlimited contact conversations',
  'Analitik penuh, CRM dan pipeline': 'Full analytics, CRM and pipeline',
  'Chatbot AI dan sequence automatik': 'AI chatbot and automated sequences',
  '5 pengguna': '5 user seats',
  '1 akaun WhatsApp Business': '1 WhatsApp Business account',
  '3 profil chatbot': '3 chatbot profiles',
  'Buka akaun percuma': 'Create a free account',
  'Lihat status, bilangan run dan CTR setiap automation dalam satu senarai.': 'See the status, run count and CTR of every automation in one list.',
  'Terasetia adalah hak milik dan diuruskan sepenuhnya oleh': 'Terasetia is owned and fully operated by',
  'Alamat:': 'Address:',
  'Hak Cipta Terpelihara.': 'All rights reserved.'
};

const sameInBothLanguages = new Set([
  'dash.terasetia.com', 'Dipercayai oleh',
  'Terasetia', 'Free Forever', 'Pro Subscription', 'FAQ', 'Pipeline', 'BM', 'EN', 'MY', 'RM0', 'RM199', '●', '→', '↑', '©', '·',
  'Free Forever (sandbox)', 'Tera Digital Solution', 'AI + Human', 'FAQ', 'Lead', 'Booking', 'Order', 'Product', 'Account', 'Legal', 'Privacy', 'Terms',
  'AI Flow Generator', 'AI Automation', 'Sequences', 'TeraChat', 'Pricing', 'Automation Flows', 'Automated Sequences', 'Sub-chatbots',
  'Unified Inbox', 'WhatsApp CRM', 'Sales Pipeline', 'Analytics', 'API & Webhooks', 'Team Access', 'AI Extract Fields', 'COD', 'CHIP', 'OMS',
  'TeraOrder', 'TeraAI', 'Targeted', 'Scheduled', 'New lead', 'Checkout', 'Timed steps', 'Flows', 'Keywords', 'Intent routing',
  'Specialist bot', 'Controlled handover', 'Online payment', 'AI handover', 'CRM tags', 'Campaigns', 'Light & dark mode', 'Auto-detect AI',
  'Official broadcast', 'Setup', '1 user seat', '1 chatbot profile', '5 user seats', '1 WhatsApp Business account', '3 chatbot profiles',
  '100 contact conversations', '1', '2', '3', '4', '01', '02', '03', 'TERA DIGITAL SOLUTION', '202603143392 (NS0323558-M)',
  '26-1 JALAN BIDARA 9/2 SAUJANA UTAMA 3, 47000 SUNGAI BULOH, SELANGOR ·', 'support@teradigitalsolution.com', 'WhatsApp +601115657027',
  'Tera Digital Solution.', 'Unlimited contact conversations', 'lead, booking, order', 'Ecommerce'
]);

const englishAttributes = {
  'Terasetia halaman utama': 'Terasetia home',
  'Buka menu': 'Open menu',
  'Navigasi utama': 'Main navigation',
  'Pilih bahasa': 'Choose language',
  'Kelebihan utama': 'Key benefits',
  'Tindakan mudah alih': 'Mobile action',
  'Pelbagai jenis bisnes Malaysia mengurus customer melalui sistem WhatsApp': 'Malaysian businesses managing customers through a WhatsApp system',
  'Owner bisnes mengurus chat, pesanan dan spreadsheet secara manual': 'Business owner manually managing chats, orders and spreadsheets',
  'Aliran broadcast, AI, human takeover, CRM, order dan follow-up': 'Flow connecting broadcasts, AI, human takeover, CRM, orders and follow-up',
  'AI Flow Generator sebenar dalam Terasetia': 'The real AI Flow Generator inside Terasetia',
  'Senarai automation flows sebenar dalam Terasetia': 'Real automation flows inside Terasetia',
  'Flow automation Terasetia yang tersusun dari trigger hingga tindakan': 'A structured Terasetia automation flow from trigger to action',
  'Automated sequences sebenar dalam Terasetia': 'Real automated sequences inside Terasetia',
  'Broadcast builder Terasetia dengan audience dan delivery status': 'Terasetia broadcast builder with audience and delivery status',
  'Keutamaan jawapan chatbot sebenar dalam Terasetia': 'Real chatbot response priority inside Terasetia',
  'Paparan Sub-chatbots sebenar dalam Terasetia': 'Real Sub-chatbots screen inside Terasetia',
  'Senarai order sebenar dalam TeraOrder dengan sumber WhatsApp, pembayaran dan status pesanan': 'Real TeraOrder list with WhatsApp sources, payments and order statuses',
  'Sales Pipeline Terasetia dengan database prospek pada setiap peringkat': 'Terasetia Sales Pipeline with prospect records at every stage',
  'TeraChat dalam light mode, dark mode dan paparan human intervention': 'TeraChat in light mode, dark mode and human intervention view',
  'Klinik, automotive dan professional services menggunakan sistem WhatsApp': 'Clinics, automotive and professional services using a WhatsApp system',
  'Owner bisnes mengurus sales melalui telefon sementara team memproses order': 'Business owner managing sales by phone while the team processes orders'
};

const translatedKeys = new Set(Object.keys(englishText));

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

if (['localhost', '127.0.0.1'].includes(window.location.hostname)) {
  textTargets.forEach(({ key }) => {
    if (!translatedKeys.has(key) && !sameInBothLanguages.has(key) && /[a-z]{3}/i.test(key)) console.warn(`[i18n] No English text for: "${key}"`);
  });
}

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
    node.nodeValue = `${leading}${lang === 'en' ? (englishText[key] || key) : key}${trailing}`;
  });

  attributeTargets.forEach(({ element, attribute, original }) => {
    element.setAttribute(attribute, lang === 'en' ? (englishAttributes[original] || original) : original);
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
