/* Homepage motion for mohamed-omar.com. No dependencies. */
(function () {
  'use strict';
  var home = document.getElementById('home');
  if (!home || !window.matchMedia || !window.Element || !Element.prototype.animate ||
      !window.CSS || !CSS.supports('translate', '0 1px')) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  var running = new Set();
  var observer;
  var ease = 'ease-out';

  function settle(el, y, duration, delay, startScale) {
    if (!el || reduced.matches) return;
    // The individual translate property leaves the site's existing transform,
    // hover transitions, and original profile float in place.
    var start = { translate: '0 ' + y + 'px' };
    var end = { translate: '0 0' };
    if (startScale && CSS.supports('scale', '1')) {
      start.scale = String(startScale);
      end.scale = '1';
    }
    var animation = el.animate([start, end], {
      duration: duration, delay: delay, fill: 'backwards',
      easing: startScale ? 'cubic-bezier(.22,.9,.3,1.1)' : ease
    });
    running.add(animation);
    function forget() { running.delete(animation); }
    animation.onfinish = forget;
    animation.oncancel = forget;
  }

  function stopWhenReduced(event) {
    if (!event.matches) return;
    if (observer) observer.disconnect();
    running.forEach(function (animation) { animation.cancel(); });
    running.clear();
  }
  if (reduced.addEventListener) reduced.addEventListener('change', stopWhenReduced);
  else if (reduced.addListener) reduced.addListener(stopWhenReduced);

  settle(document.querySelector('body > nav'), -4, 700, 0);
  settle(home.querySelector('.floating-profile img'), 14, 800, 100, 0.96);
  ['h1.hero-text', 'h2.english-name', 'h3', 'p'].forEach(function (selector, i) {
    settle(home.querySelector(selector), 8, 700, 350 + i * 150);
  });
  home.querySelectorAll('.btn-outline-cyan').forEach(function (button, i) {
    settle(button, 8, 700, 950 + i * 100);
  });

  if (!('IntersectionObserver' in window)) return;
  var targets = document.querySelectorAll([
    '#about h2', '#about .about-text > p', '#about img',
    '#courses h2', '#courses p', '#courses .grid > *',
    '#books h2', '#books .grid > *',
    '#all-magazines-sec h2', '#all-magazines-sec .grid > *',
    '#portfolio h2', '#portfolio .grid > *',
    '#blog h2', '#blog .grid > *',
    '#skills h2', '#skills .grid > *',
    '#services h2', '#services .grid > *',
    '#contact h2', '#contact .grid > *'
  ].join(','));
  var groupCounts = new Map();
  var delays = new WeakMap();
  observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      settle(entry.target, 10, 750, delays.get(entry.target));
    });
  }, { rootMargin: '120px 0px', threshold: 0 });
  targets.forEach(function (target) {
    var parent = target.parentElement;
    var i = groupCounts.get(parent) || 0;
    groupCounts.set(parent, i + 1);
    delays.set(target, Math.min(i * 90, 450));
    observer.observe(target);
  });
})();
