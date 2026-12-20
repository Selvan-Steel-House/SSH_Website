import { copyFile, lstat, mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanPublicPhoto } from './public-images.mjs';
import { routeEntries } from './clean-routes.mjs';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const pages = ['index.html', 'products.html', 'offers.html', 'gallery.html',
  'store-gallery.html', 'about.html', 'contact.html', 'timeline.html'];
const scripts = ['site-header.js', 'home.js', 'products.js', 'branches.js', 'store-gallery.js',
  'timeline.js', 'website-media.js'].map(name => 'js/' + name);
const styles = ['site.css', 'site-footer.css', 'home.css', 'gallery.css',
  'contact.css', 'timeline.css', 'products.css'].map(name => 'css/' + name);
const policy = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; "
  + "font-src 'self'; connect-src 'self'; object-src 'none'; frame-src 'none'; "
  + "base-uri 'none'; form-action 'none'; upgrade-insecure-requests";
const assets = new Set();
const outputs = new Map();
const secret = /(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9_]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}|["']private_key["']\s*:|[?&](?:amp;)?(?:token|access_token)=)/i;

async function sourcePath(name) {
  const candidate = resolve(root, name);
  const rel = relative(root, candidate);
  if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep)) {
    throw Error('Public file resolves outside the website');
  }
  const stat = await lstat(candidate);
  if (!stat.isFile() || await realpath(candidate) !== candidate) {
    throw Error('Public files must be regular files, without links: ' + name);
  }
  return candidate;
}

function addAsset(reference) {
  if (typeof reference !== 'string') throw Error('Invalid public image reference');
  const name = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
  if (!/^assets\/[\w ./-]+\.(png|jpe?g|webp|svg)$/i.test(name)
      || name.split('/').some(part => part === '..' || part === '.')
      || (/\.svg$/i.test(name)
          && !['assets/ssh-floral-edge.svg', 'assets/ssh-floral-pattern.svg'].includes(name))) {
    throw Error('Unapproved public asset reference');
  }
  assets.add(name);
}

for (const page of pages) {
  const html = await readFile(await sourcePath(page), 'utf8');
  if (secret.test(html) || /<(?:iframe|object|embed|form)\b/i.test(html)) {
    throw Error('Review embedded content in ' + page);
  }
  for (const tag of html.matchAll(/<(img|script|link)\b([^>]+)>/gi)) {
    const type = tag[1].toLowerCase();
    const src = tag[2].match(/\b(?:src|href)\s*=\s*["']([^"']+)["']/i)?.[1];
    if (type === 'img') addAsset(src);
    if (type === 'script' && !scripts.includes(src)) throw Error('Unapproved script in ' + page);
    if (type === 'link') {
      if (src?.startsWith('assets/')) addAsset(src);
      else if (!styles.includes(src)) throw Error('Unapproved link resource in ' + page);
    }
  }
  const head = /<head>\s*<meta charset="utf-8">/i;
  if (!head.test(html)) throw Error('Missing canonical head in ' + page);
  outputs.set(page, html.replace(head, markup => markup
      + '\n<meta http-equiv="Content-Security-Policy" content="' + policy + '">'
      + '\n<meta name="referrer" content="no-referrer">'));
}
for (const file of [...scripts, ...styles]) {
  const text = await readFile(await sourcePath(file), 'utf8');
  if (secret.test(text) || /sourceMappingURL\s*=/.test(text)) {
    throw Error('Review private references in ' + file);
  }
  if (styles.includes(file)) {
    for (const image of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
      addAsset(posix.normalize(posix.join(posix.dirname(file), image[1].trim())));
    }
  }
  if (file === 'js/branches.js') {
    for (const match of text.matchAll(/\[\s*"([\w .-]+\.(?:png|jpe?g|webp))"\s*,/gi)) {
      addAsset('assets/Store images/' + match[1]);
    }
  }
  outputs.set(file, text);
}
// A separately reviewed media publisher can provide a manifest. Only the
// four public text fields and the named image are included, not private metadata.
try {
  const manifest = JSON.parse(await readFile(await sourcePath('images/website-media.json'), 'utf8'));
  if (manifest.version !== 1 || !Array.isArray(manifest.items)) throw Error('Invalid public media manifest');
  const safe = manifest.items.map(({ id, section, ext, alt, caption }) => {
    if (typeof id !== 'string' || !/^[0-9a-f]{32}$/.test(id)
        || !['offers', 'gallery'].includes(section) || !['jpg', 'png', 'webp'].includes(ext)
        || typeof alt !== 'string' || (caption != null && typeof caption !== 'string')
        || secret.test(alt) || secret.test(caption ?? '')) throw Error('Invalid public media entry');
    assets.add('images/' + section + '/' + id + '.' + ext);
    return { id, section, ext, alt, ...(caption ? { caption } : {}) };
  });
  outputs.set('images/website-media.json', JSON.stringify({ version: 1, items: safe }) + '\n');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
outputs.set('_headers', '/*\n'
  + '  Content-Security-Policy: ' + policy + "; frame-ancestors 'none'\n"
  + '  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n'
  + '  Referrer-Policy: no-referrer\n'
  + '  Permissions-Policy: camera=(), microphone=(), geolocation=()\n');

for (const [name, html] of routeEntries(outputs)) outputs.set(name, html);
const verifiedAssets = await Promise.all([...assets].map(async name => [name, await sourcePath(name)]));
const buildRoot = resolve(root, 'build');
await mkdir(buildRoot, { recursive: true });
if (await realpath(buildRoot) !== buildRoot) throw Error('Build directory must not be a link');
const output = await mkdtemp(resolve(buildRoot, 'public-'));
for (const [name, source] of verifiedAssets) {
  const destination = resolve(output, name);
  await mkdir(dirname(destination), { recursive: true });
  if (name.endsWith('.svg')) await copyFile(source, destination);
  else await writeFile(destination, cleanPublicPhoto(name, await readFile(source)), { flag: 'wx' });
}
for (const [name, text] of outputs) {
  const destination = resolve(output, name);
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, text, { flag: 'wx' });
}
console.log('Reviewed public website bundle: ' + output);
