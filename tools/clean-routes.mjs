import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

export const pages = ['index', 'products', 'offers', 'gallery', 'store-gallery', 'about', 'contact', 'timeline'];
export const categories = ['vessels-and-utensils', 'home-appliances', 'small-kitchen-appliances', 'furniture', 'mobile-phones', 'cleaning-and-floor-care'];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Keep source pages usable at their old .html URLs while linking to directory indexes.
export function cleanLinks(html) {
  html = html.replace(/<a href="#top" class="site-footer-to-top"([^>]*)>([\s\S]*?)<\/a>/g,
    '<button type="button" class="site-footer-to-top"$1>$2</button>');
  return html.replace(/href="([^"]*)"/g, (full, href) => {
    if (['#branches', './#branches', 'index.html#branches', '{{sections}}#branches'].includes(href)) return 'href="branches/"';
    if (href === '#top') return 'href="./"';
    const category = href.match(/^products\.html#([\w-]+)$/)?.[1];
    if (categories.includes(category)) return 'href="products/' + category + '/"';
    if (categories.includes(href.slice(1)) && href.startsWith('#')) return 'href="products/' + href.slice(1) + '/"';
    const match = href.match(/^(index|products|offers|gallery|store-gallery|about|contact|timeline)\.html([?#].*)?$/);
    if (!match) return full;
    return 'href="' + (match[1] === 'index' ? './' : match[1] + '/') + (match[2] || '') + '"';
  });
}

export function routeHtml(source, depth, category) {
  const prefix = '../'.repeat(depth);
  let html = source.replace(/<html\b([^>]*)>/i, (_, attrs) =>
    '<html' + attrs.replace(/\sdata-site-root="[^"]*"/, '') + ' data-site-root="' + prefix + '">');
  html = html.replace(/\b(href|src)="([^"]*)"/g, (full, attr, value) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/|#|\?)/i.test(value)) return full;
    return attr + '="' + prefix + value.replace(/^\.\//, '') + '"';
  });
  if (category) {
    html = html.replace(/<section\b[^>]*class="catalog-group\b[\s\S]*?<\/section>/gi,
      block => block.includes('id="' + category + '"') ? block : '');
    html = html.replace(/<title>[^<]*<\/title>/i,
      '<title>' + category.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ') + ' · Selvan Steel House</title>');
    html = html.replace('href="' + prefix + 'products/' + category + '/"',
      'href="' + prefix + 'products/' + category + '/" aria-current="page"');
  }
  return html.replace(/^[ \t]+$/gm, '');
}
export function routeEntries(sources) {
  const result = new Map();
  for (const page of pages.filter(p => p !== 'index')) {
    result.set(page + '/index.html', routeHtml(sources.get(page + '.html'), 1));
  }
  for (const category of categories) {
    result.set('products/' + category + '/index.html', routeHtml(sources.get('products.html'), 2, category));
  }
  const home = sources.get('index.html');
  const branchSection = home.match(/<section\b[^>]*class="branch-band"[^>]*>[\s\S]*?<\/section>/i)?.[0];
  if (!branchSection) throw Error('Missing home branch section');
  let branches = home.replace(/<main\b[^>]*>[\s\S]*?<\/main>/i,
    '<main id="main">' + branchSection + '</main>');
  branches = branches.replace(/<title>[^<]*<\/title>/i, '<title>Branches · Selvan Steel House</title>')
    .replace(/(<a href="\.\/" )aria-current="page"(>Home<\/a>)/, '$1$2')
    .replace('<a href="branches/">Branches</a>', '<a href="branches/" aria-current="page">Branches</a>');
  result.set('branches/index.html', routeHtml(branches, 1));
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sources = new Map();
  const check = process.argv.includes('--check');
  for (const page of pages) {
    const name = page + '.html';
    const old = await readFile(resolve(root, name), 'utf8');
    const updated = cleanLinks(old);
    if (old !== updated && !check) await writeFile(resolve(root, name), updated);
    if (old !== updated && check) throw Error('Unclean links in ' + name);
    sources.set(name, updated);
  }
  for (const name of ['templates/header.html', 'templates/footer.html']) {
    const old = await readFile(resolve(root, name), 'utf8');
    const updated = cleanLinks(old);
    if (old !== updated && !check) await writeFile(resolve(root, name), updated);
    if (old !== updated && check) throw Error('Unclean links in ' + name);
  }
  for (const [name, html] of routeEntries(sources)) {
    const path = resolve(root, name);
    if (check) {
      if (await readFile(path, 'utf8') !== html) throw Error('Stale route: ' + name);
    } else {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, html);
    }
  }
}
