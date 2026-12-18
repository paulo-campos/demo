(function () {
  'use strict';

  // Scroll-reveal for cards/sections (progressive enhancement).
  var els = document.querySelectorAll('.show-card, .feature, .price-card');
  if (!('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  els.forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
})();