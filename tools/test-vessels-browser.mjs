import { spawn } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pages, categories } from './clean-routes.mjs';

const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = process.argv[2] || pathToFileURL(resolve('products/vessels-and-utensils/index.html')).href;
const profile = await mkdtemp(join(tmpdir(), 'ssh-browser-test-'));
const browser = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run',
  '--no-default-browser-check', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank']);
let socket;
try {
  const endpoint = await new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(Error('Chrome startup timed out')), 20000);
    browser.stderr.on('data', data => {
      output += data;
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
    browser.on('error', reject);
    browser.on('exit', code => reject(Error('Chrome exited: ' + code)));
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (!message.id) return;
    const task = pending.get(message.id);
    if (!task) return;
    pending.delete(message.id);
    if (message.error) task.reject(Error(message.error.message)); else task.resolve(message.result);
  };
  function send(method, params = {}, sessionId) {
    const key = ++id;
    return new Promise((resolve, reject) => {
      pending.set(key, { resolve, reject });
      socket.send(JSON.stringify({ id: key, method, params, sessionId }));
    });
  }
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  if (process.argv[2] === '--theme-check') {
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: "try { sessionStorage.removeItem('ssh-offers-welcome-v2'); } catch {}"
    }, sessionId);
    for (const width of [390, 1440]) {
      const target = pathToFileURL(resolve('index.html')).href;
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
      await send('Page.navigate', { url: target }, sessionId);
      let result;
      for (let attempt = 0; attempt < 40; attempt++) {
        await new Promise(r => setTimeout(r, 250));
        try {
          const response = await send('Runtime.evaluate', { returnByValue: true, expression: `
            (() => {
              if (location.href !== ${JSON.stringify(target)} || document.readyState !== 'complete') return null;
              const dialog = document.querySelector('.site-announcement');
              const menu = document.querySelector('.header .menu');
              const popupVisible = !!dialog?.open && dialog.getBoundingClientRect().width > 0 &&
                getComputedStyle(dialog).display !== 'none';
              dialog?.querySelector('.site-announcement-close')?.click();
              const menuVisible = getComputedStyle(menu).display !== 'none';
              if (menuVisible) menu.click();
              return { popupVisible, closed: !document.querySelector('.site-announcement[open]'),
                scheme: getComputedStyle(document.documentElement).colorScheme, menuVisible,
                menuLines: menu.querySelectorAll('.menu-icon span').length,
                menuOpened: !menuVisible || menu.getAttribute('aria-expanded') === 'true' };
            })()` }, sessionId);
          result = response.result?.value;
          if (result) break;
        } catch {}
      }
      console.log(width + 'px', JSON.stringify(result));
      if (!result?.popupVisible || !result.closed || !result.scheme.includes('light') ||
          result.menuLines !== 3 || !result.menuOpened || result.menuVisible !== (width < 1020)) process.exitCode = 1;
    }
  } else if (process.argv[2] === '--compare-tiles') {
    const target = pathToFileURL(resolve('products/index.html')).href;
    for (const width of [320, 390, 768, 1440, 1920]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
      await send('Page.navigate', { url: target }, sessionId);
      let result;
      for (let attempt = 0; attempt < 40; attempt++) {
        await new Promise(r => setTimeout(r, 250));
        try {
          const response = await send('Runtime.evaluate', { returnByValue: true, expression: `
            (() => {
              if (location.href !== ${JSON.stringify(target)} || document.readyState !== 'complete') return null;
              return [...document.querySelectorAll('.catalog-group')].map(group => {
                const rect = group.querySelector('.catalog-photo')?.getBoundingClientRect();
                return [group.id, rect ? Math.round(rect.width) : 0];
              });
            })()` }, sessionId);
          result = response.result?.value;
          if (result?.length) break;
        } catch {}
      }
      console.log(width + 'px', JSON.stringify(result));
      const sizes = Object.fromEntries(result || []);
      if (!sizes['vessels-and-utensils'] || !sizes['small-kitchen-appliances'] ||
          Math.abs(sizes['vessels-and-utensils'] - sizes['small-kitchen-appliances']) > 1) process.exitCode = 1;
    }
  } else if (process.argv[2] === '--mobile-audit') {
    const base = process.argv[3];
    const routes = ['', 'branches/', ...pages.filter(p => p !== 'index').map(p => p + '/'),
      ...categories.map(c => 'products/' + c + '/')];
    for (const width of [320, 390, 768]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
      for (const route of routes) {
        const target = base ? new URL(route, base).href : pathToFileURL(resolve(route, 'index.html')).href;
        await send('Page.navigate', { url: target }, sessionId);
        let result;
        for (let attempt = 0; attempt < 40; attempt++) {
          await new Promise(r => setTimeout(r, 250));
          try {
            const response = await send('Runtime.evaluate', { returnByValue: true, expression: `
              (() => {
                if (location.href !== ${JSON.stringify(target)} || document.readyState !== 'complete') return null;
                const vw = document.documentElement.clientWidth;
                const overflow = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - vw;
                const broken = [...document.images].filter(i => i.complete && !i.naturalWidth &&
                  i.getClientRects().length && getComputedStyle(i).visibility !== 'hidden')
                  .map(i => i.getAttribute('src')).slice(0, 8);
                const menu = document.querySelector('.menu');
                let menuWorks = null;
                if (menu && getComputedStyle(menu).display !== 'none') {
                  menu.click();
                  menuWorks = menu.getAttribute('aria-expanded') === 'true';
                  menu.click();
                }
                const offenders = overflow > 1 ? [...document.querySelectorAll('body *')].filter(el => {
                  const r = el.getBoundingClientRect();
                  return r.width && r.right > vw + 2 && getComputedStyle(el).position !== 'absolute';
                }).slice(0, 8).map(el => [el.tagName, el.className?.toString().slice(0, 70),
                  Math.round(el.getBoundingClientRect().right)]): [];
                return { overflow, broken, offenders, menuWorks };
              })()` }, sessionId);
            result = response.result?.value;
            if (result) break;
          } catch {}
        }
        console.log(width, route || '/', JSON.stringify(result || 'LOAD FAILED'));
        if (!result || result.overflow > 1 || result.broken.length || result.menuWorks === false) process.exitCode = 1;
      }
    }
  } else {
  for (const width of [1440, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
    await send('Page.navigate', { url }, sessionId);
    let result;
    for (let attempt = 0; attempt < 60; attempt++) {
      await new Promise(r => setTimeout(r, 500));
      try {
        const response = await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `
          (async () => {
            const imgs = [...document.querySelectorAll('.catalog-vessels .catalog-photo img')];
            if (document.readyState !== 'complete' || !imgs.length) return null;
            for (const img of imgs) img.loading = 'eager';
            await Promise.all(imgs.map(img => img.decode().catch(() => {})));
            return imgs.map(img => {
              const r = img.getBoundingClientRect(), p = img.parentElement.getBoundingClientRect();
              return { src: img.getAttribute('src'), loaded: img.naturalWidth > 0,
                aligned: Math.abs(r.left-p.left)<2 && Math.abs(r.top-p.top)<2 &&
                  Math.abs(r.width-p.width)<2 && Math.abs(r.height-p.height)<2 };
            });
          })()` }, sessionId);
        result = response.result?.value;
        if (result) break;
      } catch {}
    }
    console.log(width + 'px', JSON.stringify(result));
    if (!result || result.length !== 6 || result.some(img => !img.loaded || !img.aligned)) process.exitCode = 1;
  }
  }
} finally {
  socket?.close();
  browser.kill();
}
