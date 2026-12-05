import assert from 'node:assert/strict';
import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { extname, join } from 'node:path';

const assetExtensions = new Set(['.css', '.js', '.ttf', '.woff', '.woff2']);
const metadata = [
  '/apple-icon', '/favicon.ico', '/icon.svg', '/manifest.webmanifest',
  '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png',
];

// The export provides file names, not permission to inspect or learn URLs from the browser or host.
export async function loadHostedExport(out, routes) {
  try {
    assert.ok((await lstat(out)).isDirectory(), 'Expected a real static export directory');
    const root = await realpath(out);
    const paths = new Set(), payloads = new Set(), metadataAliases = new Map();
    const canonicalPath = path => /^\/(?:[!$\w.-]+\/)*[!$\w.-]+$/.test(path)
      && !path.split('/').some(segment => segment === '.' || segment === '..');
    async function requireFile(path) {
      const local = join(root, path);
      assert.ok((await lstat(local)).isFile() && await realpath(local) === local, `Expected a regular export file: ${path}`);
      return local;
    }
    function add(path, set = paths) {
      assert.ok(path === '/' || canonicalPath(path), `Unsupported export pathname: ${path}`);
      paths.add(path);
      set.add(path);
    }
    async function staticFiles(dir) {
      const local = join(root, dir);
      assert.equal(await realpath(local), local, `Unexpected symlink in static export: ${dir}`);
      for (const entry of await readdir(local, { withFileTypes: true })) {
        assert.ok(!entry.isSymbolicLink(), `Unexpected symlink in static export: ${dir}/${entry.name}`);
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) await staticFiles(path);
        else if (entry.isFile() && assetExtensions.has(extname(path))) add(path);
      }
    }
    await staticFiles('/_next/static');
    assert.ok(paths.size > 0, 'No static assets in the export');
    for (const path of metadata) { await requireFile(path); add(path); }
    for (const route of routes) {
      const stem = route === '/' ? '/index' : route;
      const html = await readFile(await requireFile(`${stem}.html`), 'utf8');
      add(route);
      await requireFile(`${stem}.txt`);
      add(`${stem}.txt`, payloads);
      for (const suffix of ['__next._tree.txt', '__next._full.txt']) await requireFile(`${route === '/' ? '' : route}/${suffix}`);
      const dir = route === '/' ? '' : route;
      for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
        if (!/^__next\..+\.txt$/.test(entry.name)) continue;
        const path = `${dir}/${entry.name}`;
        await requireFile(path);
        add(path, payloads);
      }
      for (const [, reference] of html.matchAll(/\b(?:href|src)="(\/[^" ]+)"/g)) {
        const [path, query] = reference.split(/\?(.*)/s);
        if (path.startsWith('/_next/static/')) assert.ok(paths.has(reference), `Missing or unsupported linked static asset: ${reference}`);
        if (metadata.includes(path) && query && /^[\w.-]+$/.test(query)) metadataAliases.set(reference, path);
      }
    }

    return (raw, base) => {
      if (!raw.startsWith(`${base}/`)) return null;
      const target = raw.slice(base.length);
      if (/[^\x21-\x7e]|[%#\\]/.test(target)) return null;
      // Check the raw path as delivered by Chromium, before URL parsing can normalize percent/dot segments.
      if (paths.has(target)) return target;
      if (metadataAliases.has(target)) return metadataAliases.get(target);
      const [path, query] = target.split(/\?(.*)/s);
      // Next's router adds a cache-busting marker to known RSC files. It is never sent upstream.
      return payloads.has(path) && /^_rsc(?:=[\w-]{16})?$/.test(query ?? '') ? path : null;
    };
  } catch (error) {
    throw new Error(`Trusted static export required at ${out}: ${error.message}. Build or obtain the matching export before running hosted recovery.`, { cause: error });
  }
}
