(function () {
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var hdr = document.querySelector('header');

  // ---- mobile menu ----
  var btn = document.querySelector('.menu-btn');
  if (btn) btn.addEventListener('click', function () {
    var open = hdr.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  function headerState(y) { hdr.classList.toggle('scrolled', y > 10); }
  window.addEventListener('scroll', function () { headerState(scrollY); }, { passive: true });

  // ---- contact form -> email draft ----
  var f = document.getElementById('ao-enquiry');
  if (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var d = new FormData(f), get = function (k) { return (d.get(k) || '').toString().trim(); };
      var body = 'Name: ' + get('name') + '\nCompany: ' + get('company') + '\nEmail: ' + get('email') +
                 '\nPhone: ' + get('phone') + '\nSolution area: ' + get('solution') + '\n\n' + get('requirement');
      location.href = 'mailto:aoinexa@gmail.com?subject=' + encodeURIComponent('Enquiry: ' + get('solution') + ' — ' + get('name')) +
                      '&body=' + encodeURIComponent(body);
      document.getElementById('ao-form').hidden = true;
      document.getElementById('ao-sent').hidden = false;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
    document.getElementById('ao-reset').addEventListener('click', function () {
      f.reset(); document.getElementById('ao-sent').hidden = true; document.getElementById('ao-form').hidden = false;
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
  // HOMEPAGE HERO — pinned; scrolling scrubs an image sequence like video
  // =====================================================================
  var hero = document.querySelector('.seqhero');
  if (hero) {
    var stage = hero.querySelector('.seq-stage'), cv = hero.querySelector('.seq-cv'), ctx = cv.getContext('2d');
    var N = +stage.getAttribute('data-frames'), imgs = [], hud = hero.querySelector('.seq-n');
    var seq = { f: 0 }, shown = -1;
    var src = function (i) { return 'assets/seq/f' + ('00' + i).slice(-3) + '.webp'; };
    var fit = function () {
      var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); shown = -1; draw();
    };
    var draw = function () {
      var i = Math.round(seq.f), j = i;
      while (j > 0 && !(imgs[j] && imgs[j].complete && imgs[j].naturalWidth)) j--;      // nearest loaded frame
      var im = imgs[j]; if (!im || !im.naturalWidth || j === shown) return;
      var s = Math.min(cv.width / im.naturalWidth, cv.height / im.naturalHeight);
      var w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
      shown = j; if (hud) hud.textContent = ('00' + j).slice(-3);
      if (!hero.classList.contains('seq-ready')) hero.classList.add('seq-ready');
    };
    // frame 0 first, then every frame in the background
    imgs[0] = new Image(); imgs[0].onload = function () { fit(); }; imgs[0].src = src(0);
    for (var i = 1; i < N; i++) { imgs[i] = new Image(); imgs[i].decoding = 'async'; imgs[i].onload = draw; imgs[i].src = src(i); }
    window.addEventListener('resize', fit);

    var wide = window.matchMedia('(min-width: 961px)').matches;
    var caps = $$('.seq-cap', hero);
    // entrance
    gsap.from(stage, { opacity: 0, x: 60, duration: 1.4, ease: 'power3.out', delay: 0.1 });
    gsap.from('.seqhero .hero2-foot', { opacity: 0, y: 30, duration: 1, ease: 'power3.out', delay: 0.5 });
    if (wide) {
      var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: {
        trigger: hero, start: 'top 96px', end: '+=' + (N * 32), pin: true, scrub: 0.5, anticipatePin: 1 } });
      tl.to(seq, { f: N - 1, duration: 1, onUpdate: draw }, 0)
        .to(hero.querySelector('.seq-prog i'), { scaleX: 1, duration: 1 }, 0)
        .to('.seqhero .hero2-in', { opacity: 0, y: -60, duration: 0.08 }, 0.02);
      var slots = [[0.1, 0.3], [0.32, 0.53], [0.55, 0.76], [0.78, 1]];
      caps.forEach(function (c, k) {
        var s = slots[k];
        tl.fromTo(c, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 0.05 }, s[0]);
        if (k < caps.length - 1) tl.to(c, { autoAlpha: 0, y: -50, duration: 0.05 }, s[1] - 0.05);
      });
    } else {
      gsap.to(seq, { f: N - 1, ease: 'none', onUpdate: draw,
        scrollTrigger: { trigger: stage, start: 'top 75%', end: 'bottom 15%', scrub: 0.4 } });
      caps.forEach(function (c) { gsap.from(c, { opacity: 0, y: 40, ease: 'none', scrollTrigger: S(c, 'top 95%', 'top 70%') }); });
    }
  }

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
    $$('.statement, .mv-t').forEach(function (el) {
      SplitText.create(el, { type: 'words', autoSplit: true, onSplit: function (self) {
        return gsap.fromTo(self.words, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: 'none',
          scrollTrigger: S(el, 'top 85%', 'bottom 50%') });
      } });
    });
    $$('.h2x, .big').forEach(function (el) {
      if (el.closest('.hero2')) return;
      var inPh = !!el.closest('.phero');
      SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: function (self) {
        return inPh
          ? gsap.from(self.lines, { yPercent: 110, duration: 1.1, stagger: 0.12, ease: 'power4.out', delay: 0.1 })
          : gsap.from(self.lines, { yPercent: 110, stagger: 0.15, ease: 'none', scrollTrigger: S(el, 'top 95%', 'top 62%') });
      } });
    });
    var big = document.querySelector('.hero2 .big');
    if (big) SplitText.create(big, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: function (self) {
      return gsap.from(self.lines, { yPercent: 110, duration: 1.1, stagger: 0.12, ease: 'power4.out', delay: 0.15 });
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
    if (ph.closest('.hz')) return;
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
    gsap.from(b.querySelector('.fig'), { xPercent: flip ? 12 : -12, ease: 'none', scrollTrigger: S(b, 'top bottom', 'top 35%') });
    gsap.from(b.querySelector('.solb-txt'), { xPercent: flip ? -8 : 8, ease: 'none', scrollTrigger: S(b, 'top bottom', 'top 35%') });
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
