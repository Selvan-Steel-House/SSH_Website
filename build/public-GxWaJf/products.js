(() => {
  const hero = document.querySelector('.catalog-hero');
  if (!hero) return;
  const slides = [...hero.querySelectorAll('.catalog-slide')];
  const prev = hero.querySelector('.catalog-prev');
  const next = hero.querySelector('.catalog-next');
  const nav = hero.querySelector('.catalog-dots');
  const status = hero.querySelector('[data-catalog-status]');
  let active = 0;
  const dots = slides.map((slide, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', 'Show ' + slide.querySelector('h2').textContent);
    dot.addEventListener('click', () => select(index));
    nav.append(dot);
    return dot;
  });
  function select(index, announce = true) {
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      slide.hidden = position !== active;
      if (position === active) dots[position].setAttribute('aria-current', 'true');
      else dots[position].removeAttribute('aria-current');
    });
    if (announce) status.textContent = slides[active].querySelector('h2').textContent;
  }
  prev.addEventListener('click', () => select(active - 1));
  next.addEventListener('click', () => select(active + 1));
  hero.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    select(active + (event.key === 'ArrowRight' ? 1 : -1));
  });
  prev.hidden = next.hidden = false;
  select(0, false);
})();

(() => {
  const ribbon = document.querySelector('.brand-ribbon');
  if (!ribbon) return;
  const list = ribbon.querySelector('.brand-ribbon-list');
  const brands = [...list.children];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let offset = 0, count = 0, timer, busy = false, hovered = false;

  function render() {
    if (motion.matches) {
      ribbon.classList.remove('is-rotating');
      list.replaceChildren(...brands);
      return;
    }
    ribbon.classList.add('is-rotating');
    const available = Math.max(0, ribbon.clientWidth - 28);
    count = Math.max(1, Math.min(brands.length, 12, Math.floor(available / 132)));
    // The frame always contains whole, equally spaced logo images.
    list.replaceChildren(...Array.from({ length: count }, (_, i) =>
      brands[(offset + i) % brands.length]));
  }

  async function advance() {
    if (busy || hovered || motion.matches || document.hidden || count >= brands.length) return;
    busy = true;
    try {
      if (typeof list.animate === 'function') {
        await list.animate([
          { opacity: 1, transform: 'translateX(0)' },
          { opacity: 0, transform: 'translateX(-8px)' },
        ], { duration: 210, easing: 'ease-in' }).finished;
      }
      if (motion.matches) return;
      offset = (offset + 1) % brands.length;
      render();
      if (typeof list.animate === 'function') {
        await list.animate([
          { opacity: 0, transform: 'translateX(8px)' },
          { opacity: 1, transform: 'translateX(0)' },
        ], { duration: 390, easing: 'ease-out' }).finished;
      }
    } finally {
      busy = false;
    }
  }

  function start() {
    clearInterval(timer);
    render();
    if (!motion.matches) timer = setInterval(advance, 2300);
  }
  ribbon.addEventListener('pointerenter', () => { hovered = true; });
  ribbon.addEventListener('pointerleave', () => { hovered = false; });
  if ('ResizeObserver' in window) new ResizeObserver(render).observe(ribbon);
  else window.addEventListener('resize', render);
  motion.addEventListener('change', start);
  start();
})();
