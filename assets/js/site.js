(function () {
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var hdr = document.querySelector('header');

  // ---- mobile menu ----
  var btn = document.querySelector('.menu-btn');
  if (btn) btn.addEventListener('click', function () {
    var open = hdr.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  $$('#menu a').forEach(function (a) { a.addEventListener('click', function () {
    hdr.classList.remove('open'); if (btn) btn.setAttribute('aria-expanded', 'false');
  }); });
  function headerState(y) { hdr.classList.toggle('scrolled', y > 10); }
  window.addEventListener('scroll', function () { headerState(scrollY); }, { passive: true });

  // ---- contact form: send through send-enquiry.php (cPanel); without PHP, open an email draft ----
  var f = document.getElementById('ao-enquiry');
  if (f) {
    var TO = 'satish@nsitglobal.com';
    var started = f.querySelector('[name="started"]'); if (started) started.value = Date.now();
    var btn = f.querySelector('button[type="submit"]'), note = document.getElementById('ao-note');
    var showSent = function (tag, msg) {
      document.getElementById('ao-sent-tag').textContent = tag;
      document.getElementById('ao-sent-msg').textContent = msg;
      document.getElementById('ao-form').hidden = true;
      document.getElementById('ao-sent').hidden = false;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    var draft = function (get) {
      var body = 'Name: ' + get('name') + '\nCompany: ' + get('company') + '\nEmail: ' + get('email') +
                 '\nPhone: ' + get('phone') + '\nSolution area: ' + get('solution') + '\n\n' + get('requirement');
      location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent('Enquiry: ' + get('solution') + ' — ' + get('name')) +
                      '&body=' + encodeURIComponent(body);
      showSent('Enquiry ready', 'Your email app should have opened with your enquiry. Press send there and our team will get back to you.');
    };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var d = new FormData(f), get = function (k) { return (d.get(k) || '').toString().trim(); };
      var label = btn.innerHTML; btn.disabled = true; btn.textContent = 'Sending…';
      var done = function () { btn.disabled = false; btn.innerHTML = label; };
      fetch(f.getAttribute('action'), { method: 'POST', body: d, headers: { 'Accept': 'application/json' } })
        .then(function (r) {
          var ct = r.headers.get('content-type') || '';
          if (ct.indexOf('application/json') < 0) throw new Error('no-php');   // e.g. static hosting: PHP not run
          return r.json().then(function (j) { return { status: r.status, j: j }; });
        })
        .then(function (res) {
          done();
          if (res.j && res.j.ok) { f.reset(); if (started) started.value = Date.now(); showSent('Enquiry sent', 'Thank you — your enquiry has been sent. Our team will get back to you soon.'); }
          else { note.textContent = (res.j && res.j.message) || 'Sorry, something went wrong. Please try again.'; note.classList.add('err'); }
        })
        .catch(function () { done(); draft(get); });
    });
    document.getElementById('ao-reset').addEventListener('click', function () {
      f.reset(); if (started) started.value = Date.now();
      note.textContent = 'We usually reply within one working day.'; note.classList.remove('err');
      document.getElementById('ao-sent').hidden = true; document.getElementById('ao-form').hidden = false;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  }

  // ---- without GSAP: plain fade-in so nothing stays hidden ----
  if (!window.gsap || !window.ScrollTrigger) {
    $$('.reveal').forEach(function (e) { e.classList.add('in'); });
    return;
  }
  document.documentElement.classList.add('gsap');
  $$('.reveal').forEach(function (e) { e.classList.add('in'); });
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);
  var desktop = window.matchMedia('(min-width: 1025px)').matches;
  var S = function (trigger, start, end, extra) {         // scrubbed ScrollTrigger: animation follows the scroll bar
    var o = { trigger: trigger, start: start || 'top 92%', end: end || 'top 55%', scrub: 0.6 };
    for (var k in extra || {}) o[k] = extra[k];
    return o;
  };

  // ---- smooth, gliding scroll ----
  var smoother = null;
  if (window.ScrollSmoother && document.getElementById('smooth-wrapper')) {
    smoother = ScrollSmoother.create({
      wrapper: '#smooth-wrapper', content: '#smooth-content',
      smooth: 1.35, effects: desktop, smoothTouch: false, normalizeScroll: false, ignoreMobileResize: true,
      onUpdate: function (self) { headerState(self.scrollTop()); }
    });
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'); if (id.length < 2) return;
        var t = document.querySelector(id); if (!t) return;
        e.preventDefault(); smoother.scrollTo(t, true, 'top 96px'); history.replaceState(null, '', id);
      });
    });
    if (location.hash && document.querySelector(location.hash))
      window.addEventListener('load', function () { smoother.scrollTo(location.hash, false, 'top 96px'); });
  }

  // =====================================================================
  // CHAPTER SCENES — full-screen line drawings, redrawn live for every scroll position
  // =====================================================================
  var wide = window.matchMedia('(min-width: 961px)').matches;
  var SLOTS = {
    switch: [[0.09, 0.31], [0.31, 0.54], [0.54, 0.77], [0.77, 1]],
    office: [[0.09, 0.31], [0.31, 0.51], [0.51, 0.73], [0.73, 1]],
    rack: [0, 1, 2, 3, 4, 5, 6].map(function (n) { return [0.08 + n * 0.115, 0.08 + (n + 1) * 0.115]; })
  };
  if (window.AxScenes) $$('.seqs').forEach(function (sec, idx) {
    var name = sec.getAttribute('data-scene'), scene = AxScenes[name];
    var cv = sec.querySelector('.seq-cv'), g = cv.getContext('2d'), r = new AxScenes.Renderer(g);
    var hud = sec.querySelector('.seq-n'), st = { t: 0 }, dirty = true, W = 0, H = 0, dpr = 1, live = idx === 0;
    var fit = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true;
    };
    var render = function () {
      if (!dirty || !live || !W) return; dirty = false;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      var x0 = W > 1600 ? 0.38 : 0.3, rc = W > 960 ? [W * x0, 0, W * (1 - x0), H * 0.95] : [0, H * 0.06, W, H * (name === 'office' ? 0.5 : 0.52)];
      var sc = Math.min(rc[2] / 1200, rc[3] / 900);
      g.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (rc[0] + (rc[2] - 1200 * sc) / 2), dpr * (rc[1] + (rc[3] - 900 * sc) / 2));
      g.lineJoin = 'round'; g.lineCap = 'round';
      scene(r, st.t);
      if (hud) hud.textContent = ('00' + Math.round(st.t * 240)).slice(-3);
    };
    fit(); render();
    window.addEventListener('resize', function () { fit(); });
    gsap.ticker.add(render);

    var len = +sec.getAttribute(wide ? 'data-len' : 'data-mlen');
    var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
      trigger: sec, start: wide ? 'top 96px' : 'top 76px', end: '+=' + len, pin: true, scrub: wide ? 0.6 : 0.4, anticipatePin: 1 } });
    tl.to(st, { t: 1, duration: 1, onUpdate: function () { dirty = true; } }, 0)
      .to(sec.querySelector('.seq-prog i'), { scaleX: 1, duration: 1 }, 0)
      .to(sec.querySelector('.seq-intro'), { autoAlpha: 0, y: -60, duration: 0.06 }, 0.02);
    var caps = $$('.seq-cap', sec), slots = SLOTS[name];
    caps.forEach(function (c, k) {
      var s = slots[k];
      tl.fromTo(c, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.03 }, Math.max(0.07, s[0] - 0.01));
      if (k < caps.length - 1) tl.to(c, { autoAlpha: 0, y: -40, duration: 0.03 }, s[1] - 0.02);
    });
    // only draw while the chapter is on screen (created after the pin, so it includes the pinned distance)
    ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: function () { return tl.scrollTrigger.end + sec.offsetHeight; },
      onToggle: function (self) { live = self.isActive; dirty = true; } });
    if (idx === 0) gsap.from(cv, { opacity: 0, x: 80, duration: 1.4, ease: 'power3.out', delay: 0.1 });
  });

  // ---- header: highlight the chapter on screen ----
  var navLinks = $$('#menu > a, #menu .dd > a');
  $$('.chap').forEach(function (ch) {
    ScrollTrigger.create({ trigger: ch, start: 'top 50%', end: 'bottom 50%', onToggle: function (self) {
      if (!self.isActive) return;
      navLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + ch.id); });
    } });
  });

  // =====================================================================
  // HOMEPAGE — solution frames slide sideways while pinned
  // =====================================================================
  var hz = document.querySelector('.hz');
  if (hz && desktop) {
    var track = hz.querySelector('.hz-track'), panels = $$('.hz-panel', hz), cur = hz.querySelector('.hz-cur');
    var dist = function () { return track.scrollWidth - window.innerWidth + 64; };
    var tl = gsap.timeline({ scrollTrigger: { trigger: hz, start: 'top top', end: function () { return '+=' + dist(); },
      scrub: 0.8, pin: true, anticipatePin: 1, invalidateOnRefresh: true,
      onUpdate: function (self) { var n = Math.min(7, Math.round(self.progress * 7) + 1); cur.textContent = (n < 10 ? '0' : '') + n; } } });
    tl.to(track, { x: function () { return -dist(); }, ease: 'none' }, 0)
      .to(hz.querySelector('.hz-bar i'), { scaleX: 1, ease: 'none' }, 0);
    panels.forEach(function (p) {
      var img = p.querySelector('.hz-img img');
      if (img) gsap.fromTo(img, { scale: 1.25, xPercent: -8 }, { scale: 1, xPercent: 8, ease: 'none',
        scrollTrigger: { trigger: p, containerAnimation: tl, start: 'left right', end: 'right left', scrub: true } });
      gsap.from(p.querySelector('.hz-txt'), { y: 60, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: p, containerAnimation: tl, start: 'left 90%', end: 'left 45%', scrub: true } });
    });
  } else if (hz) {
    $$('.hz-panel', hz).forEach(function (p) { gsap.from(p, { y: 80, opacity: 0, ease: 'none', scrollTrigger: S(p) }); });
  }

  // =====================================================================
  // TEXT — statements light up word by word, headings rise line by line
  // =====================================================================
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
    $$('.statement:not(.skew), .mv-t').forEach(function (el) {
      SplitText.create(el, { type: 'words', autoSplit: true, onSplit: function (self) {
        return gsap.fromTo(self.words, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none',
          scrollTrigger: S(el, 'top 85%', 'bottom 50%') });
      } });
    });
    // slanted, blurred lines straighten out as they scroll in
    $$('.statement.skew').forEach(function (el) {
      SplitText.create(el, { type: 'lines', autoSplit: true, linesClass: 'line', onSplit: function (self) {
        return gsap.fromTo(self.lines, { skewX: -28, rotate: -2, yPercent: 60, opacity: 0.12, filter: 'blur(6px)' },
          { skewX: 0, rotate: 0, yPercent: 0, opacity: 1, filter: 'blur(0px)', stagger: 0.15, ease: 'none',
            scrollTrigger: S(el, 'top 88%', 'bottom 55%') });
      } });
    });
    // line masks clip at the line box; with tight line-height that cuts off descenders (g, p, y)
    // give each mask room below the text, and take the same space back so line spacing is unchanged
    function roomy(self) { (self.masks || []).forEach(function (m) { m.style.paddingBottom = '0.22em'; m.style.marginBottom = '-0.22em'; }); }
    $$('.h2x, .big').forEach(function (el) {
      if (el.closest('.hero2') || el.closest('#home .seqs')) return;
      var inPh = !!el.closest('.phero'), inSeq = el.closest('.seqs');
      SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: function (self) {
        roomy(self);
        if (inSeq) return gsap.from(self.lines, { yPercent: 125, duration: 1.1, stagger: 0.12, ease: 'power4.out',
          scrollTrigger: { trigger: inSeq, start: 'top 75%', toggleActions: 'play none none reverse' } });
        return inPh
          ? gsap.from(self.lines, { yPercent: 125, duration: 1.1, stagger: 0.12, ease: 'power4.out', delay: 0.1 })
          : gsap.from(self.lines, { yPercent: 125, stagger: 0.15, ease: 'none', scrollTrigger: S(el, 'top 95%', 'top 62%') });
      } });
    });
    var big = document.querySelector('#home .seqs .big');
    if (big) SplitText.create(big, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: function (self) {
      roomy(self);
      return gsap.from(self.lines, { yPercent: 125, duration: 1.1, stagger: 0.12, ease: 'power4.out', delay: 0.15 });
    } });
    ScrollTrigger.refresh();
  });

  // =====================================================================
  // BLOCKS — groups rise one after another as you scroll; single blocks follow the scroll
  // =====================================================================
  var groups = $$('.steps, .serve-grid, .values, .why-grid, .facts, .brands, .cinfo, .sheet-index, .ticks').filter(function (g) { return !g.closest('.hz'); });
  groups.forEach(function (g) {
    gsap.from(g.children, { y: 70, opacity: 0, stagger: 0.25, ease: 'none', scrollTrigger: S(g, 'top 95%', 'bottom 75%') });
  });
  $$('.reveal').forEach(function (el) {
    if (groups.some(function (g) { return g.contains(el) || el.contains(g); }) || el.closest('.hz')) return;
    gsap.from(el, { y: 70, opacity: 0, ease: 'none', scrollTrigger: S(el) });
  });

  // photos open up from a smaller crop and drift inside their frame
  $$('.ph').forEach(function (ph) {
    if (ph.closest('.hz') || ph.closest('.solb')) return;
    gsap.fromTo(ph, { clipPath: 'inset(16% 12% 16% 12% round 10px)' }, { clipPath: 'inset(0% 0% 0% 0% round 10px)', ease: 'none',
      scrollTrigger: S(ph, 'top 98%', 'top 45%') });
  });

  // dark "why" band: background settles, panel slides in
  $$('.why').forEach(function (w) {
    var bg = w.querySelector('.why-bg');
    if (bg) gsap.fromTo(bg, { scale: 1.35 }, { scale: 1, ease: 'none', scrollTrigger: S(w, 'top bottom', 'bottom top') });
  });

  // partner logo rows move with the scroll, in opposite directions
  $$('.partners2 .track').forEach(function (t, i) {
    var rev = i % 2 === 1;
    gsap.fromTo(t, { xPercent: rev ? -30 : 0 }, { xPercent: rev ? 0 : -30, ease: 'none',
      scrollTrigger: S(t.closest('.partners2'), 'top bottom', 'bottom top') });
  });

  // numbers count with the scroll
  $$('.facts strong').forEach(function (el) {
    var m = el.textContent.trim().match(/^(\d+)(.*)$/); if (!m) return;
    var end = parseInt(m[1], 10), suffix = m[2], pad = m[1].length, start = end > 1000 ? end - 30 : 0, o = { v: start };
    var fmt = function (v) { var s = String(Math.round(v)); while (s.length < pad) s = '0' + s; return s + suffix; };
    el.textContent = fmt(start);
    gsap.to(o, { v: end, ease: 'none', onUpdate: function () { el.textContent = fmt(o.v); }, scrollTrigger: S(el, 'top 95%', 'top 55%') });
  });

  // closing call to action grows into place
  $$('.cta2-in').forEach(function (c) {
    gsap.from(c, { scale: 0.9, opacity: 0, y: 60, ease: 'none', scrollTrigger: S(c, 'top 100%', 'top 60%') });
  });

  // solutions page: each block's photo and text slide in from opposite sides
  $$('.solb').forEach(function (b) {
    var flip = b.classList.contains('flip');
    var im = b.querySelector('.solph img');   // one calm effect: the photo drifts inside its frame
    if (im) gsap.fromTo(im, { yPercent: -5, scale: 1.12 }, { yPercent: 5, scale: 1.12, ease: 'none', scrollTrigger: S(b, 'top bottom', 'bottom top') });
    gsap.from(b.querySelector('.solb-txt'), { xPercent: flip ? -8 : 8, ease: 'none', scrollTrigger: S(b, 'top bottom', 'top 35%') });
  });

  // =====================================================================
  // JEWAR-STYLE PIECES
  // =====================================================================
  // orange band of solution names slides with the scroll
  $$('.band-track').forEach(function (t) {
    gsap.fromTo(t, { xPercent: 0 }, { xPercent: -33.333, ease: 'none', scrollTrigger: S(t.closest('.band'), 'top bottom', 'bottom top') });
  });
  // giant SOLUTIONS word stays put while photos float past it at different speeds
  $$('.float').forEach(function (f) {
    var word = f.querySelector('.float-word');
    ScrollTrigger.create({ trigger: f, start: wide ? 'top 96px' : 'top 76px', end: function () { return 'bottom ' + (word.offsetHeight + (wide ? 96 : 76)) + 'px'; },
      pin: word, pinSpacing: false, invalidateOnRefresh: true });
    gsap.fromTo(word.querySelector('span'), { scale: 1.15, opacity: 0.35 }, { scale: 0.9, opacity: 1, ease: 'none', scrollTrigger: S(f, 'top bottom', 'bottom bottom') });
    $$('.flc', f).forEach(function (c) {
      var sp = +c.getAttribute('data-f') || 1;
      gsap.fromTo(c, { y: 160 * sp }, { y: -160 * sp, ease: 'none', scrollTrigger: S(c, 'top bottom', 'bottom top') });
      gsap.fromTo(c.querySelector('img'), { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: S(c, 'top bottom', 'bottom top') });
      gsap.from(c.querySelector('.ftag'), { xPercent: -30, opacity: 0, ease: 'none', scrollTrigger: S(c, 'top 85%', 'top 55%') });
    });
  });
  // WHY AOINEXA: huge word shrinks into place while pinned
  $$('.bigword').forEach(function (b) {
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: b, start: wide ? 'top 96px' : 'top 76px', end: '+=' + (wide ? 900 : 600), pin: true, scrub: 0.6, anticipatePin: 1 } })
      .fromTo(b.querySelector('.bw-t'), { scale: 2.6, letterSpacing: '0.04em' }, { scale: 1, letterSpacing: '-0.06em', duration: 1 }, 0)
      .fromTo(b.querySelector('.bw-k'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3 }, 0.6);
  });
  // closing line rises word by word
  $$('.bigcta-t').forEach(function (el) {
    SplitText.create(el, { type: 'words', autoSplit: true, onSplit: function (self) {
      return gsap.from(self.words, { yPercent: 80, opacity: 0, rotate: 4, stagger: 0.08, ease: 'none', scrollTrigger: S(el, 'top 92%', 'top 50%') });
    } });
  });
  $$('.circ').forEach(function (c) { gsap.from(c, { scale: 0.4, rotate: -90, opacity: 0, ease: 'none', scrollTrigger: S(c, 'top 98%', 'top 70%') }); });
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  // photos further down load later and change the page height: re-measure the pinned chapters when they do
  var rt = 0;
  $$('img').forEach(function (img) {
    if (img.complete) return;
    img.addEventListener('load', function () { clearTimeout(rt); rt = setTimeout(function () { ScrollTrigger.refresh(); }, 200); });
  });
})();
