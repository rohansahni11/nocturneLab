/* NOCTURNE LAB — tech layer: particle field, HUD, cursor, spotlight, scramble, magnetic buttons */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------ ambient particle field */
  const grid = Object.assign(document.createElement('div'), { className: 'grid-bg' });
  const cv = Object.assign(document.createElement('canvas'), { id: 'fx' });
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(grid);
  document.body.prepend(cv);
  const ctx = cv.getContext('2d');
  const mouse = { x: -9999, y: -9999 };
  let w = 0, h = 0, dpr = 1, pts = [], running = true;

  const resize = () => {
    w = innerWidth; h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(w < 700 ? 34 : 84, (w * h) / 17000));
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.28, vy: (Math.random() - 0.5) * 0.28,
      r: Math.random() * 1.4 + 0.5, hue: Math.random() < 0.25 ? 'r' : 'b',
    }));
    if (reduce) draw();
  };

  const LINK = 135;
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!reduce) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = w + 20; else if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20; else if (p.y > h + 20) p.y = -20;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 22000) { const f = (1 - d2 / 22000) * 0.9; p.x += (dx / Math.sqrt(d2 + 1)) * f; p.y += (dy / Math.sqrt(d2 + 1)) * f; }
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fillStyle = p.hue === 'r' ? 'rgba(255,70,100,.85)' : 'rgba(160,175,255,.8)';
      ctx.fill();
      for (let j = i + 1; j < pts.length; j++) {
        const q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
        if (d < LINK * LINK) {
          ctx.strokeStyle = `rgba(130,150,255,${(1 - Math.sqrt(d) / LINK) * 0.28})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
    }
    // soft link from the pointer to nearby nodes
    if (mouse.x > 0) {
      for (const p of pts) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d = dx * dx + dy * dy;
        if (d < 24000) {
          ctx.strokeStyle = `rgba(71,227,212,${(1 - d / 24000) * 0.5})`;
          ctx.beginPath(); ctx.moveTo(mouse.x, mouse.y); ctx.lineTo(p.x, p.y); ctx.stroke();
        }
      }
    }
  }
  const loop = () => { if (running) draw(); requestAnimationFrame(loop); };
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; });
  resize();
  if (!reduce) loop();

  /* ------------------------------------------------------------------ HUD */
  const hud = document.createElement('div');
  hud.className = 'hud';
  hud.setAttribute('aria-hidden', 'true');
  hud.innerHTML = '<span><i></i>Nocturne Lab <b>// signal live</b></span><span class="hud__bar"><span></span></span><span><b data-clock>--:--:--</b> &nbsp;·&nbsp; scroll <b data-pct>000</b>%</span>';
  document.body.append(hud);
  const clock = $('[data-clock]', hud), pct = $('[data-pct]', hud), bar = $('.hud__bar span', hud);
  const tick = () => { clock.textContent = new Date().toLocaleTimeString('en-GB'); };
  tick(); setInterval(tick, 1000);
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    pct.textContent = String(Math.round(p * 100)).padStart(3, '0');
    bar.style.transform = `scaleX(${p})`;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const hs = $('[data-hscroll]');
  if (hs && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => root.classList.toggle('hide-hud', e.isIntersecting), { threshold: 0.02 }).observe(hs);
  }

  /* ------------------------------------------------------ hero extras */
  const stage = $('.hero__stage');
  let readout = null;
  if (stage) {
    stage.prepend(Object.assign(document.createElement('div'), { className: 'hero__ring' }));
    stage.insertAdjacentHTML('beforeend', '<div class="hero__readout hero__readout--l">Signal <b>live</b><br>Nocturne Lab / 01</div><div class="hero__readout hero__readout--r">X <b data-x>0000</b> · Y <b data-y>0000</b><br>Frame <b data-f>0001</b></div>');
    readout = { x: $('[data-x]', stage), y: $('[data-y]', stage), f: $('[data-f]', stage) };
    let f = 1;
    setInterval(() => { if (readout.f) readout.f.textContent = String(++f).padStart(4, '0'); }, 400);
  }

  /* ------------------------------------------------ cursor + spotlight */
  let dot, ring;
  if (fine) {
    dot = Object.assign(document.createElement('div'), { className: 'cursor-dot' });
    ring = Object.assign(document.createElement('div'), { className: 'cursor-ring' });
    document.body.append(dot, ring);
    root.classList.add('has-cursor');
  }
  let rx = 0, ry = 0, cx = 0, cy = 0;
  const follow = () => {
    rx += (cx - rx) * 0.18; ry += (cy - ry) * 0.18;
    if (ring) ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    requestAnimationFrame(follow);
  };
  if (fine) follow();

  const HOT = 'a, button, [data-open-signup], .gitem, .ecard, input, label';
  document.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (fine) {
      cx = e.clientX; cy = e.clientY;
      dot.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      ring.classList.toggle('is-hot', !!e.target.closest?.(HOT));
    }
    if (readout) {
      readout.x.textContent = String(Math.round(e.clientX)).padStart(4, '0');
      readout.y.textContent = String(Math.round(e.clientY)).padStart(4, '0');
    }
    const t = e.target.closest?.('.ecard, .ccard, .pillar');
    if (t) {
      const r = t.getBoundingClientRect();
      t.style.setProperty('--gx', `${e.clientX - r.left}px`);
      t.style.setProperty('--gy', `${e.clientY - r.top}px`);
    }
    const fr = e.target.closest?.('.reel__frame');
    if (fr && !reduce) {
      const r = fr.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      fr.style.transform = `perspective(800px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg) scale(1.02)`;
    }
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const fr = e.target.closest?.('.reel__frame');
    if (fr && !fr.contains(e.relatedTarget)) fr.style.transform = '';
  });
  document.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

  /* ---------------------------------------------------- magnetic buttons */
  if (fine && !reduce) {
    document.addEventListener('pointermove', (e) => {
      $$('.btn.is-mag').forEach((b) => { if (!b.contains(e.target)) { b.style.transform = ''; b.classList.remove('is-mag'); } });
      const b = e.target.closest?.('.btn');
      if (!b) return;
      const r = b.getBoundingClientRect();
      b.classList.add('is-mag');
      b.style.transform = `translate(${(e.clientX - (r.left + r.width / 2)) * 0.18}px, ${(e.clientY - (r.top + r.height / 2)) * 0.28}px)`;
    }, { passive: true });
  }

  /* --------------------------------------------------- scramble reveal */
  const GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>[]_';
  function scramble(el, dur) {
    const nodes = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue.trim()) nodes.push({ n, orig: n.nodeValue });
    if (!nodes.length) return;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      for (const { n, orig } of nodes) {
        n.nodeValue = [...orig].map((c, i) => (/\s/.test(c) || i / orig.length < p ? c : GL[(Math.random() * GL.length) | 0])).join('');
      }
      if (p < 1) requestAnimationFrame(step); else nodes.forEach(({ n, orig }) => { n.nodeValue = orig; });
    };
    requestAnimationFrame(step);
  }
  if (!reduce && 'IntersectionObserver' in window) {
    const seen = new WeakSet();
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting || seen.has(en.target)) return;
      seen.add(en.target); io.unobserve(en.target);
      scramble(en.target, en.target.matches('.kicker, .mono') ? 650 : 750);
    }), { threshold: 0.6 });
    const scan = () => $$('.kicker, .mono:not(.hero__readout), .phead h1, .signup h2, .hpanel--intro h2, .about__tag, .reels__head h2').forEach((el) => { if (!seen.has(el)) io.observe(el); });
    // run after the loader so the effect is seen
    const start = () => setTimeout(scan, 80);
    if (root.classList.contains('is-loading')) {
      const mo = new MutationObserver(() => { if (!root.classList.contains('is-loading')) { mo.disconnect(); start(); } });
      mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    } else start();
  }
})();
