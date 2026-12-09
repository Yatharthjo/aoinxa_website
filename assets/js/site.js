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
  // HOMEPAGE HERO — pinned; the switch explodes apart frame by frame
  // =====================================================================
  var hero = document.querySelector('.hero2');
  if (hero) {
    var dwg = hero.querySelector('.dwg'), q = function (s) { return dwg.querySelector(s); };
    var parts = { plate: q('.p-plate'), cover: q('.p-cover'), board: q('.p-board'), fans: q('.p-fans'), chassis: q('.p-chassis') };
    // assemble on load
    gsap.set('.sheet-wrap', { rotate: desktop ? -28 : -14 });
    gsap.from([parts.chassis, parts.fans, parts.board, parts.cover, parts.plate], { opacity: 0, duration: 0.9, stagger: 0.18, ease: 'power2.out', delay: 0.2 });
    gsap.from(q('.callouts'), { opacity: 0, duration: 0.8, delay: 1.3 });
    var htl = gsap.timeline({ scrollTrigger: desktop
      ? { trigger: hero, start: 'top top', end: '+=140%', scrub: 0.8, pin: true, anticipatePin: 1 }
      : S(hero, 'top top', 'bottom top') });
    htl.to(parts.plate, { y: -120, ease: 'none' }, 0)
       .to(parts.cover, { y: -80, ease: 'none' }, 0)
       .to(parts.board, { y: -30, ease: 'none' }, 0)
       .to(parts.fans, { y: 20, ease: 'none' }, 0)
       .to(parts.chassis, { y: 70, ease: 'none' }, 0)
       .to('.sheet-wrap', { rotate: desktop ? -12 : -6, scale: 1.1, xPercent: -6, ease: 'none' }, 0)
       .to('.hero2 .big', { yPercent: -18, opacity: 0.25, ease: 'none' }, 0.25)
       .to('.hero2-foot', { y: -40, opacity: 0, ease: 'none' }, 0.35);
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
