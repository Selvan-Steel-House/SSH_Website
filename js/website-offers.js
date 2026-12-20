// Render only offers listed in the publishing manifest.
(() => {
  const section = document.querySelector('[data-website-offers]');
  if (!section) return;
  const grid = section.querySelector('[data-offer-grid]');
  const status = section.querySelector('[data-offer-status]');
  const root = new URL('./', document.baseURI);
  const manifest = new URL('images/website-media.json', root);

  async function loadOffers() {
    try {
      const response = await fetch(manifest, { cache: 'no-cache' });
      if (response.status === 404) {
        status.textContent = 'Offers coming soon.';
        return;
      }
      if (!response.ok) throw new Error('Offers unavailable');
      const data = await response.json();
      if (data.version !== 1 || !Array.isArray(data.items)) throw new Error('Invalid manifest');
      const offers = data.items.filter(item => item && item.section === 'offers' &&
        /^[0-9a-f]{32}$/.test(item.id) && ['jpg', 'png', 'webp'].includes(item.ext)).slice(0, 15);
      grid.replaceChildren();
      if (!offers.length) {
        status.textContent = 'Offers coming soon.';
        return;
      }
      for (const [index, item] of offers.entries()) {
        const column = document.createElement('div');
        column.className = 'col-12 col-md-6 col-lg-4 p-2';
        const image = document.createElement('img');
        image.src = new URL('images/offers/' + item.id + '.' + item.ext, root).href;
        image.alt = typeof item.alt === 'string' && item.alt ? item.alt : 'Offer ' + (index + 1);
        image.loading = index < 3 ? 'eager' : 'lazy';
        image.style.width = '100%';
        image.style.height = 'auto';
        column.append(image);
        grid.append(column);
      }
      status.hidden = true;
    } catch (_) {
      status.textContent = 'Offers are temporarily unavailable. Please try again later.';
    }
  }
  loadOffers();
})();
