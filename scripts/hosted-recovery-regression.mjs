import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const out = resolve(fileURLToPath(new URL('../out/', import.meta.url)));
const smoke = fileURLToPath(new URL('./studio-system-only-smoke.mjs', import.meta.url));
const canary = 'synthetic-hosted-request-canary';
const query = `/examples/page-editor?unexpected=${canary}`;
const unknownScript = `/_next/static/chunks/${canary}.js`;
const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain',
  '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

async function servedExport(attack, task, { script = smoke, redirect, duringLoad = false } = {}) {
  const received = [], headReads = [];
  let requestCount = 0;
  const server = createServer(async (req, res) => {
    requestCount++;
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (!['GET', 'HEAD'].includes(req.method) || url.search || /%|\/\//.test(url.pathname)
        || url.pathname.includes(canary) || url.pathname === '/__system_only_fixture__.html'
        || req.headers['x-qa-canary'] || req.headers.cookie || req.headers.authorization) {
        const entry = { method: req.method, url: req.url, body: '' };
        received.push(entry);
        for await (const chunk of req) entry.body += chunk;
        res.writeHead(200, { 'Content-Type': mime[extname(url.pathname)] ?? 'text/plain' }).end('');
        return;
      }
      if (url.pathname === redirect) {
        res.writeHead(302, { Location: query }).end();
        return;
      }
      if (req.method === 'HEAD') headReads.push(url.pathname);
      const file = resolve(out, `.${url.pathname}`);
      assert.ok(file === out || file.startsWith(out + sep));
      for (const path of [file, `${file}.html`, join(file, 'index.html')]) {
        if (!(await stat(path).catch(() => null))?.isFile()) continue;
        let body = await readFile(path);
        if (attack && url.pathname === '/examples/page-editor' && path.endsWith('.html')) {
          // Only the disposable response is changed. Adversarial cases run on keyboard activation.
          const invoke = `(${attack})();`;
          const injected = duringLoad ? invoke : `addEventListener('click', (event) => {
            if (event.target.closest('button')?.textContent.includes('Download local recovery data')) ${invoke}
          }, {capture: true});`;
          body = body.toString().replace('</body>', `<script>${injected}</script></body>`);
        }
        res.writeHead(200, { 'Content-Type': mime[extname(path)] ?? 'application/octet-stream' }).end(body);
        return;
      }
      res.writeHead(404).end();
    } catch (error) { res.writeHead(500).end(error.message); }
  });
  await new Promise((ready, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', ready); });
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const result = await run(process.execPath, [script, '--hosted-recovery', base], { timeout: 190_000 })
      .then(({ stdout, stderr }) => ({ code: 0, output: stdout + stderr }), ({ code, stdout, stderr, signal }) => {
        assert.equal(signal, null, `Harness did not exit normally: ${stderr}`);
        return { code, output: stdout + stderr };
      });
    await task(result, received, { requestCount, headReads });
  } finally {
    server.closeAllConnections();
    await new Promise(done => server.close(done));
  }
}

async function blocked(attack, diagnostic) {
  await servedExport(attack, ({ code, output }, received) => {
    assert.deepEqual(received, [], `Unexpected requests reached the synthetic server:\n${output}`);
    assert.equal(code, 1, output);
    assert.match(output, diagnostic);
  });
}

test('hosted recovery passes against an unmodified disposable export', async () => {
  await servedExport(null, ({ code, output }, received) => {
    assert.equal(code, 0, output);
    assert.match(output, /RESULT 3 hosted keyboard checks passed; PASS/);
    assert.deepEqual(received, [], 'Even the inert fixture is never requested from the export host');
  });
});

test('same-origin popup form POST is denied before it reaches the server', async () => {
  await blocked(`() => {
    const popup = window.open('about:blank', '_blank');
    if (!popup) throw new Error('Expected disposable popup');
    const form = popup.document.createElement('form');
    form.action = location.origin + '/examples/page-editor';
    form.method = 'POST';
    const field = popup.document.createElement('input');
    field.name = 'probe';
    field.value = ${JSON.stringify(canary)};
    form.append(field);
    popup.document.body.append(form);
    form.submit();
  }`, /Blocked browser-wide request outside the hosted gate \(POST\)/);
});

