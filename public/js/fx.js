/* Lumo Teknoloji — hareket ve etkileşim efektleri
   Hangi efektlerin açık olduğu <body data-fx="..."> ile gelir (admin → Hareket ve Efektler).
   "Hareketi azalt" ayarı açık cihazlarda animasyonlar kapanır, dokunmatik cihazlarda fareye bağlı efektler çalışmaz. */
(() => {
  'use strict';
  const body = document.body;
  const fx = new Set((body.dataset.fx || '').split(/\s+/).filter(Boolean));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const preview = body.classList.contains('is-preview');
  const css = getComputedStyle(document.documentElement);
  const ACCENT = css.getPropertyValue('--accent').trim() || '#ea580c';
  const INK = css.getPropertyValue('--ink').trim() || '#1c1917';
  const hexA = (hex, a) => {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
    return m ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})` : `rgba(234,88,12,${a})`;
  };
  const hero = document.querySelector('.hero');
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* giriş bölümündeki fare konumu (bölüme göre) — birden çok efekt paylaşır */
  const pointer = { x: 0, y: 0, in: false, moved: 0 };
  if (hero && fine) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.in = true; pointer.moved = performance.now();
    });
    hero.addEventListener('pointerleave', () => { pointer.in = false; });
  }
  /* bir öğe ekrandayken çalışan döngü */
  function loopWhileVisible(el, frame) {
    let raf = 0; let last = 0; let on = false;
    const tick = (t) => { const dt = Math.min(50, t - (last || t)); last = t; frame(dt, t); raf = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; last = 0; raf = requestAnimationFrame(tick); }
      else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
    }).observe(el);
  }

  /* ================= 1. DEVRE KARTI ARKA PLANI ================= */
  const circuit = (() => {
    if (!hero || !fx.has('circuit')) return null;
    const canvas = document.createElement('canvas');
    canvas.className = 'pcb';
    canvas.setAttribute('aria-hidden', 'true');
    hero.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const base = document.createElement('canvas');
    const lit = document.createElement('canvas');
    const lamp = document.createElement('canvas');
    const G = 26; // ızgara adımı (px)
    const R = 190; // fare ışığı yarıçapı
    const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    let W = 0; let H = 0; let dpr = 1; let traces = []; let pulses = [];
    const light = { x: 0, y: 0, a: 0 };

    function build() {
      const r = hero.getBoundingClientRect();
      if (!r.width || !r.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      for (const c of [canvas, base, lit]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      lamp.width = lamp.height = Math.round(R * 2 * dpr);
      const cols = Math.ceil(W / G) + 1; const rows = Math.ceil(H / G) + 1;
      const used = new Uint8Array(cols * rows);
      const at = (c, r2) => r2 * cols + c;
      traces = [];
      const target = Math.min(120, Math.round((W * H) / 6500));
      let tries = 0;
      while (traces.length < target && tries++ < target * 8) {
        const c0 = Math.floor(Math.pow(Math.random(), 0.55) * cols); // sağ tarafa daha yoğun
        const r0 = Math.floor(Math.random() * rows);
        if (used[at(c0, r0)]) continue;
        let d = [0, 2, 4, 6][Math.floor(Math.random() * 4)];
        let c = c0; let r2 = r0;
        const cells = [[c, r2]]; used[at(c, r2)] = 1;
        const segs = 2 + Math.floor(Math.random() * 4);
        for (let s = 0; s < segs; s++) {
          const len = d % 2 ? 1 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 7);
          let moved = 0;
          for (let k = 0; k < len; k++) {
            const nc = c + DIRS[d][0]; const nr = r2 + DIRS[d][1];
            if (nc < 0 || nr < 0 || nc >= cols || nr >= rows || used[at(nc, nr)]) break;
            c = nc; r2 = nr; used[at(c, r2)] = 1; moved++;
          }
          if (!moved) break;
          cells.push([c, r2]);
          d = (d + (Math.random() < 0.5 ? 1 : 7)) % 8; // PCB yolu gibi 45° kırılım
        }
        if (cells.length < 2) continue;
        const pts = cells.map(([a, b]) => [a * G + G / 2, b * G + G / 2]);
        const cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        if (cum[cum.length - 1] < G * 3) continue;
        traces.push({ pts, cum, len: cum[cum.length - 1] });
      }
      paint(base.getContext('2d'), 'rgba(255,255,255,0.075)', 'rgba(255,255,255,0.12)');
      paint(lit.getContext('2d'), 'rgba(255,255,255,0.6)', ACCENT);
      pulses = [];
      if (reduce) draw(0);
    }
    function paint(g, line, via) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.lineWidth = 1.2; g.lineJoin = 'round'; g.lineCap = 'round';
      g.strokeStyle = line;
      g.beginPath();
      for (const t of traces) { g.moveTo(t.pts[0][0], t.pts[0][1]); for (let i = 1; i < t.pts.length; i++) g.lineTo(t.pts[i][0], t.pts[i][1]); }
      g.stroke();
      for (const t of traces) {
        const [sx, sy] = t.pts[0]; const [ex, ey] = t.pts[t.pts.length - 1];
        g.fillStyle = INK;
        g.fillRect(sx - 3.5, sy - 3.5, 7, 7); g.strokeStyle = via; g.strokeRect(sx - 3.5, sy - 3.5, 7, 7); // pad
        g.beginPath(); g.arc(ex, ey, 3.4, 0, Math.PI * 2); g.fill(); g.stroke(); // via
      }
    }
    function pointAt(t, s) {
      s = clamp(s, 0, t.len);
      let i = 1; while (i < t.cum.length - 1 && t.cum[i] < s) i++;
      const a = t.pts[i - 1]; const b = t.pts[i];
      const seg = t.cum[i] - t.cum[i - 1] || 1; const k = (s - t.cum[i - 1]) / seg;
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    }
    function spawn(t, rev, speed) {
      if (pulses.length > 40) return;
      pulses.push({ t, rev, s: 0, v: speed || 0.18 + Math.random() * 0.14, tail: 34 + Math.random() * 30 });
    }
    function nearest(x, y, n, maxD) {
      return traces.map((t) => {
        const ds = Math.hypot(t.pts[0][0] - x, t.pts[0][1] - y);
        const de = Math.hypot(t.pts[t.pts.length - 1][0] - x, t.pts[t.pts.length - 1][1] - y);
        return { t, d: Math.min(ds, de), rev: de < ds };
      }).filter((o) => o.d < maxD).sort((a, b) => a.d - b.d).slice(0, n);
    }
    let autoT = 0; let nearT = 0;
    function draw(dt, now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(base, 0, 0, W, H);
      if (reduce) return;
      // fare ışığı: aydınlatılmış katmanı yalnızca imlecin çevresinde göster
      light.x = lerp(light.x, pointer.x, 0.18); light.y = lerp(light.y, pointer.y, 0.18);
      light.a = lerp(light.a, pointer.in ? 1 : 0, 0.08);
      if (light.a > 0.01) {
        const g = lamp.getContext('2d'); const S = lamp.width;
        g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, S, S);
        g.drawImage(lit, (light.x - R) * dpr, (light.y - R) * dpr, S, S, 0, 0, S, S);
        g.globalCompositeOperation = 'destination-in';
        const rg = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
        rg.addColorStop(0, `rgba(0,0,0,${light.a})`); rg.addColorStop(0.55, `rgba(0,0,0,${light.a * 0.35})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, S, S);
        ctx.drawImage(lamp, light.x - R, light.y - R, R * 2, R * 2);
      }
      // kendiliğinden ve fareye yakın yollarda akan sinyaller
      autoT += dt; nearT += dt;
      if (autoT > 520 && traces.length) { autoT = 0; spawn(traces[Math.floor(Math.random() * traces.length)], Math.random() < 0.5); }
      if (pointer.in && now - pointer.moved < 200 && nearT > 110) {
        nearT = 0;
        const cand = nearest(pointer.x, pointer.y, 6, 160);
        if (cand.length) { const o = cand[Math.floor(Math.random() * cand.length)]; spawn(o.t, o.rev, 0.32); }
      }
      ctx.lineCap = 'round';
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i]; const t = p.t;
        p.s += p.v * dt;
        const head = p.s; const tail = p.s - p.tail;
        if (tail > t.len) { pulses.splice(i, 1); continue; }
        const map = (s) => (p.rev ? t.len - s : s);
        const a = clamp(tail, 0, t.len); const b = clamp(head, 0, t.len);
        ctx.beginPath();
        const steps = 10;
        for (let k = 0; k <= steps; k++) { const [x, y] = pointAt(t, map(a + ((b - a) * k) / steps)); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        const [hx, hy] = pointAt(t, map(b)); const [tx, ty] = pointAt(t, map(a));
        const grad = ctx.createLinearGradient(tx, ty, hx, hy);
        grad.addColorStop(0, hexA(ACCENT, 0)); grad.addColorStop(1, ACCENT);
        ctx.strokeStyle = grad; ctx.lineWidth = 2; ctx.stroke();
        if (head <= t.len) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, 1.8, 0, Math.PI * 2); ctx.fill(); }
        else { // hedef via'ya ulaştı: kısa yanıp sönme
          const k2 = 1 - (head - t.len) / p.tail;
          ctx.strokeStyle = ACCENT; ctx.globalAlpha = clamp(k2, 0, 1); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(hx, hy, 6 + (1 - k2) * 6, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
    }
    build();
    let rt = 0; let lastW = hero.offsetWidth;
    new ResizeObserver(() => { if (Math.abs(hero.offsetWidth - lastW) < 2 && traces.length) return; lastW = hero.offsetWidth; clearTimeout(rt); rt = setTimeout(build, 180); }).observe(hero);
    document.fonts && document.fonts.ready.then(() => { if (Math.abs(hero.getBoundingClientRect().height - H) > 4) build(); });
    if (!reduce) loopWhileVisible(hero, draw);
    return {
      burst(x, y) { nearest(x, y, 28, 9999).forEach((o, i) => setTimeout(() => spawn(o.t, o.rev, 0.42), i * 18)); },
    };
  })();

  /* ================= 2. GÜÇ DÜĞMESİ ================= */
  (() => {
    const btn = document.querySelector('.power');
    if (!btn) return;
    if (!fx.has('power') || reduce || preview) { btn.classList.add('static'); return; }
    // açılış çizimi CSS'te; bitince basma animasyonunun çalışabilmesi için .ready
    setTimeout(() => btn.classList.add('ready', 'on'), 1950);
    const svg = btn.querySelector('svg');
    const knob = btn.querySelector('.knob');
    const st = { rx: 0, ry: 0, tx: 0, ty: 0, ang: 0 };
    if (fine && hero) {
      loopWhileVisible(hero, () => {
        const r = btn.getBoundingClientRect(); const hr = hero.getBoundingClientRect();
        const cx = r.left - hr.left + r.width / 2; const cy = r.top - hr.top + r.height * 0.55;
        const dx = pointer.in ? (pointer.x - cx) / hr.width : 0; const dy = pointer.in ? (pointer.y - cy) / hr.height : 0;
        st.rx = lerp(st.rx, -dy * 14, 0.08); st.ry = lerp(st.ry, dx * 18, 0.08);
        st.tx = lerp(st.tx, dx * 22, 0.08); st.ty = lerp(st.ty, dy * 16, 0.08);
        svg.style.transform = `translate(${st.tx}px, ${st.ty}px) rotateX(${st.rx}deg) rotateY(${st.ry}deg)`;
        if (pointer.in) {
          let target = (Math.atan2(pointer.y - cy, pointer.x - cx) * 180) / Math.PI + 90;
          let diff = ((target - st.ang + 540) % 360) - 180; // en kısa yönden dön
          st.ang += diff * 0.1;
        } else st.ang += 0.08;
        knob.style.transform = `rotate(${st.ang}deg)`;
      });
    }
    btn.addEventListener('click', () => {
      btn.classList.remove('press'); void btn.offsetWidth; btn.classList.add('press');
      if (circuit && hero) {
        const r = btn.getBoundingClientRect(); const hr = hero.getBoundingClientRect();
        circuit.burst(r.left - hr.left + r.width / 2, r.top - hr.top + r.height / 2);
      }
    });
  })();

  /* ================= 3. CAD ARTI İMLECİ ================= */
  (() => {
    if (!hero || !fx.has('crosshair') || !fine || reduce) return;
    const mk = (cls) => { const d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); hero.append(d); return d; };
    const hl = mk('xh xh-h'); const vl = mk('xh xh-v'); const lb = mk('xh-label');
    const p = { x: 0, y: 0, a: 0 };
    const pad = (n) => String(Math.max(0, Math.round(n))).padStart(4, '0');
    let overUi = false;
    hero.addEventListener('pointerover', (e) => { overUi = Boolean(e.target.closest('a, button, input')); });
    loopWhileVisible(hero, () => {
      p.x = lerp(p.x, pointer.x, 0.3); p.y = lerp(p.y, pointer.y, 0.3);
      p.a = lerp(p.a, pointer.in ? 1 : 0, 0.12);
      hl.style.transform = `translateY(${p.y}px)`; vl.style.transform = `translateX(${p.x}px)`;
      hl.style.opacity = vl.style.opacity = p.a;
      lb.style.transform = `translate(${p.x + 14}px, ${p.y + 14}px)`;
      lb.style.opacity = overUi ? 0 : p.a;
      lb.textContent = `X ${pad(p.x)}  Y ${pad(p.y)}`;
    });
  })();

  /* ================= 4. BAŞLIKLARIN KELİME KELİME GELMESİ ================= */
  (() => {
    if (!fx.has('reveal') || reduce || preview || !('IntersectionObserver' in window)) return;
    const split = (el) => {
      let n = 0;
      const walk = (node) => {
        [...node.childNodes].forEach((ch) => {
          if (ch.nodeType === 3) {
            const frag = document.createDocumentFragment();
            ch.textContent.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.append(part); return; }
              const w = document.createElement('span'); w.className = 'w';
              const inner = document.createElement('span'); inner.textContent = part;
              inner.style.transitionDelay = Math.min(n++, 18) * 45 + 'ms';
              w.append(inner); frag.append(w);
            });
            ch.replaceWith(frag);
          } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
        });
      };
      walk(el);
      el.classList.add('split');
    };
    const heads = document.querySelectorAll('.hero h1, .section h2');
    heads.forEach(split);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.3 });
    heads.forEach((h) => io.observe(h));
  })();

  /* ================= 5. SİNYAL: süreç adımları + lojik analizör ================= */
  (() => {
    if (!fx.has('signal')) return;
    const steps = document.querySelector('.steps');
    if (steps) {
      const items = [...steps.children];
      steps.classList.add('signal');
      const upd = () => {
        const r = steps.getBoundingClientRect(); const vh = innerHeight;
        const p = reduce ? 1 : clamp((vh * 0.85 - r.top) / (vh * 0.5), 0, 1);
        steps.style.setProperty('--p', p.toFixed(3));
        items.forEach((li, i) => li.classList.toggle('live', p >= (i + 0.35) / items.length));
      };
      upd();
      addEventListener('scroll', upd, { passive: true });
      addEventListener('resize', upd);
    }

    const why = document.getElementById('neden');
    if (!why) return;
    const wrap = document.createElement('div'); wrap.className = 'wrap scope-wrap';
    const cv = document.createElement('canvas'); cv.className = 'scope'; cv.setAttribute('aria-hidden', 'true');
    wrap.append(cv); why.append(wrap);
    const g = cv.getContext('2d');
    let W = 0; const H = 96; let dpr = 1;
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; cv.width = W * dpr; cv.height = H * dpr; };
    size(); new ResizeObserver(size).observe(cv);
    // sözde rastgele veri bitleri (tekrar eden, ama düzensiz görünen)
    let seed = 0x2f6b; // 16 bit LFSR: düzensiz ama her açılışta aynı veri
    const bits = Array.from({ length: 96 }, () => { const b = ((seed >> 0) ^ (seed >> 2) ^ (seed >> 3) ^ (seed >> 5)) & 1; seed = (seed >> 1) | (b << 15); return b; });
    const mouse = { x: -1, in: false };
    if (fine) {
      cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.in = true; });
      cv.addEventListener('pointerleave', () => { mouse.in = false; });
    }
    let off = 0;
    const PER = 28; // bir bitin genişliği (px)
    const LABEL = 56;
    const draw = (dt) => {
      off += (reduce ? 0 : dt * 0.045);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1;
      g.beginPath();
      for (let x = LABEL + ((-off % PER) + PER) % PER; x < W; x += PER) { g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); }
      g.stroke();
      g.font = '500 11px "JetBrains Mono", monospace'; g.fillStyle = 'rgba(255,255,255,0.4)';
      g.fillText('CLK', 0, 30); g.fillText('DATA', 0, 76);
      const ch = (yHi, yLo, val, color) => {
        g.strokeStyle = color; g.lineWidth = 1.5; g.beginPath();
        let prev = null;
        for (let x = LABEL; x <= W; x += 2) {
          const v = val(x + off);
          const y = v ? yHi : yLo;
          if (prev === null) g.moveTo(x, y); else if (prev !== y) { g.lineTo(x, prev); g.lineTo(x, y); } else g.lineTo(x, y);
          prev = y;
        }
        g.stroke();
      };
      ch(18, 38, (t) => Math.floor(t / (PER / 2)) % 2 === 0, 'rgba(255,255,255,0.45)');
      ch(62, 82, (t) => bits[Math.floor(t / PER) % bits.length], ACCENT);
      if (mouse.in && mouse.x > LABEL) {
        g.strokeStyle = 'rgba(255,255,255,0.5)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(mouse.x + 0.5, 0); g.lineTo(mouse.x + 0.5, H); g.stroke(); g.setLineDash([]);
        const us = ((mouse.x - LABEL + off) / PER * 0.125).toFixed(3);
        const txt = `t = ${us} µs`; const tw = g.measureText(txt).width;
        const lx = mouse.x + 8 + tw > W ? mouse.x - tw - 8 : mouse.x + 8;
        g.fillStyle = ACCENT; g.fillText(txt, lx, 52);
      }
    };
    if (reduce) draw(0); else loopWhileVisible(cv, draw);
  })();

  /* ================= 7. E-KAĞIT ETİKETLER: fiyat güncellemesi ================= */
  const eslState = new WeakMap();
  /* e-kağıt yenilemesi: siyah/beyaz yanıp söner, yeni fiyat son karede belirir */
  function eslUpdate(tag) {
    if (tag.classList.contains('flash')) return;
    const prices = tag.dataset.prices.split('|'); const units = (tag.dataset.units || '').split('|');
    const i = ((eslState.get(tag) || 0) + 1) % prices.length; eslState.set(tag, i);
    tag.classList.add('flash');
    setTimeout(() => {
      const [int, dec] = prices[i].split(/[,.]/);
      tag.querySelector('.int').textContent = int;
      tag.querySelector('.dec').textContent = (tag.dataset.sep || ',') + (dec || '00');
      const u = tag.querySelector('.unit'); if (u && units[i]) u.textContent = units[i];
    }, 360);
    setTimeout(() => tag.classList.remove('flash'), 1400);
  }
  const eslOn = fx.has('esl') && !reduce && !preview;
  (() => {
    const tags = [...document.querySelectorAll('.esl[data-prices]:not([data-manual])')];
    if (!tags.length || !eslOn) return;
    let k = 0; let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(tags[0].parentElement);
    setInterval(() => { if (visible && !document.hidden) eslUpdate(tags[k++ % tags.length]); }, 2600);
    if (fine) tags.forEach((tg) => tg.addEventListener('pointerenter', () => eslUpdate(tg)));
  })();

  /* haberleşme sahneleri: uzaktan (paket → gateway → dalga → etiketler) ve NFC (telefon → etiket) */
  document.querySelectorAll('.scene[data-scene]').forEach((sc) => {
    if (!eslOn) { sc.classList.add('static'); return; }
    const tags = [...sc.querySelectorAll('.esl')];
    const at = sc.dataset.scene === 'rf' ? [2050, 2450, 2850] : [2350];
    const CYCLE = 6400;
    let iv = null; let timers = [];
    const cycle = () => {
      sc.classList.remove('go'); void sc.offsetWidth; sc.classList.add('go');
      timers = tags.map((t, i) => setTimeout(() => eslUpdate(t), at[i] ?? at[0]));
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !iv) { cycle(); iv = setInterval(() => { if (!document.hidden) cycle(); }, CYCLE); }
      else if (!e.isIntersecting && iv) { clearInterval(iv); iv = null; timers.forEach(clearTimeout); sc.classList.remove('go'); }
    }, { threshold: 0.35 }).observe(sc);
  });

  /* ================= 6. MIKNATISLI BUTONLAR ================= */
  (() => {
    if (!fx.has('magnetic') || !fine || reduce) return;
    document.querySelectorAll('.btn').forEach((b) => {
      b.classList.add('magnetic');
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) / (r.width / 2); const y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
        b.style.transform = `translate(${x * 6}px, ${y * 4}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  })();
})();
