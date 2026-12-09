/* Aoinexa — motion layer (see assets/css/anim.css). */
(function () {
    var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // 10 · wrap "→" so it can nudge; mark solid / outlined buttons for the orange sweep
  $$('a, button').forEach(function (el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3 && /[→↗]/.test(n.nodeValue)) {
        var frag = document.createDocumentFragment();
        n.nodeValue.split(/([→↗])/).forEach(function (p) {
          if (p === '→' || p === '↗') {
            var s = document.createElement('span');
            s.className = 'ao-arrow' + (p === '↗' ? ' ao-arrow-up' : '');
            s.textContent = p; frag.appendChild(s);
          } else if (p) frag.appendChild(document.createTextNode(p));
        });
        el.replaceChild(frag, n);
      }
    });
    var st = el.getAttribute('style') || '';
    var isPill = /border-radius:\s*999px/.test(st) && /padding/.test(st);
    var isOutline = /border:\s*2px solid #111111/.test(st) && /padding:\s*1\dpx 2\dpx/.test(st);
    if (isPill || isOutline || (el.tagName === 'BUTTON' && el.type === 'submit')) el.classList.add('ao-btn');
  });

  // 8 · product / solution cards
  $$('a[style*="flex-direction: column"][style*="border: 2px solid #111111"]').forEach(function (el) { el.classList.add('ao-card'); });

  // 12 · map pin on the contact page
  var pinCircle = document.querySelector('svg[aria-label*="map"] circle[cx="186"][cy="92"]');
  if (pinCircle) {
    var g = pinCircle.parentNode, svg = g.ownerSVGElement, NS = 'http://www.w3.org/2000/svg';
    var ring = document.createElementNS(NS, 'circle');
    ring.setAttribute('cx', '186'); ring.setAttribute('cy', '134'); ring.setAttribute('r', '9');
    ring.setAttribute('fill', '#EA580C'); ring.setAttribute('class', 'ao-pulse');
    svg.insertBefore(ring, g);
    var pinPath = pinCircle.previousElementSibling;
    var pinGroup = document.createElementNS(NS, 'g');
    pinGroup.setAttribute('class', 'ao-pin');
    g.insertBefore(pinGroup, pinPath); pinGroup.appendChild(pinPath); pinGroup.appendChild(pinCircle);
    pinCircle.setAttribute('fill', '#EA580C');
  }

  if (!('IntersectionObserver' in window)) { $$('.ao-hero').forEach(function (h) { h.classList.add('ao-live'); }); return; }

  // 1 + 2 · sketches (and scribble underlines) draw themselves
  var drawSvgs = $$('svg').filter(function (s) {
    return s.getAttribute('width') !== '0' && !s.closest('.ao-row') &&
           s.querySelector('path, line, polyline, circle, rect, ellipse, polygon');
  });
  drawSvgs.forEach(function (s) {
    var i = 0;
    $$('path, line, polyline, circle, rect, ellipse, polygon, text', s).forEach(function (el) {
      if (el.closest('defs')) return;
      var cs = getComputedStyle(el);
      var stroked = cs.stroke && cs.stroke !== 'none';
      var dashed = cs.strokeDasharray && cs.strokeDasharray !== 'none';
      var d = Math.min(i++ * 0.035, 1.1);
      if (el.tagName !== 'text' && stroked && !dashed && cs.fill === 'none' && !el.closest('.ao-pin')) {
        el.setAttribute('pathLength', '1');
        el.classList.add('ao-draw');
      } else {
        el.classList.add('ao-fade');
        d += 0.5;
      }
      el.style.transitionDelay = d + 's';
    });
  });

  // 5 · sections fade and slide up, siblings one after another
  var revealSel = 'section h2, section figure, section article, section .ao-card, section ul > li, ' +
                  'section div[style*="display: grid"] > *, section form, section blockquote';
  var revealEls = [];
  $$(revealSel).forEach(function (el) {
    if (el.closest('.ao-row') || el.closest('svg')) return;
    if (el.parentNode.closest('.ao-reveal')) return;
    el.classList.add('ao-reveal');
    var idx = Array.prototype.indexOf.call(el.parentNode.children, el) % 6;
    el.style.transitionDelay = (idx * 0.08) + 's';
    revealEls.push(el);
  });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var t = e.target;
      if (t.tagName.toLowerCase() === 'svg') {
        t.classList.add('ao-drawn');
        if (t.classList.contains('ao-hero')) setTimeout(function () { t.classList.add('ao-live'); }, 2600);
      }
      else {
        t.classList.add('ao-in');
        // after the reveal, drop the stagger delay so hover effects respond at once
        setTimeout(function () { t.style.transitionDelay = ''; }, 1400);
      }
      io.unobserve(t);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  revealEls.forEach(function (el) { io.observe(el); });
  drawSvgs.forEach(function (el) { io.observe(el); });
})();