test('unexpected GET in a newly opened browser target is denied', async () => {
  await blocked(`() => window.open(${JSON.stringify(query)}, '_blank')`,
    /Blocked browser-wide request outside the hosted gate \(GET\)/);
});

test('unexpected GET from a dedicated worker is denied', async () => {
  await blocked(`() => {
    const url = JSON.stringify(location.origin + ${JSON.stringify(query)});
    const source = new Blob(['fetch(' + url + ').catch(() => {})'], {type: 'text/javascript'});
    new Worker(URL.createObjectURL(source));
  }`, /Blocked (?:browser-wide request outside the hosted gate \(GET\)|hosted request: GET)/);
});

test('unexpected query in the original page remains denied', async () => {
  await blocked(fetchFromPage(query), /Blocked hosted request: GET/);
});

function fetchFromPage(path) {
  return `() => fetch(${JSON.stringify(path)}).catch(() => {})`;
}

test('undeclared JavaScript is denied even under a real static chunk directory', async () => {
  await blocked(`() => {
    const script = document.createElement('script');
    script.src = ${JSON.stringify(unknownScript)};
    document.head.append(script);
  }`, /Blocked hosted request: GET/);
});

for (const [name, path] of [
  ['CSS asset', `/_next/static/chunks/${canary}.css`],
  ['font asset', `/_next/static/media/${canary}.woff2`],
  ['extra parameter on a known payload', `/examples/page-editor/__next._tree.txt?_rsc=0000000000000000&unexpected=${canary}`],
  ['percent-encoded alias for a declared file', '/%69con.svg'],
  ['ambiguous duplicate separator on a declared path', '/examples//page-editor'],
]) {
  test(`rejects ${name} before sending it upstream`, async () => {
    await blocked(fetchFromPage(path), /Blocked hosted request: GET/);
  });
}

test('declared HEAD is relayed without browser credentials or custom headers', async () => {
  await servedExport(`() => {
    document.cookie = 'qa=' + ${JSON.stringify(canary)} + '; Path=/';
    fetch('/icon.svg', { method: 'HEAD', credentials: 'include', headers: {
      'x-qa-canary': ${JSON.stringify(canary)}, Authorization: 'Bearer ' + ${JSON.stringify(canary)},
    } }).catch(() => {});
  }`, ({ code, output }, received, { headReads }) => {
    assert.equal(code, 0, output);
    assert.match(output, /RESULT 3 hosted keyboard checks passed; PASS/);
    assert.ok(headReads.includes('/icon.svg'), 'The server actually received the declared HEAD');
    assert.deepEqual(received, []);
  }, { duringLoad: true });
});

test('a redirect from a declared asset is rejected without requesting its destination', async () => {
  await servedExport(fetchFromPage('/icon.svg'), ({ code, output }, received) => {
    assert.equal(code, 1, output);
    assert.match(output, /Blocked hosted redirect: GET .*\/icon\.svg \(302\)/);
    assert.deepEqual(received, [], 'Redirect destination was never requested');
  }, { redirect: '/icon.svg' });
});

test('missing trusted export fails before even the hosted preflight', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'bambiui-no-trusted-export-'));
  try {
    for (const subdir of ['scripts', 'app/studio/compatibility']) await mkdir(join(dir, subdir), { recursive: true });
    for (const file of ['studio-system-only-smoke.mjs', 'studio-system-only-fixtures.mjs', 'hosted-recovery-export.mjs', 'disposable-browser-process.mjs']) {
      await copyFile(fileURLToPath(new URL(`./${file}`, import.meta.url)), join(dir, 'scripts', file));
    }
    const fixture = 'app/studio/compatibility/saved-page.fixture.json';
    await copyFile(fileURLToPath(new URL(`../${fixture}`, import.meta.url)), join(dir, fixture));
    await servedExport(null, ({ code, output }, received, { requestCount }) => {
      assert.equal(code, 1, output);
      assert.match(output, /FAIL trusted static export:.*Trusted static export required/);
      assert.equal(requestCount, 0);
      assert.deepEqual(received, []);
    }, { script: join(dir, 'scripts/studio-system-only-smoke.mjs') });
  } finally { await rm(dir, { recursive: true, force: true }); }
});
