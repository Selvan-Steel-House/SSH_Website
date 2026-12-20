// Generated directory routes retain the site root for dynamic media and links.
window.sshPath = path => (document.documentElement.dataset.siteRoot || '') + path;
// Redirect old shared .html links to the matching clean directory URL.
if (location.protocol === 'http:' || location.protocol === 'https:') {
  if (location.hash === '#branches' && !document.documentElement.dataset.siteRoot &&
      location.pathname.endsWith('/')) {
    location.replace(new URL('branches/', location.href).href);
  }
  const legacy = location.pathname.match(/\/(index|products|offers|gallery|store-gallery|about|contact|timeline)\.html$/);
  if (legacy) {
    const target = new URL(location.href);
    const category = legacy[1] === 'products' && /^(vessels-and-utensils|home-appliances|small-kitchen-appliances|furniture|mobile-phones|cleaning-and-floor-care)$/.test(target.hash.slice(1)) ? target.hash.slice(1) : '';
    target.pathname = target.pathname.slice(0, -legacy[0].length) + '/' +
      (legacy[1] === 'index' ? '' : legacy[1] + '/') + (category ? category + '/' : '');
    if (category || target.hash === '#top') target.hash = '';
    location.replace(target.href);
  }
}
(() => {
  const ribbon = document.querySelector(".utility-strip");
  const track = ribbon?.querySelector(".announcement-track");
  const toggle = ribbon?.querySelector(".announcement-toggle");
  if (track?.children.length === 2 && toggle) {
    const firstCopy = track.firstElementChild.cloneNode(true);
    firstCopy.setAttribute("aria-hidden", "true");
    firstCopy.classList.add("announcement-copy");
    track.append(firstCopy);
    ribbon.classList.add("is-rotating");
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      const paused = ribbon.classList.toggle("is-paused");
      toggle.setAttribute("aria-pressed", String(paused));
      toggle.firstElementChild.textContent = paused ? "▶" : "Ⅱ";
    });
  }
  const topLink = document.querySelector(".site-footer-to-top");
  if (topLink) {
    topLink.addEventListener('click', event => {
      event.preventDefault();
      if (location.hash === '#top') history.replaceState(history.state, '', location.pathname + location.search);
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    const updateTopLink = () => { topLink.hidden = window.scrollY < 180; };
    window.addEventListener("scroll", updateTopLink, { passive: true });
    window.addEventListener("pageshow", updateTopLink);
    updateTopLink();
  }
  const nav = document.getElementById("navigation");
  const menu = document.querySelector(".header .menu");
  if (!nav || !menu) return;
  const setOpen = open => {
    nav.classList.toggle("is-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  menu.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setOpen(false)));
  nav.addEventListener("keydown", event => {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      menu.focus();
    }
  });
})();

// Show one public announcement per browsing session. Only published offer
// metadata is used; no admin access or private data is required.
(() => {
  if (!document.querySelector('main .offer-showcase')) return;
  const key = 'ssh-offers-welcome-v2';
  try { if (sessionStorage.getItem(key)) return; } catch { /* Storage may be disabled. */ }
  if (!['http:', 'https:', 'file:'].includes(location.protocol)) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'site-announcement';
  dialog.setAttribute('aria-labelledby', 'site-announcement-title');
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'site-announcement-close';
  close.setAttribute('aria-label', 'Close announcement');
  close.textContent = '×';
  const kicker = document.createElement('span');
  kicker.className = 'site-announcement-kicker';
  kicker.textContent = 'Selvan Steel House';
  const title = document.createElement('h2');
  title.id = 'site-announcement-title';
  title.textContent = 'Discover our offers';
  const message = document.createElement('p');
  message.textContent = 'Explore the latest offers at Selvan Steel House.';
  const image = document.createElement('img');
  image.className = 'site-announcement-image';
  image.hidden = true;
  const link = document.createElement('a');
  link.className = 'site-announcement-link';
  link.href = window.sshPath('offers/');
  link.textContent = 'View offers';
  dialog.append(close, kicker, title, image, message, link);
  const open = () => {
    if (!dialog.isConnected && typeof dialog.showModal === 'function') {
      document.body.append(dialog);
      dialog.showModal();
      try { sessionStorage.setItem(key, '1'); } catch { /* Storage may be disabled. */ }
    }
  };
  open();
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    }
  });
  // A slow or unavailable feed must not delay the announcement indefinitely.
  if (location.protocol === 'file:') return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  fetch(window.sshPath('images/website-media.json'), { cache: 'no-cache', credentials: 'omit',
    redirect: 'error', referrerPolicy: 'no-referrer', signal: controller.signal })
    .then(response => {
      if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) return null;
      return response.json();
    })
    .then(manifest => {
      if (manifest?.version !== 1 || !Array.isArray(manifest.items)) return;
      const offer = manifest.items.find(item => item && item.section === 'offers' &&
        typeof item.id === 'string' && /^[0-9a-f]{32}$/.test(item.id) &&
        ['jpg', 'png', 'webp'].includes(item.ext) && typeof item.alt === 'string');
      if (!offer) return;
      title.textContent = 'Latest offer';
      message.textContent = typeof offer.caption === 'string' && offer.caption.trim()
        ? offer.caption : 'See this and more offers in store.';
      image.alt = offer.alt;
      image.addEventListener('error', () => { image.hidden = true; }, { once: true });
      image.src = window.sshPath('images/offers/' + offer.id + '.' + offer.ext);
      image.hidden = false;
    })
    .catch(() => { /* Use the general store update when no feed is available. */ })
    .finally(() => { clearTimeout(timeout); });
})();
