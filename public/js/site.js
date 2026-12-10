// Lumo Teknoloji — site etkileşimleri
(() => {
  const nav = document.getElementById('nav');
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');

  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const setMenu = (open) => {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  links.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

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

  // İletişim formu → /api/contact (mesajlar admin panelinde görünür)
  const form = document.getElementById('contactForm');
  if (!form) return;
  const note = form.querySelector('.form-note');
  const btn = form.querySelector('button[type="submit"]');
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  form.addEventListener('input', (e) => e.target.classList.remove('invalid'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    note.className = 'form-note';
    note.textContent = '';
    let ok = true;
    form.querySelectorAll('[required]').forEach((el) => {
      const valid = el.value.trim() !== '' && (el.type !== 'email' || emailOk(el.value.trim()));
      el.classList.toggle('invalid', !valid);
      if (!valid) ok = false;
    });
    if (!ok) {
      note.textContent = 'Lütfen ad, geçerli bir e-posta ve mesaj alanlarını doldurun.';
      note.classList.add('err');
      return;
    }
    if (document.body.classList.contains('is-preview')) {
      note.textContent = 'Önizlemede form gönderilmez.';
      return;
    }
    const data = new FormData(form);
    const payload = Object.fromEntries(['name', 'company', 'email', 'phone', 'message', 'website'].map((k) => [k, data.get(k) || '']));
    payload.subject = data.getAll('topic').join(', ');
    btn.disabled = true;
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || 'Mesaj gönderilemedi.');
      form.reset();
      note.textContent = form.dataset.success || 'Mesajınız gönderildi.';
      note.classList.add('ok');
    } catch (err) {
      note.textContent = err.message || 'Mesaj gönderilemedi. Lütfen daha sonra tekrar deneyin.';
      note.classList.add('err');
    } finally {
      btn.disabled = false;
    }
  });
})();
