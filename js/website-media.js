(() => {
  const targets = [...document.querySelectorAll('[data-website-media]')];
  if (!targets.length || !['http:', 'https:'].includes(location.protocol)) return;
  fetch(window.sshPath('images/website-media.json'), {
    cache: 'no-cache',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  })
    .then(response => {
      if (!response.ok || !response.headers.get('content-type')?.startsWith('application/json')) {
        throw Error('Media list unavailable');
      }
      return response.json();
    })
    .then(manifest => {
      if (manifest.version !== 1 || !Array.isArray(manifest.items)) return;
      for (const target of targets) {
        const section = target.dataset.websiteMedia;
        if (!['offers', 'gallery'].includes(section)) continue;
        const content = document.createDocumentFragment();
        for (const item of manifest.items) {
          if (!item || item.section !== section || typeof item.id !== 'string' ||
              !/^[0-9a-f]{32}$/.test(item.id) || !['jpg', 'png', 'webp'].includes(item.ext) ||
              typeof item.alt !== 'string') continue;
          const figure = document.createElement('figure');
          const image = document.createElement('img');
          image.src = window.sshPath('images/' + section + '/' + item.id + '.' + item.ext);
          image.alt = item.alt;
          image.loading = 'lazy';
          figure.append(image);
          if (typeof item.caption === 'string' && item.caption) {
            const caption = document.createElement('figcaption');
            caption.textContent = item.caption;
            figure.append(caption);
          }
          content.append(figure);
        }
        if (content.hasChildNodes() || section === 'gallery') target.replaceChildren(content);
      }
    })
    .catch(() => { /* Home keeps its fallback artwork; Gallery stays empty. */ });
})();
