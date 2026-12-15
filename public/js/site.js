// Lumo Teknoloji — site etkileşimleri
(() => {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  const mobile = window.matchMedia('(max-width: 1080px)');

  // menü yüksekliği → --navh (ürün alt menüsü ve bağlantı kaydırması buna göre hizalanır)
  const setNavH = () => document.documentElement.style.setProperty('--navh', nav.getBoundingClientRect().height + 'px');
  const onScroll = () => {
    const was = nav.classList.contains('scrolled');
    const now = window.scrollY > 20;
    if (was !== now) { nav.classList.toggle('scrolled', now); setNavH(); }
  };
  nav.classList.toggle('scrolled', window.scrollY > 20);
  setNavH();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', setNavH);
  nav.addEventListener('transitionend', setNavH);

  const setMenu = (open) => {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? toggle.dataset.close : toggle.dataset.open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMenu(false); document.querySelectorAll('.dd.open').forEach((d) => d.classList.remove('open')); } });

  // açılır menüler: mobilde ilk dokunuş alt menüyü açar, masaüstünde üzerine gelince açılır
  links.querySelectorAll('.dd').forEach((dd) => {
    const top = dd.querySelector('.dd-top');
    top.setAttribute('aria-haspopup', 'true');
    top.addEventListener('click', (e) => {
      if (!mobile.matches || dd.classList.contains('open')) return;
      e.preventDefault();
      dd.classList.add('open');
    });
  });
  links.querySelectorAll('a:not(.dd-top)').forEach((a) => a.addEventListener('click', () => setMenu(false)));

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
  }

  // ürün sayfası alt menüsü: görünen bölümü işaretle
  const sub = document.querySelector('.subnav');
  if (sub && 'IntersectionObserver' in window) {
    const map = new Map([...sub.querySelectorAll('a')].map((a) => [a.getAttribute('href').slice(1), a]));
    const so = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        map.forEach((a) => a.classList.remove('on'));
        const a = map.get(e.target.id);
        if (!a) return;
        a.classList.add('on');
        // yalnızca alt menünün kendisini yatay kaydır; scrollIntoView sayfayı da oynattığı için kullanılmıyor
        const bar = sub.querySelector('.wrap');
        const left = a.offsetLeft - bar.offsetLeft;
        if (left < bar.scrollLeft || left + a.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollTo({ left: Math.max(0, left - 16), behavior: 'smooth' });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((a, id) => { const el = document.getElementById(id); if (el) so.observe(el); });
  }

  // İletişim formu → /api/contact (mesajlar admin panelinde görünür)
  const form = document.getElementById('contactForm');
  if (!form) return;
  const note = form.querySelector('.form-note');
  const btn = form.querySelector('button[type="submit"]');
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const d = form.dataset;

  form.addEventListener('input', (e) => e.target.classList.remove('invalid'));
  form.addEventListener('change', (e) => e.target.closest('.consent') && e.target.closest('.consent').classList.remove('invalid'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    note.className = 'form-note';
    note.textContent = '';
    let ok = true;
    form.querySelectorAll('[required]').forEach((el) => {
      const valid = el.type === 'checkbox' ? el.checked : el.value.trim() !== '' && (el.type !== 'email' || emailOk(el.value.trim()));
      (el.type === 'checkbox' ? el.closest('.consent') : el).classList.toggle('invalid', !valid);
      if (!valid) ok = false;
    });
    if (!ok) {
      note.textContent = d.invalid;
      note.classList.add('err');
      return;
    }
    if (document.body.classList.contains('is-preview')) {
      note.textContent = d.preview;
      return;
    }
    const data = new FormData(form);
    const payload = Object.fromEntries(['name', 'company', 'email', 'phone', 'subject', 'message', 'website', 'lang'].map((k) => [k, data.get(k) || '']));
    payload.consent = data.get('consent') === 'on';
    btn.disabled = true;
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || d.error);
      form.reset();
      note.textContent = d.success;
      note.classList.add('ok');
    } catch (err) {
      note.textContent = err.message || d.error;
      note.classList.add('err');
    } finally {
      btn.disabled = false;
    }
  });
})();
