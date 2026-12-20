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
