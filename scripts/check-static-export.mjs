import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'out');
const retained = new Map([
  ['/', 'Design systems for Base UI'], ['/roadmap', 'Design foundations for headless UI.'], ['/colors', 'Colors'], ['/typography', 'Typography'],
  ['/spacing', 'Shape &amp; spacing'], ['/pages', 'Local data recovery'], ['/examples/page-editor', 'Local data recovery'],
  ['/docs', 'Get started'], ['/architecture-preview', 'Native preview architecture'], ['/studio', 'Token studio'], ['/workspace', 'Base UI Studio'],
]);
const owned = ['button', 'input', 'switch', 'checkbox', 'badge', 'card', 'text'];
const retired = [
  ...owned.map(slug => `/${slug}`), '/develop', ...[...owned, 'colors', 'typography', 'spacing'].map(slug => `/develop/${slug}`),
  '/examples/account-settings', '/pages/nested', '/qa-unknown-route',
];
const distribution = [
  '/registry', '/registry.json', '/registry/index.json', '/registry/releases.json', '/bambiui-source',
  '/registry/releases/f8c9659b67ea08923f7300577db326c63baa61cad3b04e9576ae0b10c945a709/registry.json',
  '/registry/releases/9b259a9f59495ffa1b8b34cbe23f1b2d5f7070f853f181f50605f3b895c64dba/registry.json',
  '/registry/releases/c00703e4416ece7d2e4dacd687d953e8acdd0b1e14184d5888c3a139490a9b3b/registry.json',
  '/registry/releases/ec92dcd62687a1bc6f9e72fa5c2cee8e44be17b78a5db90527157150305ab590/registry.json',
  '/bambiui-source/catalog.49b3a42852a87cac55dc860e3ea8d8d5573cc9500cd90fdd9aa9bc6e6d6df7bc.json',
];
const images = new Map([
  ['/apple-icon', [180, 180]], ['/opengraph-image', [1200, 630]], ['/twitter-image', [1200, 630]],
  ['/icon-192.png', [192, 192]], ['/icon-512.png', [512, 512]], ['/icon-maskable-512.png', [512, 512]],
]);
const mime = new Map(Object.entries({
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
}));
const isMissing = error => ['ENOENT', 'ENOTDIR'].includes(error.code);
async function file(path) {
  try { return (await stat(path)).isFile(); }
  catch (error) { if (isMissing(error)) return false; throw error; }
}

