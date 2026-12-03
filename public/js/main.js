/* NOCTURNE LAB — site behaviour (vanilla JS, no dependencies) */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const page = document.body.dataset.page || '';
  const EMAIL = 'connect@nocturnelab.com';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch { /* private mode */ } },
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 12h17M14 5l7 7-7 7"/></svg>';

  /* ------------------------------------------------------------------ layout */
  const LINKS = [
    ['home', '/', 'Home'],
    ['about', '/about', 'About'],
    ['events', '/events', 'Events'],
    ['contact', '/contact', 'Contact'],
  ];

  function injectLayout() {
    const sprite = document.createElement('div');
    sprite.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><symbol id="nl-star" viewBox="0 0 100 100"><path fill="currentColor" d="M50 0C52 30 70 48 100 50 70 52 52 70 50 100 48 70 30 52 0 50 30 48 48 30 50 0Z"/></symbol></svg>`;
    document.body.prepend(sprite.firstChild);

    const header = document.createElement('header');
    header.className = 'nav';
    header.id = 'nav';
    header.innerHTML = `
      <a class="nav__logo" href="/" aria-label="Nocturne Lab — home"><img src="/assets/logo/nocturne-black.webp" alt="Nocturne Lab" height="22" width="118"></a>
      <nav class="nav__links" id="navlinks" aria-label="Primary">
        ${LINKS.map(([k, href, label]) => `<a href="${href}"${k === page ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
      </nav>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="navlinks"><span></span><span></span><span class="sr-only">Menu</span></button>`;
    const main = $('main');
    main.before(header);

    const footer = document.createElement('footer');
    footer.className = 'footer';
    footer.innerHTML = `
      <img class="footer__word" src="/assets/logo/nocturne-white.webp" alt="Nocturne Lab">
      <div class="footer__grid">
        <div>
          <p class="footer__blurb">Independent event organizer curating unconventional art and pioneering music at unique locations and venues.</p>
        </div>
        <div><h4>Explore</h4><ul>${LINKS.map(([, href, label]) => `<li><a href="${href}">${label}</a></li>`).join('')}</ul></div>
        <div><h4>Reach us</h4><ul><li><a class="footer__mail" href="mailto:${EMAIL}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg><span>${EMAIL.replace("@", '<span class="at">@</span>')}</span></a></li><li><a class="footer__mail" href="https://www.instagram.com/nocturnelab.in" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor"/></svg><span><span class="at">@</span>nocturnelab.in</span></a></li></ul></div>
        <div><h4>Stay close</h4><ul><li><button class="btn btn--paper" type="button" data-open-signup>Sign up for updates</button></li></ul></div>
      </div>
      <div class="footer__bottom"><span>© ${new Date().getFullYear()} Nocturne Lab</span><span>nocturnelab.in</span><span>Music · Art · People</span></div>`;
    main.after(footer);

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'signup-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'signup-modal-title');
    modal.innerHTML = `
      <div class="modal__panel">
        <button class="modal__close" type="button" aria-label="Close" data-close-modal>&times;</button>
        <h2 class="display" id="signup-modal-title">Sign up for updates</h2>
        <p class="modal__sub">Get updates for upcoming events, ticket drops and season updates.</p>
        <div data-signup-mount="modal"></div>
      </div>`;
    document.body.append(modal);

    // page wipe
    const wipe = document.createElement('div');
    wipe.className = 'wipe';
    wipe.setAttribute('aria-hidden', 'true');
    document.body.append(wipe);

    // text fallbacks if a logo file is missing
    $$('img[src*="/assets/logo/"]').forEach((img) => img.addEventListener('error', () => {
      const t = document.createElement('span');
      t.className = img.classList.contains('footer__word') ? 'display footer__word' : 'nav__logo-text';
      t.textContent = 'NOCTURNE LAB';
      if (img.classList.contains('footer__word')) t.style.fontSize = '13vw';
      img.replaceWith(t);
    }, { once: true }));
  }

  /* -------------------------------------------------------------------- nav */
  function initNav() {
    const nav = $('#nav');
    const toggle = $('.menu-toggle', nav);
    // transparent at the top; white over the homepage video; frosted once content scrolls underneath
    const hero = $('.hero__bg') ? $('.hero') : null;
    const paint = () => {
      const limit = hero ? hero.offsetHeight - nav.offsetHeight : 8;
      // only the homepage bar is see-through (over its video); every other page keeps a solid white bar
      const solid = !hero || scrollY > limit;
      nav.classList.toggle('is-solid', solid);
      nav.classList.toggle('on-dark', !!hero && !solid);
    };
    addEventListener('scroll', paint, { passive: true });
    addEventListener('resize', paint);
    paint();
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a, [data-open-signup]')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
    matchMedia('(min-width: 861px)').addEventListener('change', (m) => { if (m.matches) setOpen(false); });
  }

  /* ----------------------------------------------------------- page wipe */
  function initWipe(skipArrival) {
    const wipe = $('.wipe');
    const reset = () => {
      wipe.classList.add('no-anim');
      wipe.classList.remove('is-in', 'is-out');
      void wipe.offsetWidth;
      wipe.classList.remove('no-anim');
    };

    if (store.get('nl_wipe') && !skipArrival) {
      wipe.classList.add('no-anim', 'is-in');
      root.classList.remove('is-covered');
      void wipe.offsetWidth;
      wipe.classList.remove('no-anim');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        wipe.classList.remove('is-in');
        wipe.classList.add('is-out');
        setTimeout(reset, 650);
      }));
    }
    store.del('nl_wipe');

    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin) return;
      if (u.pathname === location.pathname) {
        if (!u.hash) { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }
        return;
      }
      e.preventDefault();
      store.set('nl_wipe', '1');
      if (reduce) { location.href = u.href; return; }
      wipe.classList.add('is-in');
      setTimeout(() => { location.href = u.href; }, 540);
    });

    addEventListener('pageshow', (e) => { if (e.persisted) reset(); });
  }

  /* ---------------------------------------------------------------- loader */
  function runLoader() {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'loader';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-label', 'Loading Nocturne Lab');
      el.innerHTML = `
        <div class="loader__bg"></div>
        <div class="loader__frame"><img class="loader__logo" src="/assets/logo/nocturne-black.webp" alt="Nocturne Lab" decoding="async"><b></b><b></b><b></b><b></b></div>
        <div class="loader__bar"></div>`;
      document.body.append(el);
      root.classList.remove('is-covered');

      let finished = false;
      const anims = [];
      const done = () => {
        if (finished) return;
        finished = true;
        anims.forEach((a) => { try { a.cancel(); } catch { /* noop */ } });
        removeEventListener('keydown', onKey);
        el.remove();
        root.classList.remove('is-loading');
        store.set('nl_seen', '1');
        resolve();
      };
      const onKey = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') done(); };
      addEventListener('keydown', onKey);

      const logo = $('.loader__logo', el);
      logo.addEventListener('error', () => { logo.replaceWith(Object.assign(document.createElement('div'), { className: 'display', textContent: 'NOCTURNE', style: 'font-size:12vw' })); });

      if (reduce) { setTimeout(done, 700); return; }

      const T = 2600;
      const play = () => {
        if (finished) return;
        // white screen: the chrome wordmark grows from small to its full size, holds, then the screen fades away.
        // (The black screen is only used when moving between pages.) Only transform/opacity are animated.
        const bg = $('.loader__bg', el), frame = $('.loader__frame', el);
        // where must the logo land? exactly on the homepage logo (same centre, same width)
        let dx = 0, dy = 0, end = 1;
        const hero = $('.hero__logo');
        if (hero && scrollY < 5) {
          prepareTagline(); // settle the text below first, so the hero logo is already at its final spot
          const holder = hero.closest('[data-reveal]');
          if (holder) { holder.style.transition = 'none'; holder.classList.add('is-in'); }
          // layout offsets ignore the logo's tilt and float animation
          const centre = (node) => {
            let x = node.offsetWidth / 2, y = node.offsetHeight / 2;
            for (let n = node; n; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
            return { x, y };
          };
          const to = centre(hero), from = centre(frame);
          if (hero.offsetWidth && frame.offsetWidth) { dx = to.x - from.x; dy = to.y - from.y; end = hero.offsetWidth / frame.offsetWidth; }
        }
        const at = (x, y, k) => `translate(${x}px, ${y}px) scale(${k}) rotate(-2deg)`;
        const zoom = frame.animate([
          { offset: 0, opacity: 0, transform: at(0, 0, 0.1), easing: 'cubic-bezier(.16,.8,.2,1)' },
          { offset: 0.08, opacity: 1, transform: at(0, 0, 0.14), easing: 'cubic-bezier(.45,0,.2,1)' },
          { offset: 0.7, opacity: 1, transform: at(dx, dy, end) },
          { offset: 0.86, opacity: 1, transform: at(dx, dy, end) },
          { offset: 1, opacity: 0, transform: at(dx, dy, end) },
        ], { duration: T, fill: 'both' });
        const wh = bg.animate([{ opacity: 1 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }], { duration: T, fill: 'both' });
        anims.push(zoom, wh);
        zoom.finished.then(done).catch(() => {});
      };
      // decode the image first so the opening frames don't stutter
      if (logo.decode) logo.decode().then(play, play); else play();
    });
  }

  /* ---------------------------------------------------------------- reveal */
  function initReveal() {
    const els = $$('[data-reveal]');
    if (!('IntersectionObserver' in window) || reduce) { els.forEach((e) => e.classList.add('is-in')); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach((e) => io.observe(e));
  }

  /* hero tagline: words rise in line by line */
  /* homepage (desktop): size the tagline so its letters are exactly as tall as the description + buttons on the right */
  function matchTagline() {
    const tag = $('.hero__tag');
    if (!tag) return;
    const bottom = tag.parentElement, right = bottom.lastElementChild, text = $('.hero__text', right);
    tag.style.fontSize = ''; tag.style.marginBottom = '';
    if (matchMedia('(max-width: 860px)').matches || !text) return;
    const ts = getComputedStyle(text);
    // blank space above the first line of capitals in the description
    const lead = (parseFloat(ts.lineHeight) - parseFloat(ts.fontSize) * 0.7) / 2;
    // three lines of capitals measure about 2.47 x the font size
    let size = (right.offsetHeight - lead) / 2.47;
    const column = parseFloat(getComputedStyle(bottom).gridTemplateColumns) || bottom.clientWidth / 2;
    size = Math.min(size, column / 11);
    tag.style.fontSize = size.toFixed(2) + 'px';
    tag.style.marginBottom = '-0.09em';
  }
  let tagTimer;
  addEventListener('resize', () => { clearTimeout(tagTimer); tagTimer = setTimeout(matchTagline, 150); });

  function prepareTagline() {
    const el = $('.hero__tag, .about__tag');
    if (!el || el.dataset.prepared || reduce) return;
    el.dataset.prepared = '1';
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.trim()) nodes.push(n);
    const words = [];
    nodes.forEach((n) => {
      const frag = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.append(p); return; }
        const s = document.createElement('span');
        s.className = 'tw'; s.textContent = p; words.push(s);
        // punctuation that touches the previous word (e.g. the comma after "music") must never wrap onto its own line
        if (!frag.firstChild && n.previousSibling && n.previousSibling.nodeType === 1 && !/^\s/.test(n.nodeValue)) s.dataset.glue = '1';
        frag.append(s);
      });
      n.replaceWith(frag);
    });
    words.filter((s) => s.dataset.glue).forEach((s) => {
      const prev = s.previousSibling;
      if (!prev) return;
      const g = document.createElement('span');
      g.className = 'tg';
      s.parentNode.insertBefore(g, prev);
      g.append(prev, s);
    });
    if (el.classList.contains('hero__tag')) {
      matchTagline();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(matchTagline);
    }
  }

  function initTagline() {
    const el = $('.hero__tag, .about__tag');
    if (!el || el.classList.contains('is-split')) return;
    if (reduce) { el.classList.add('is-split'); return; }
    prepareTagline();
    let line = -1, top = null;
    $$('.tw', el).forEach((s) => {
      const t = s.offsetTop;
      if (top === null || Math.abs(t - top) > 6) { line++; top = t; }
      s.style.setProperty('--l', line);
    });
    // word order for the homepage stacking animation (the comma arrives together with its word)
    let word = -1;
    $$('.tw', el).forEach((s) => { if (!s.dataset.glue) word++; s.style.setProperty('--i', word); });
    void el.offsetWidth;
    el.classList.add('is-split');
    if (el.classList.contains('about__tag')) setTimeout(rectFit, 60);
  }

  /* about copy: words start spread apart and slide into place, one sentence after another */
  function initCopyAnim() {
    const box = $('.about__copy');
    if (!box) return;
    if (reduce || !('IntersectionObserver' in window)) return;
    let s = 0, g = 0;
    $$('p', box).forEach((p) => {
      const text = p.textContent.trim().replace(/\s+/g, ' ');
      p.textContent = '';
      (text.match(/[^.!?:]+[.!?:]?\s*/g) || [text]).forEach((sent) => {
        const words = sent.trim().split(' ');
        const wrap = document.createElement('span');
        wrap.className = 'cs';
        words.forEach((w, i) => {
          const sp = document.createElement('span');
          sp.className = 'cw'; sp.textContent = w;
          sp.style.setProperty('--i', i); sp.style.setProperty('--n', words.length); sp.style.setProperty('--s', s);
          sp.style.setProperty('--g', g++);
          wrap.append(sp, document.createTextNode(' '));
        });
        p.append(wrap);
        s++;
      });
    });
    box.classList.add('has-cw');
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { box.classList.add('cw-in'); io.disconnect(); } }, { threshold: 0.25 }).observe(box);
  }

  /* Rectangular text blocks: for each element, pick the tiny size / letter-spacing tweak whose lines fill the
     width best, then justify it (last line too), so it forms a clean rectangle without stretched gaps. */
  const fitters = [];
  function fitText(els, wordSel, minScore = 0.82, kMin = 0.85, kMax = 1.2, strict = false) {
    const lineFills = (p) => {
      const words = $$(wordSel, p);
      if (!words.length) return null;
      const left = p.offsetLeft, w = p.offsetWidth, lines = [];
      words.forEach((el) => {
        const top = Math.round(el.offsetTop / 4);
        const right = (el.offsetLeft + el.offsetWidth - left) / w;
        const l = lines[lines.length - 1];
        if (l && l.top === top) l.right = Math.max(l.right, right); else lines.push({ top, right });
      });
      return lines.map((l) => l.right);
    };
    const run = () => {
      els.forEach((p) => {
        p.style.fontSize = ''; p.style.letterSpacing = ''; p.style.textAlignLast = 'left'; p.style.textAlign = 'left';
        const base = parseFloat(getComputedStyle(p).fontSize);
        let best = null;
        search:
        for (let k = kMin; k <= kMax; k += 0.01) {
          for (const ls of [0, 0.01, -0.01, 0.02]) {
            p.style.fontSize = (base * k).toFixed(2) + 'px';
            p.style.letterSpacing = ls + 'em';
            const f = lineFills(p);
            if (!f) continue;
            const score = Math.min(...f);
            if (f.every((x) => x <= 1.001) && (best === null || score > best.score + 1e-6 || (Math.abs(score - best.score) < 1e-6 && Math.abs(k - 1) < Math.abs(best.k - 1)))) best = { k, ls, score };
            if (best && best.score >= 0.95) break search;
          }
        }
        p.style.textAlign = '';
        if (best) {
          p.style.fontSize = (base * best.k).toFixed(2) + 'px';
          p.style.letterSpacing = best.ls + 'em';
          p.style.textAlignLast = best.score >= minScore ? 'justify' : 'left';
          if (strict && best.score < minScore) p.style.textAlign = 'left';
        } else { p.style.fontSize = ''; p.style.letterSpacing = ''; }
      });
    };
    run();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run);
    fitters.push(run);
  }
  let fitTimer;
  addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => fitters.forEach((f) => f()), 150); });
  /* About page: find the text-block width at which the tagline and both paragraphs all fill their lines almost
     completely, then justify them, so the three blocks together form one clean rectangle.
     Word widths are measured once; every width / size / spacing candidate is then scored with plain arithmetic
     (greedy line wrapping), so the search costs a few milliseconds instead of thousands of page layouts. */
  function rectFit() {
    const grid = $('.about'), tag = $('.about__tag'), box = $('.about__copy');
    if (!grid || !tag || !box) return;
    // phones use the stylesheet's plain text (no fitting); tablets get the simpler fitting
    const isPhone = () => matchMedia('(max-width: 560px)').matches;
    if (!isPhone() && matchMedia('(max-width: 860px)').matches) { fitText([tag], '.tw', 0.8, 0.75, 1.35, true); fitText($$('p', box), '.cw'); return; }
    const defs = [{ el: tag, sel: '.tw', kMin: 0.8, kMax: 1.25, lsMax: 0.08 }, ...$$('p', box).map((el) => ({ el, sel: '.cw', kMin: 0.85, kMax: 1.2, lsMax: 0.04 }))];
    const lsList = (max) => { const out = []; for (let v = -0.02; v <= max + 1e-9; v += 0.005) out.push(Math.round(v * 1000) / 1000); return out; };

    const measure = () => {
      // one clean layout pass: natural widths of every word (or glued word+punctuation group)
      grid.style.gridTemplateColumns = '';
      defs.forEach((d) => { const p = d.el; p.style.fontSize = ''; p.style.letterSpacing = ''; p.style.textAlign = 'left'; p.style.textAlignLast = 'left'; });
      defs.forEach((d) => {
        const p = d.el;
        d.base = parseFloat(getComputedStyle(p).fontSize);
        const seen = new Set(), units = [];
        $$(d.sel, p).forEach((w) => {
          const u = w.closest('.tg') || w;
          if (seen.has(u)) return;
          seen.add(u);
          units.push({ w: u.offsetWidth, n: u.textContent.length });
        });
        d.units = units;
        // width of a real space: the gap between neighbouring words on one (left-aligned) line
        const gaps = [];
        const ws = $$(d.sel, p);
        for (let i = 1; i < ws.length; i++) {
          const a = ws[i - 1], b = ws[i];
          if (a.offsetTop === b.offsetTop && b.offsetLeft > a.offsetLeft) gaps.push(b.offsetLeft - (a.offsetLeft + a.offsetWidth));
        }
        gaps.sort((x, y) => x - y);
        d.space = gaps.length ? Math.max(2, gaps[gaps.length >> 1]) : 0.28 * d.base;
      });
    };

    // score = fill of the emptiest line (1 = every line completely full); null if a word is wider than the block
    const score = (d, W, k, ls) => {
      const sp = k * (d.space + ls * d.base);
      const lim = W * 0.985; // safety margin: measured widths are rounded to whole pixels
      let line = 0, minFill = 1, lines = 0;
      for (let i = 0; i < d.units.length; i++) {
        const u = d.units[i], w = k * (u.w + ls * d.base * u.n);
        if (w > lim) return null;
        if (line === 0) line = w;
        else if (line + sp + w <= lim) line += sp + w;
        else { minFill = Math.min(minFill, line / W); line = w; lines++; }
      }
      minFill = Math.min(minFill, line / W);
      return minFill;
    };
    const bestFor = (d, W) => {
      let best = null;
      for (let k = d.kMin; k <= d.kMax + 1e-9; k += 0.01) {
        for (const ls of d.lsList || (d.lsList = lsList(d.lsMax))) {
          const s = score(d, W, k, ls);
          if (s === null) continue;
          if (best === null || s > best.s + 1e-6 || (Math.abs(s - best.s) < 1e-6 && Math.abs(k - 1) < Math.abs(best.k - 1))) best = { k, ls, s };
        }
      }
      return best;
    };

    const run = () => {
      if (isPhone()) {
        // drop anything set for a wider screen, so the stylesheet decides the phone layout
        grid.style.gridTemplateColumns = '';
        defs.forEach(({ el }) => { el.style.fontSize = ''; el.style.letterSpacing = ''; el.style.textAlign = ''; el.style.textAlignLast = ''; });
        return;
      }
      if (matchMedia('(max-width: 860px)').matches) { grid.style.gridTemplateColumns = ''; return; }
      measure();
      const cs = getComputedStyle(grid);
      const avail = grid.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      let top = null;
      for (let W = Math.min(avail, 980); W >= 600; W -= 10) {
        const picks = defs.map((d) => bestFor(d, W));
        if (picks.some((p) => !p)) continue;
        const total = Math.min(...picks.map((p) => p.s));
        if (top === null || total > top.total + 0.003) top = { W, total, picks };
      }
      if (!top) return;
      grid.style.gridTemplateColumns = 'minmax(0, ' + Math.round(top.W) + 'px)';
      defs.forEach((d, i) => {
        const p = d.el, pick = top.picks[i];
        p.style.fontSize = (d.base * pick.k).toFixed(2) + 'px';
        p.style.letterSpacing = pick.ls + 'em';
        p.style.textAlign = ''; p.style.textAlignLast = 'justify';
      });
      // the browser can wrap a hair earlier than the arithmetic predicted: if a block ends in a stubby last line,
      // tighten its letter-spacing a little until the real layout agrees with the plan
      defs.forEach((d, i) => {
        const p = d.el, pick = top.picks[i];
        const lastFill = () => {
          const ws = $$(d.sel, p), last = ws[ws.length - 1];
          const first = ws.find((w) => w.offsetTop === last.offsetTop);
          return (last.offsetLeft + last.offsetWidth - first.offsetLeft) / p.offsetWidth;
        };
        let ls = pick.ls, tries = 0;
        while (lastFill() < 0.45 && tries++ < 10) { ls -= 0.01; p.style.letterSpacing = ls + 'em'; }
      });
      // safety: if the real layout disagrees (a line overflows), fall back to plain left-aligned text
      defs.forEach((d) => {
        const p = d.el;
        const wr = $$(d.sel, p).some((w) => w.offsetLeft + w.offsetWidth - p.offsetLeft > p.offsetWidth + 1);
        if (wr) { p.style.fontSize = ''; p.style.letterSpacing = ''; p.style.textAlign = 'left'; p.style.textAlignLast = 'left'; }
      });
    };
    // measure only once the web fonts are in, otherwise the widths are those of the fallback font
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
    fitters.push(run);
  }

  function fitCopy() {
    const box = $('.about__copy');
    if (!box || $('.about__tag')) return; // rectFit() fits the tagline and paragraphs together
    fitText($$('p', box), '.cw');
  }

  /* ----------------------------------------------------------- lazy video */
  let vio = null;
  function lazyVideos(scope = document) {
    const vids = $$('video[data-src]', scope);
    if (reduce || !('IntersectionObserver' in window)) return; // poster only
    vio = vio || new IntersectionObserver((entries) => entries.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting) {
        if (!v.getAttribute('src')) { v.src = v.dataset.src; v.load(); }
        v.play().catch(() => {});
      } else v.pause();
    }), { rootMargin: '300px' });
    vids.forEach((v) => vio.observe(v));
  }

  /* ----------------------------------------------------------------- hero */
  function initHero() {
    const stage = $('.hero__stage');
    if (!stage || reduce || !matchMedia('(hover: hover)').matches) return;
    const hero = $('.hero');
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      stage.style.setProperty('--mx', `${x * 26}px`);
      stage.style.setProperty('--my', `${y * 18}px`);
    });
    hero.addEventListener('pointerleave', () => { stage.style.setProperty('--mx', '0px'); stage.style.setProperty('--my', '0px'); });
  }

  /* -------------------------------------------------------------- marquees */
  function initMarquees() {
    $$('[data-marquee]').forEach((m) => {
      const words = m.dataset.marquee.split('|');
      const item = `<span class="marquee__item">${words.map((w) => `${esc(w)}<i class="marquee__sep" aria-hidden="true">//</i>`).join('')}</span>`;
      m.innerHTML = `<div class="marquee__track" aria-hidden="true">${item.repeat(6)}</div><span class="sr-only">${esc(words.join(', '))}</span>`;
    });
  }

  /* --------------------------------------------------------------- events */
  const fmtDate = (d) => {
    if (!d) return 'Date TBA';
    const dt = new Date(`${d}T00:00:00`);
    return Number.isNaN(+dt) ? 'Date TBA' : dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
  };
  const pad2 = (n) => String(n).padStart(2, '0');
  const poster = (id) => `/assets/poster/${esc(id)}.jpg`;
  const vsrc = (id) => `/assets/video/${esc(id)}.mp4`;

  async function loadEvents() {
    try {
      const r = await fetch('/data/events.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch { return []; }
  }

  function eventAction(ev, light) {
    return ev.ticketUrl
      ? `<a class="btn btn--red" href="${esc(ev.ticketUrl)}" target="_blank" rel="noopener">Tickets ${ARROW}</a>`
      : `<button class="btn ${light ? 'btn--paper' : 'btn--red'}" type="button" data-open-signup>Notify me ${ARROW}</button>`;
  }

  function eventCard(ev, i) {
    return `
      <article class="ecard">
        <div class="ecard__media"><video muted loop playsinline preload="none" poster="${poster(ev.media)}" data-src="${vsrc(ev.media)}" aria-hidden="true"></video></div>
        <div class="ecard__top"><span class="ecard__no">${pad2(i + 1)}</span><span class="pill">${esc(fmtDate(ev.date))}</span></div>
        <div>
          <h3 class="ecard__title display">${esc(ev.title)}</h3>
          <div class="ecard__meta"><span>${esc(ev.type)}</span><span>${esc([ev.venue, ev.city].filter(Boolean).join(' · '))}</span></div>
          <div class="ecard__actions">${eventAction(ev, true)}</div>
        </div>
      </article>`;
  }

  function eventRow(ev, i) {
    return `
      <article class="erow" data-reveal>
        <span class="erow__no">${pad2(i + 1)}</span>
        <h2 class="erow__title display">${esc(ev.title)}</h2>
        <div class="erow__meta erow__meta--venue">${esc(ev.type)}<br>${esc([ev.venue, ev.city].filter(Boolean).join(' · '))}</div>
        <div class="erow__meta"><span class="pill${ev.date ? '' : ' pill--line'}">${esc(fmtDate(ev.date))}</span></div>
        <div class="erow__go"><div class="erow__thumb"><img src="${poster(ev.media)}" alt="" loading="lazy"></div>${eventAction(ev, true)}</div>
      </article>`;
  }

  /* homepage "Upcoming events": a row of poster cards moved with the arrow buttons (or by swiping).
     Until real events are added to events.json it shows clearly-marked "to be announced" cards. */
  const TBA = Array.from({ length: 1 }, () => ({ tba: true, venue: 'Venue - TBA', date: null }));
  function upCard(ev) {
    // poster image or clip when the event has one; otherwise a "To be announced" text tile
    const media = ev.poster
      ? `<img src="${esc(ev.poster)}" alt="" loading="lazy">`
      : ev.media
        ? `<video muted loop playsinline preload="none" poster="${poster(ev.media)}" data-src="${vsrc(ev.media)}" aria-hidden="true"></video>`
        : '<h3 class="upcard__tba">Don\u2019t miss the next one.</h3>';
    const action = ev.ticketUrl
      ? `<a class="upcard__btn" href="${esc(ev.ticketUrl)}" target="_blank" rel="noopener">Tickets</a>`
      : '<button class="upcard__btn" type="button" data-open-signup>Notify me</button>';
    return `
      <article class="upcard">
        <div class="upcard__media">${media}</div>
        <p class="upcard__date">${esc([fmtDate(ev.date), ev.series].filter(Boolean).join(' · '))}</p>
        <div class="upcard__row">
          <div>
            ${ev.tba ? '' : `<h3 class="upcard__title">${esc(ev.title)}</h3>`}
            <p class="upcard__venue">${esc([ev.venue, ev.city].filter(Boolean).join(', '))}</p>
          </div>
          ${action}
        </div>
      </article>`;
  }
  function initUpcoming(events) {
    const track = $('[data-up-track]');
    if (!track) return;
    // placeholders until real events exist: one per category on the events page, a single one on the homepage
    const cats = track.dataset.upCategories;
    const all = events.length ? events : (cats ? cats.split('|').map((series) => ({ ...TBA[0], series })) : TBA);
    const prev = $('[data-up-prev]'), next = $('[data-up-next]');
    const sync = () => {
      prev.parentElement.hidden = track.scrollWidth <= track.clientWidth + 4; // no arrows when there is nothing to scroll
      prev.disabled = track.scrollLeft < 4;
      next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 4;
    };
    const render = (cat) => {
      const list = cat === 'all' ? all : all.filter((ev) => String(ev.series || '').toLowerCase() === cat);
      track.innerHTML = list.length ? list.map(upCard).join('') : '<p class="upcoming__empty">Nothing announced here yet.</p>';
      track.scrollLeft = 0;
      lazyVideos(track);
      sync();
    };
    const filters = $$('[data-up-filter]');
    filters.forEach((btn) => btn.addEventListener('click', () => {
      filters.forEach((o) => o.setAttribute('aria-pressed', String(o === btn)));
      render(btn.dataset.upFilter);
    }));
    const go = (dir) => {
      const card = track.firstElementChild;
      const step = card.offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0);
      track.scrollBy({ left: dir * step, behavior: reduce ? 'auto' : 'smooth' });
    };
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    track.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    render('all');
  }

  /* scroll animation (all pages): as text comes into view its words slide in from the right and stack into place,
     one word after another. Off for reduced motion. */
  function initScrollFx() {
    if (reduce || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('ws-in');
      io.unobserve(en.target);
    }), { threshold: 0.35, rootMargin: '0px 0px -6% 0px' });
    $$('.upcoming__kicker,.upcoming__head h1, .upcoming__head h2, .upcoming__all, .cta-band h2, .signup .kicker, .signup h2, .signup__sub, .phead .kicker, .phead h1:not(.phead__logo), .phead__lead, .contact-frame .kicker, .contact-frame h1, .contact-frame .lead, .ccard h3, .ccard p, .ahero__kicker, .ahero__big, .ahero__serif').forEach((el) => {
      el.removeAttribute('data-reveal'); // replaces the old fade-up on these lines
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue.trim()) nodes.push(n);
      let i = 0;
      nodes.forEach((n) => {
        const frag = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement('span');
          w.className = 'wd'; w.textContent = part; w.style.setProperty('--i', i++);
          frag.append(w);
        });
        n.replaceWith(frag);
      });
      el.classList.add('ws');
      io.observe(el);
    });
  }

  async function initEvents() {
    const track = $('[data-events-track]');
    const list = $('[data-events-list]');
    if (!track && !list && !$('[data-up-track]')) return;
    const events = await loadEvents();
    initUpcoming(events);
    if (track && !events.length) { lazyVideos(track); }
    if (track && events.length) {
      const end = $('.hpanel--end', track);
      end.insertAdjacentHTML('beforebegin', events.map(eventCard).join(''));
      lazyVideos(track);
    }
    if (list) {
      list.innerHTML = events.length ? events.map(eventRow).join('') : '';
      initReveal();
    }
    return events.length;
  }

  /* ----------------------------------------------- horizontal scroll section */
  function initHScroll() {
    const wrap = $('[data-hscroll]');
    if (!wrap) return;
    const sticky = $('.hscroll__sticky', wrap);
    const track = $('.hscroll__track', wrap);
    const bar = $('.hscroll__bar span', wrap);
    const mq = matchMedia('(min-width: 861px) and (hover: hover) and (prefers-reduced-motion: no-preference)');
    let max = 0, on = false, target = 0, current = 0, raf = 0;

    const intro = $('.hpanel--intro', track);
    const apply = () => {
      track.style.transform = `translate3d(${-current}px,0,0)`;
      // the "Upcoming events" title stays put while everything else slides past it
      if (intro) intro.style.transform = `translate3d(${current}px,0,0)`;
      bar.style.transform = `scaleX(${max ? current / max : 0})`;
    };
    const readTarget = () => {
      const scrollable = wrap.offsetHeight - innerHeight;
      const p = scrollable > 0 ? Math.min(1, Math.max(0, -wrap.getBoundingClientRect().top / scrollable)) : 0;
      target = p * max;
    };
    const tick = () => {
      current += (target - current) * 0.14;
      if (Math.abs(target - current) < 0.4) current = target;
      apply();
      raf = current === target ? 0 : requestAnimationFrame(tick);
    };
    const onScroll = () => { if (!on) return; readTarget(); if (!raf) raf = requestAnimationFrame(tick); };
    const measure = () => {
      if (!mq.matches) {
        on = false; wrap.classList.remove('is-pinned'); wrap.style.height = ''; track.style.transform = ''; if (intro) intro.style.transform = '';
        return;
      }
      on = true; wrap.classList.add('is-pinned');
      max = Math.max(0, track.offsetWidth - sticky.clientWidth);
      wrap.style.height = `${max + innerHeight}px`;
      readTarget(); current = target; apply();
    };

    // --- other ways to move the strip: arrows, horizontal trackpad swipe, mouse drag ---
    const panels = () => $$('.hpanel, .ecard', track);
    const go = (dir) => {
      if (!on) { track.scrollBy({ left: dir * Math.min(track.clientWidth * 0.8, 480), behavior: 'smooth' }); return; }
      const padL = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      const stops = panels().map((p) => Math.min(max, Math.max(0, p.offsetLeft - padL)));
      const to = dir > 0 ? (stops.find((t) => t > target + 6) ?? max) : ([...stops].reverse().find((t) => t < target - 6) ?? 0);
      scrollTo({ top: wrap.offsetTop + to, behavior: 'smooth' });
    };
    $('[data-h-prev]', wrap)?.addEventListener('click', () => go(-1));
    $('[data-h-next]', wrap)?.addEventListener('click', () => go(1));

    sticky.addEventListener('wheel', (e) => {
      if (!on || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      scrollBy({ top: e.deltaX, behavior: 'instant' });
    }, { passive: false });

    let drag = null;
    sticky.addEventListener('pointerdown', (e) => {
      if (!on || e.pointerType !== 'mouse' || e.button || e.target.closest('a, button, input')) return;
      drag = { x: e.clientX, y: scrollY, moved: false };
      sticky.setPointerCapture(e.pointerId);
    });
    sticky.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) < 4) return;
      drag.moved = true;
      sticky.classList.add('is-drag');
      scrollTo({ top: drag.y - dx * 1.3, behavior: 'instant' });
    });
    const endDrag = () => { drag = null; sticky.classList.remove('is-drag'); };
    sticky.addEventListener('pointerup', endDrag);
    sticky.addEventListener('pointercancel', endDrag);

    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', measure);
    addEventListener('load', measure);
    mq.addEventListener('change', measure);
    document.fonts?.ready.then(measure);
    new ResizeObserver(measure).observe(track);
    measure();
  }

  /* ----------------------------------------------------- signup form + modal */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function validate(d) {
    const e = {};
    if ((d.full_name || '').trim().length < 2) e.full_name = 'Please enter your full name.';
    const phone = (d.phone || '').trim();
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15 || !/^[+\d\s()\-.]+$/.test(phone)) e.phone = 'Please enter a valid contact number.';
    if (!EMAIL_RE.test((d.email || '').trim())) e.email = 'Please enter a valid email address.';
    return e;
  }

  const LOCAL_KEY = 'nl_local_subscribers';
  function saveLocal(d) {
    try {
      const rows = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
      const email = d.email.trim().toLowerCase();
      if (!rows.some((r) => r.email === email)) rows.push({ timestamp: new Date().toISOString(), full_name: d.full_name.trim(), phone: d.phone.trim(), email });
      localStorage.setItem(LOCAL_KEY, JSON.stringify(rows));
    } catch { /* storage unavailable */ }
  }

  let formSeq = 0;
  function formHTML() {
    const id = `f${++formSeq}`;
    const field = (name, label, attrs) => `
      <div class="field" data-field="${name}">
        <label for="${id}-${name}">${label}</label>
        <input id="${id}-${name}" name="${name}" ${attrs} aria-describedby="${id}-${name}-err">
        <p class="err" id="${id}-${name}-err" data-err="${name}"></p>
      </div>`;
    return `
      <form class="form" novalidate data-signup-form>
        ${field('full_name', 'Full name', 'type="text" autocomplete="name" required maxlength="100"')}
        ${field('phone', 'Contact number', 'type="tel" inputmode="tel" autocomplete="tel" required maxlength="24"')}
        ${field('email', 'Email', 'type="email" autocomplete="email" required maxlength="160"')}
        <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="form__submit" type="submit">Submit</button>
        <p class="form__status" role="status" aria-live="polite" data-status></p>
        <p class="form__note">We only use your details to send updates about Nocturne Lab events.</p>
      </form>`;
  }

  function showErrors(form, errs) {
    $$('.field', form).forEach((f) => {
      const k = f.dataset.field;
      const msg = errs[k] || '';
      f.classList.toggle('has-error', !!msg);
      $('[data-err]', f).textContent = msg;
      $('input', f).setAttribute('aria-invalid', msg ? 'true' : 'false');
    });
    const first = Object.keys(errs)[0];
    if (first) $(`[name="${first}"]`, form)?.focus();
  }

  function showDone(form) {
    const done = document.createElement('div');
    done.className = 'form-done';
    done.setAttribute('role', 'status');
    done.innerHTML = '<h3 class="display">You\'re on the list.</h3><p>Thanks — we\'ll be in touch with upcoming events, ticket drops and season updates.</p>';
    form.replaceWith(done);
    done.setAttribute('tabindex', '-1');
    done.focus({ preventScroll: true });
  }

  async function submitForm(form) {
    const data = Object.fromEntries(new FormData(form));
    const errs = validate(data);
    showErrors(form, errs);
    if (Object.keys(errs).length) return;
    const btn = $('.form__submit', form);
    const status = $('[data-status]', form);
    status.textContent = '';
    btn.disabled = true;
    btn.textContent = 'Sending…';
    try {
      // Static hosting: sign-ups go straight to a Google Sheet via an Apps Script web app (see google-apps-script/).
      // The response is opaque (no-cors), so success means "the request left the browser".
      const endpoint = (window.NL_CONFIG && window.NL_CONFIG.signupEndpoint) || '';
      if (endpoint) {
        await fetch(endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(data) });
        showDone(form);
        return;
      }
      const res = await fetch(((window.NL_CONFIG && window.NL_CONFIG.apiBase) || '') + '/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (res.status === 400) { const j = await res.json().catch(() => ({})); showErrors(form, j.errors || {}); return; }
      if (res.status === 429) { status.textContent = 'Too many attempts. Please try again in a minute.'; return; }
      if (res.status === 404 || res.status === 405) { saveLocal(data); showDone(form); return; } // static preview, no backend
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      showDone(form);
    } catch {
      status.textContent = `Something went wrong. Please try again, or email ${EMAIL}.`;
    } finally {
      if (form.isConnected) { btn.disabled = false; btn.textContent = 'Submit'; }
    }
  }

  let lastFocus = null;
  function initSignup() {
    $$('[data-signup-mount]').forEach((m) => { m.innerHTML = formHTML(); });
    document.addEventListener('submit', (e) => {
      const form = e.target.closest('[data-signup-form]');
      if (!form) return;
      e.preventDefault();
      submitForm(form);
    });

    const modal = $('#signup-modal');
    const panel = $('.modal__panel', modal);
    const open = () => {
      lastFocus = document.activeElement;
      modal.classList.add('is-open');
      document.body.classList.add('modal-open');
      setTimeout(() => $('input', panel)?.focus(), 60);
    };
    const close = () => {
      modal.classList.remove('is-open');
      document.body.classList.remove('modal-open');
      lastFocus?.focus?.();
    };
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-signup]')) { e.preventDefault(); open(); }
      else if (e.target.closest('[data-close-modal]') || e.target === modal) close();
    });
    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const f = $$('button, input:not(.hp), a[href]', panel).filter((n) => !n.disabled);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* --------------------------------------------------------- about reels / gallery */
  async function loadMedia() {
    try { const r = await fetch('/data/media.json'); return r.ok ? await r.json() : []; } catch { return []; }
  }

  async function initReels() {
    const grid = $('[data-reels]');
    if (!grid) return;
    const media = await loadMedia();
    grid.innerHTML = media.map((m, i) => `
      <figure class="reel" data-reveal style="--d:${(i % 3) * 0.08}s">
        <div class="reel__frame"><video muted loop playsinline preload="none" poster="${poster(m.id)}" data-src="${vsrc(m.id)}" aria-label="${esc(m.caption)}"></video></div>
        <figcaption class="reel__cap"><span>${pad2(i + 1)}</span><span>${esc(m.short || m.caption)}</span></figcaption>
      </figure>`).join('');
    lazyVideos(grid);
    initReveal();
  }

  async function initGallery() {
    const wrap = $('[data-gallery]');
    if (!wrap) return;
    const media = await loadMedia();
    const byId = Object.fromEntries(media.map((m) => [m.id, m]));
    const logos = {
      chrome: { kind: 'img', src: '/assets/logo/nocturne-chrome.webp', caption: 'Nocturne — chrome wordmark', cls: 'on-cream', ar: '4 / 3' },
      circle: { kind: 'img', src: '/assets/logo/nocturne-circle.webp', caption: 'Nocturne — circle mark', cls: 'on-paper', ar: '1 / 1' },
      white: { kind: 'img', src: '/assets/logo/nocturne-white.webp', caption: 'Nocturne — wordmark', cls: '', ar: '16 / 9' },
      black: { kind: 'img', src: '/assets/logo/nocturne-black.webp', caption: 'Nocturne — wordmark', cls: 'on-red', ar: '16 / 9' },
    };
    const order = ['clip-06', 'chrome', 'clip-01', 'clip-02', 'circle', 'clip-03', 'clip-04', 'white', 'black'];
    const items = order.map((k) => (byId[k] ? { kind: 'video', id: k, caption: byId[k].caption } : logos[k])).filter(Boolean);

    wrap.innerHTML = items.map((it, i) => it.kind === 'video'
      ? `<button class="gitem" type="button" data-i="${i}" data-reveal><div class="gitem__media"><video muted loop playsinline preload="none" poster="${poster(it.id)}" data-src="${vsrc(it.id)}" aria-hidden="true"></video></div><span class="gitem__cap"><span>${pad2(i + 1)}</span><span>${esc(it.caption)}</span></span></button>`
      : `<button class="gitem gitem--logo ${it.cls}" type="button" data-i="${i}" data-reveal><div class="gitem__media" style="--ar:${it.ar}"><img src="${it.src}" alt="${esc(it.caption)}" loading="lazy"></div><span class="gitem__cap"><span>${pad2(i + 1)}</span><span>${esc(it.caption)}</span></span></button>`).join('');
    lazyVideos(wrap);
    initReveal();

    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Media viewer');
    lb.innerHTML = '<button class="lightbox__close" type="button" aria-label="Close">&times;</button><button class="lightbox__prev" type="button" aria-label="Previous">&larr;</button><button class="lightbox__next" type="button" aria-label="Next">&rarr;</button><div class="lightbox__stage"></div><p class="lightbox__cap"></p>';
    document.body.append(lb);
    const stage = $('.lightbox__stage', lb);
    let idx = 0, opener = null;
    const show = (i) => {
      idx = (i + items.length) % items.length;
      const it = items[idx];
      stage.innerHTML = it.kind === 'video'
        ? `<video src="${vsrc(it.id)}" poster="${poster(it.id)}" controls autoplay loop playsinline></video>`
        : `<img src="${it.src}" alt="${esc(it.caption)}">`;
      $('.lightbox__cap', lb).textContent = `${pad2(idx + 1)} / ${pad2(items.length)} — ${it.caption}`;
    };
    const close = () => { lb.classList.remove('is-open'); stage.innerHTML = ''; document.body.style.overflow = ''; opener?.focus(); };
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('.gitem');
      if (!b) return;
      opener = b; show(+b.dataset.i); lb.classList.add('is-open'); document.body.style.overflow = 'hidden';
      $('.lightbox__close', lb).focus();
    });
    lb.addEventListener('click', (e) => {
      if (e.target === lb || e.target.closest('.lightbox__close')) close();
      else if (e.target.closest('.lightbox__prev')) show(idx - 1);
      else if (e.target.closest('.lightbox__next')) show(idx + 1);
    });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* ------------------------------------------------------------------ boot */
  injectLayout();
  initNav();
  initSignup();
  initMarquees();
  initHero();

  const showLoader = root.classList.contains('is-loading');
  initWipe(showLoader);

  const afterReady = () => {
    root.classList.remove('is-covered');
    root.classList.add('is-ready');
    initReveal();
    initTagline();
  };
  (showLoader ? runLoader() : Promise.resolve()).then(afterReady);

  function initStrip() {
    const s = $('[data-strip]');
    if (!s) return;
    const ids = s.dataset.strip.split('|');
    const tile = (id, dup) => `<div class="strip__item"><video muted loop playsinline preload="none" poster="${poster(id)}" data-src="${vsrc(id)}" aria-hidden="true"${dup ? ' tabindex="-1"' : ''}></video></div>`;
    s.innerHTML = `<div class="strip__track">${ids.map((i) => tile(i)).join('')}${ids.map((i) => tile(i, true)).join('')}</div>`;
    lazyVideos(s);
  }
  // hero background video: hold on the still frame for people who prefer reduced motion
  const heroVideo = $('.hero__bg video');
  if (heroVideo) {
    if (reduce) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
    else heroVideo.play().catch(() => {});
  }
  initStrip();
  initCopyAnim();
  fitCopy();
  initEvents().then((n) => { if (!n) $('[data-hscroll]')?.classList.add('is-empty'); initHScroll(); initScrollFx(); });
  initReels();
  initGallery();
})();

