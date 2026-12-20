(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cards = document.querySelectorAll('.timeline-card');
  if (!('IntersectionObserver' in window)) {
    cards.forEach(card => card.classList.add('is-entering'));
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
      if (!isIntersecting || intersectionRatio === 0) {
        target.classList.remove('is-entering');
      } else if (intersectionRatio >= .15) {
        target.classList.add('is-entering');
      }
    });
  }, { threshold: [0, .15] });
  cards.forEach(card => observer.observe(card));
})();
