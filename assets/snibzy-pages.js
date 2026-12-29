(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const specs = [
    ['.sn-cat-s__grid', 4200, true],
    ['.sn-show-s__grid', 4700, true],
    ['.sn-reviews-s__grid', 5200, false],
    ['.sn-related-s__grid', 4400, false]
  ];
  function init(scope = document) {
    scope.querySelectorAll('.sn-page-product__gallery').forEach(gallery => {
      if (gallery.dataset.snGallery) return;
      gallery.dataset.snGallery = 'true';
      const thumbs = [...gallery.querySelectorAll('.sn-page-product__thumb')];
      if (thumbs.length < 2) return;
      let timer;
      const stop = () => { if (timer) clearInterval(timer); timer = undefined; };
      const start = () => {
        stop();
        if (reduceMotion.matches) return;
        timer = setInterval(() => {
          const active = thumbs.findIndex(button => button.classList.contains('is-active'));
          thumbs[(active + 1) % thumbs.length].click();
        }, 5500);
      };
      gallery.addEventListener('mouseenter', stop);
      gallery.addEventListener('mouseleave', start);
      gallery.addEventListener('focusin', stop);
      gallery.addEventListener('focusout', start);
      document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
      reduceMotion.addEventListener('change', () => reduceMotion.matches ? stop() : start());
      start();
    });
    specs.forEach(([selector, interval, mobileOnly]) => {
      scope.querySelectorAll(selector).forEach(track => {
        if (track.dataset.snSlider) return;
        track.dataset.snSlider = 'true';
        if (track.children.length < 2) return;
        track.classList.add('sn-slider__track');
        const frame = document.createElement('div');
        frame.className = 'sn-slider';
        track.parentNode.insertBefore(frame, track);
        frame.appendChild(track);
        const step = direction => {
          if (mobileOnly && innerWidth > 760) return;
          const card = track.firstElementChild;
          if (!card) return;
          const distance = card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).gap || 0);
          const end = track.scrollWidth - track.clientWidth - 2;
          const next = direction > 0 && track.scrollLeft >= end ? 0 : direction < 0 && track.scrollLeft <= 2 ? end : track.scrollLeft + distance * direction;
          track.scrollTo({ left: next, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
        };
        if (!mobileOnly) {
          [['prev','Previous items',-1],['next','Next items',1]].forEach(([side,label,direction]) => {
            const button = document.createElement('button');
            button.type = 'button'; button.className = `sn-slider__nav sn-slider__nav--${side}`;
            button.setAttribute('aria-label',label); button.textContent = direction < 0 ? '‹' : '›';
            button.addEventListener('click', () => step(direction)); frame.appendChild(button);
          });
        }
        let timer;
        const start = () => { stop(); if (!reduceMotion.matches) timer = setInterval(() => step(1), interval); };
        const stop = () => { if (timer) clearInterval(timer); timer = undefined; };
        frame.addEventListener('mouseenter', stop); frame.addEventListener('mouseleave', start);
        frame.addEventListener('focusin', stop); frame.addEventListener('focusout', start);
        document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
        reduceMotion.addEventListener('change', () => reduceMotion.matches ? stop() : start());
        start();
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init()); else init();
  document.addEventListener('shopify:section:load', e => init(e.target));
})();
