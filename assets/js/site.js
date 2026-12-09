(function () {
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var hdr = document.querySelector('header');

  // ---- mobile menu ----
  var btn = document.querySelector('.menu-btn');
  if (btn) btn.addEventListener('click', function () {
    var open = hdr.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // ---- header gets a border once the page moves ----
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

  // ---- simple fade-up reveal (works even without GSAP) ----
  var els = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    els.forEach(function (e, i) { e.style.transitionDelay = (i % 4) * 0.07 + 's'; io.observe(e); });
  } else els.forEach(function (e) { e.classList.add('in'); });

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother, SplitText);
  var desktop = window.matchMedia('(min-width: 1025px)').matches;

  // ---- 1. smooth, gliding scroll (desktop & laptop) ----
  var smoother = null;
  if (window.ScrollSmoother && document.getElementById('smooth-wrapper')) {
    smoother = ScrollSmoother.create({
      wrapper: '#smooth-wrapper', content: '#smooth-content',
      smooth: 1.35, effects: desktop, smoothTouch: false, normalizeScroll: false, ignoreMobileResize: true,
      onUpdate: function (self) { headerState(self.scrollTop()); }
    });
    // in-page links (#network etc.) glide to their target, clear of the fixed header
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'); if (id.length < 2) return;
        var t = document.querySelector(id); if (!t) return;
        e.preventDefault(); smoother.scrollTo(t, true, 'top 96px');
        history.replaceState(null, '', id);
      });
    });
    if (location.hash && document.querySelector(location.hash)) {
      window.addEventListener('load', function () { smoother.scrollTo(location.hash, false, 'top 96px'); });
    }
  }

  // ---- 2. headings and statements fold up line by line ----
  var splitTargets = $$('.big, .h2x, .statement, .mv-t');
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () {
    splitTargets.forEach(function (el) {
      var inHero = !!el.closest('.hero2, .phero');
      SplitText.create(el, {
        type: 'lines', linesClass: 'ln-line', autoSplit: true,
        onSplit: function (self) {
          gsap.set(el, { perspective: 400 });
          return gsap.from(self.lines, {
            opacity: 0, rotationX: -80, yPercent: 20, transformOrigin: 'top center -50',
            duration: 1, ease: 'power3.out', stagger: 0.1, delay: inHero ? 0.15 : 0.05,
            scrollTrigger: inHero ? null : { trigger: el, start: 'top 88%', once: true }
          });
        }
      });
    });
    ScrollTrigger.refresh();
  });

  // ---- 3. pinned giant word with deployments flying past ----
  $$('.showcase').forEach(function (sec) {
    var word = sec.querySelector('.sc-word');
    ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', pin: word, pinSpacing: false });
    // gentle word scale while it is pinned
    gsap.fromTo(word.querySelector('span'), { scale: 0.86 }, { scale: 1.08, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true } });
    // without ScrollSmoother effects (phones), cards still drift at different speeds
    if (!desktop) $$('.sc-card', sec).forEach(function (c, i) {
      gsap.fromTo(c, { y: 60 + (i % 3) * 30 }, { y: -60, ease: 'none',
        scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });

  // ---- 5. numbers count up ----
  $$('.facts strong').forEach(function (el) {
    var txt = el.textContent.trim(), m = txt.match(/^(\d+)(.*)$/); if (!m) return;
    var end = parseInt(m[1], 10), suffix = m[2], pad = m[1].length;
    var start = end > 1000 ? end - 30 : 0, o = { v: start };
    var fmt = function (v) { var s = String(Math.round(v)); while (s.length < pad) s = '0' + s; return s + suffix; };
    el.textContent = fmt(start);
    gsap.to(o, { v: end, duration: 1.8, ease: 'power2.out', onUpdate: function () { el.textContent = fmt(o.v); },
      scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  // ---- hero drawing drifts slower than the page (phones/tablets without effects) ----
  var sw = document.querySelector('.sheet-wrap');
  if (sw && !desktop) gsap.to(sw, { y: -80, ease: 'none', scrollTrigger: { trigger: '.hero2', start: 'top top', end: 'bottom top', scrub: true } });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
