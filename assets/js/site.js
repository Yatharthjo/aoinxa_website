(function () {
  // mobile menu
  var btn = document.querySelector('.menu-btn'), hdr = document.querySelector('header');
  if (btn) btn.addEventListener('click', function () {
    var open = hdr.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // engineering sheet drifts on scroll
  var sw = document.querySelector('.sheet-wrap');
  if (sw) window.addEventListener('scroll', function () {
    sw.style.setProperty('--py', (-Math.min(scrollY, 900) * 0.12) + 'px');
  }, { passive: true });

  // reveal on scroll
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    els.forEach(function (e, i) { e.style.transitionDelay = (i % 4) * 0.07 + 's'; io.observe(e); });
  } else els.forEach(function (e) { e.classList.add('in'); });

  // contact form -> email draft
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
    });
    document.getElementById('ao-reset').addEventListener('click', function () {
      f.reset(); document.getElementById('ao-sent').hidden = true; document.getElementById('ao-form').hidden = false;
    });
  }
})();