/* hover text scramble: letters glitch through random glyphs when the mouse moves onto links, buttons and mono labels.
   Only real mouse movement triggers it, so a click or a page load with the pointer already resting on a tab does not. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>[]_#%';
  // only the top bar tabs + Sign up, the hero buttons (Upcoming events / Get updates) and the footer Explore + Reach us links
  const SEL = '.nav__links a, .hero .btn, .footer__grid > div:nth-child(2) a, .footer__grid > div:nth-child(3) a, .upcoming__all, .upcoming__filters button[aria-pressed="false"]';
  const run = new WeakMap();
  const nodesOf = (el) => {
    const out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.trim() && !n.parentElement.closest('[aria-hidden="true"]')) out.push({ n, orig: n.nodeValue });
    return out;
  };
  const glitch = (el) => {
    if (run.has(el)) return;
    const nodes = nodesOf(el);
    if (!nodes.length) return;
    run.set(el, 1);
    const t0 = performance.now(), D = 500;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / D);
      for (const { n, orig } of nodes) {
        n.nodeValue = [...orig].map((c, i) => (/\s/.test(c) || i / orig.length < p ? c : GL[(Math.random() * GL.length) | 0])).join('');
      }
      if (p < 1) requestAnimationFrame(step);
      else { nodes.forEach(({ n, orig }) => { n.nodeValue = orig; }); run.delete(el); }
    };
    requestAnimationFrame(step);
  };
  let cur = null, lx = null, ly = null;
  document.addEventListener('mousemove', (e) => {
    // a real move changes the pointer position; the browser's own re-check after a click / page load does not
    const moved = lx !== null ? (e.clientX !== lx || e.clientY !== ly) : !!(e.movementX || e.movementY);
    lx = e.clientX; ly = e.clientY;
    const el = e.target.closest?.(SEL) || null;
    if (el === cur) return;
    cur = el;
    if (el && moved) glitch(el);
  }, { passive: true });
  document.addEventListener('mouseleave', () => { cur = null; });
})();
