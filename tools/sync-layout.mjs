import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFile(resolve(root, name), 'utf8');
const templates = {
  HEADER: (await read('templates/header.html')).trim(),
  FOOTER: (await read('templates/footer.html')).trim(),
};
const pages = {
  'index.html': 'home',
  'products.html': 'products',
  'offers.html': 'offers',
  'gallery.html': 'gallery',
  'store-gallery.html': 'store-gallery',
  'about.html': 'about',
  'contact.html': 'contact',
  'timeline.html': 'timeline',
};
let stale = false;
for (const [file, page] of Object.entries(pages)) {
  const old = await read(file);
  const eol = old.includes('\r\n') ? '\r\n' : '\n';
  let updated = old.replaceAll('\r\n', '\n');
  for (const [key, template] of Object.entries(templates)) {
    const start = '<!-- BEGIN SHARED ' + key + ' -->';
    const end = '<!-- END SHARED ' + key + ' -->';
    const from = updated.indexOf(start);
    const to = updated.indexOf(end);
    if (from < 0 || to < from) throw new Error('Missing ' + key + ' markers in ' + file);
    const markup = template.replaceAll('\r\n', '\n')
      .replaceAll('{{home}}', page === 'home' ? '#top' : 'index.html')
      .replaceAll('{{sections}}', page === 'home' ? '' : 'index.html')
      .replace(/\{\{current:(\w+)\}\}/g, (_, item) => item === page ? ' aria-current="page"' : '');
    updated = updated.slice(0, from + start.length) + '\n' + markup + '\n' + updated.slice(to);
  }
  updated = updated.replaceAll('\n', eol);
  if (updated !== old) {
    stale = true;
    if (!process.argv.includes('--check')) await writeFile(resolve(root, file), updated);
    console.log(file + (process.argv.includes('--check') ? ': layout is out of date' : ': layout synced'));
  }
}
if (stale && process.argv.includes('--check')) process.exitCode = 1;
