import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pages, categories } from './clean-routes.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = [...pages.map(page => page + '.html'),
  'branches/index.html',
  ...pages.filter(page => page !== 'index').map(page => page + '/index.html'),
  ...categories.map(category => 'products/' + category + '/index.html')];
for (const file of files) {
  const html = await readFile(resolve(root, file), 'utf8');
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const value = match[1];
    if (/^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/i.test(value)) continue;
    const path = decodeURIComponent(value.split(/[?#]/)[0]);
    if (!path) continue;
    let target = resolve(root, dirname(file), path);
    if (!target.startsWith(root + '\\') && target !== root && !target.startsWith(root + '/')) {
      throw Error(file + ': outside site: ' + value);
    }
    try {
      const info = await stat(target);
      if (info.isDirectory()) target = resolve(target, 'index.html');
      await stat(target);
    } catch {
      throw Error(file + ': missing ' + value);
    }
  }
}
console.log('Verified ' + files.length + ' pages and their local links.');
