(() => {
  if (window.snibzyRevealReady) return;
  window.snibzyRevealReady = true;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('snibzy-reveal-ready');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('snibzy-is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
  const reveal = (scope = document) => scope.querySelectorAll('[data-sn-reveal]:not([data-sn-observed])').forEach((item) => {
    item.dataset.snObserved = 'true';
    observer.observe(item);
  });
  reveal();
  document.addEventListener('shopify:section:load', (event) => reveal(event.target));
})();