async function localHost() {
  for (const path of ['packages/cli', 'registry', 'public/registry', 'public/registry.json', 'public/bambiui-source']) {
    await assert.rejects(stat(join(root, path)), isMissing, `Retired path exists in checkout: ${path}`);
  }
  assert.ok(await file(join(out, '404.html')), 'Build the static export before checking it');
  const files = await readdir(out, { recursive: true });
  const forbidden = /^(?:registry(?:[/._-]|$)|bambiui-source(?:[/._-]|$)|packages\/cli(?:\/|$)|[^/]*\.tgz$)|(?:^|\/)(?:composer|page-document|source-catalog-meta)(?:[/._-]|$)/i;
  assert.deepEqual(files.filter(path => forbidden.test(path)), [], 'No retired distribution or authoring artifacts');
  for (const route of [...retired, ...distribution]) {
    assert.ok(!files.some(name => [route.slice(1), `${route.slice(1)}.html`, `${route.slice(1)}.txt`].includes(name)), `Retired export: ${route}`);
  }
  console.log(`PASS scanned ${files.length} export entries; no retired artifacts`);
  const server = createServer(async (request, response) => {
    try {
      if (request.method !== 'GET') return response.writeHead(405).end();
      const pathname = new URL(request.url, 'http://localhost').pathname;
      const path = resolve(out, `.${pathname}`);
      if (path !== out && !path.startsWith(out + sep)) return response.writeHead(403).end();
      for (const candidate of [path, `${path}.html`, join(path, 'index.html')]) {
        if (await file(candidate)) {
          const type = images.has(pathname) ? 'image/png' : mime.get(extname(candidate)) || 'application/octet-stream';
          return response.writeHead(200, { 'Content-Type': type }).end(await readFile(candidate));
        }
      }
      response.writeHead(404, { 'Content-Type': 'text/html' }).end(await readFile(join(out, '404.html')));
    } catch (error) { console.error(error); response.writeHead(500).end(); }
  });
  await new Promise((ready, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', ready); });
  return server;
}

function preview(args) {
  if (!args.length) return null;
  assert.ok(args.length === 2 && args[0] === '--preview', 'Usage: check-static-export.mjs [--preview ORIGIN]');
  const url = new URL(args[1]);
  assert.ok(['http:', 'https:'].includes(url.protocol) && url.href === `${url.origin}/`, '--preview takes a bare HTTP(S) origin');
  return url.origin;
}

async function check(base, hosted) {
  async function get(path, expected, origin = base) {
    const url = origin + path;
    let response;
    try { response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10_000) }); }
    catch (error) { throw new Error(`GET ${url}: no HTTP response (${error.cause?.message || error.message}; 10s limit)`, { cause: error }); }
    console.log(`GET ${url} → ${response.status}`);
    if (!expected.includes(response.status)) {
      await response.body?.cancel();
      throw new Error(`GET ${url}: expected ${expected.join(' or ')}, got ${response.status}`);
    }
    return response;
  }
  const results = await Promise.allSettled([
    ...[...retained].map(async ([path, heading]) => {
      const response = await get(path, [200]);
      assert.match(response.headers.get('content-type') || '', /^text\/html\b/);
      const html = await response.text();
      assert.ok(html.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1] === heading, `${path}: expected heading ${heading}`);
      return [path, html];
    }),
    ...[...retired, ...distribution].map(async path => {
      const response = await get(path, hosted && distribution.includes(path) ? [404, 410] : [404]);
      await response.body?.cancel();
    }),
  ]);
  const errors = results.flatMap(result => result.status === 'rejected' ? [result.reason.message] : []);
  const html = results.find(result => result.status === 'fulfilled' && result.value?.[0] === '/')?.value[1];
  if (html) {
    const socialOrigin = process.env.EXPECTED_SOCIAL_ORIGIN ?? (hosted ? base : 'http://localhost:3000');
    async function pngCheck(path, width, height, url = new URL(path, base)) {
      const response = await get(url.pathname + url.search, [200], hosted ? url.origin : base);
      assert.match(response.headers.get('content-type') || '', /^image\/png\b/, path);
      const png = Buffer.from(await response.arrayBuffer());
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', path);
      assert.equal(png.toString('ascii', 12, 16), 'IHDR', path);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height], path);
    }
    const assetChecks = await Promise.allSettled([
        ...[...images].map(([path, [width, height]]) => pngCheck(path, width, height)),
        (async () => {
          assert.match(html, /<link rel="manifest" href="\/manifest\.webmanifest"/);
          for (const [attr, name, path] of [['property', 'og:image', '/opengraph-image'], ['name', 'twitter:image', '/twitter-image']]) {
            const content = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]+)"`))?.[1];
            assert.ok(content, `Landing declares ${name}`);
            const image = new URL(content);
            assert.equal(image.pathname, path);
            assert.equal(image.origin, socialOrigin, `${name}: unexpected declared social image origin`);
            assert.ok(!image.username && !image.password && !image.hash, `${name}: invalid social image URL`);
            await pngCheck(path, ...images.get(path), image);
          }
          const response = await get('/manifest.webmanifest', [200]);
          assert.match(response.headers.get('content-type') || '', /^application\/manifest\+json\b/);
          const manifest = await response.json();
          assert.equal(manifest.name, 'bambiui');
          assert.equal(manifest.start_url, '/');
          assert.deepEqual(manifest.icons.map(icon => icon.src), ['/icon.svg', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png']);
          assert.equal(manifest.icons.at(-1).purpose, 'maskable');
        })(),
        ...['/icon.svg', '/favicon.ico', html.match(/<link rel="stylesheet" href="(\/_next\/static\/[^"?]+\.css)"/)?.[1], html.match(/<script src="(\/_next\/static\/[^"?]+\.js)"/)?.[1]].map(async path => {
          assert.ok(path, 'Landing links to emitted CSS and JavaScript');
          const response = await get(path, [200]);
          const contents = Buffer.from(await response.arrayBuffer());
          if (path === '/icon.svg') assert.match(contents.toString(), /<svg\b/);
          else if (path === '/favicon.ico') assert.equal(contents.subarray(0, 4).toString('hex'), '00000100');
          else assert.ok(contents.length > 0 && !contents.toString().startsWith('<!DOCTYPE html>'), path);
        }),
    ]);
    errors.push(...assetChecks.flatMap(result => result.status === 'rejected' ? [result.reason.message] : []));
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`PASS ${retained.size} retained routes, ${retired.length} retired/unknown routes, ${distribution.length} retired distribution paths, and metadata/static assets`);
}

const hosted = preview(process.argv.slice(2));
const server = hosted ? null : await localHost();
try { await check(hosted ?? `http://127.0.0.1:${server.address().port}`, Boolean(hosted)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
finally { if (server) await new Promise(done => server.close(done)); }
