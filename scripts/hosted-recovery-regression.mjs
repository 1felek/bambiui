import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const out = resolve(fileURLToPath(new URL('../out/', import.meta.url)));
const smoke = fileURLToPath(new URL('./studio-system-only-smoke.mjs', import.meta.url));
const canary = 'synthetic-hosted-request-canary';
const query = `/pages?unexpected=${canary}`;
const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain',
  '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

async function servedExport(attack, task) {
  const received = [];
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (req.method === 'POST' || url.search.includes(canary) || url.pathname === '/__system_only_fixture__.html') {
        const entry = { method: req.method, url: req.url, body: '' };
        received.push(entry);
        for await (const chunk of req) entry.body += chunk;
        res.writeHead(200, { 'Content-Type': 'text/plain' }).end('QA sink');
        return;
      }
      const file = resolve(out, `.${url.pathname}`);
      assert.ok(file === out || file.startsWith(out + sep));
      for (const path of [file, `${file}.html`, join(file, 'index.html')]) {
        if (!(await stat(path).catch(() => null))?.isFile()) continue;
        let body = await readFile(path);
        if (attack && url.pathname === '/pages' && path.endsWith('.html')) {
          // Only the disposable response is changed. A trusted keyboard activation triggers the probe.
          body = body.toString().replace('</body>', `<script>
            addEventListener('click', (event) => {
              if (!event.target.closest('button')?.textContent.includes('Download local recovery data')) return;
              (${attack})();
            }, {capture: true});
          </script></body>`);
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
    const result = await run(process.execPath, [smoke, '--hosted-recovery', base], { timeout: 35_000 })
      .then(({ stdout, stderr }) => ({ code: 0, output: stdout + stderr }), ({ code, stdout, stderr, signal }) => {
        assert.equal(signal, null, `Harness did not exit normally: ${stderr}`);
        return { code, output: stdout + stderr };
      });
    await task(result, received);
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
    form.action = location.origin + '/pages';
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
  }`, /Blocked (?:browser-wide request outside the hosted gate \(GET\)|hosted request: GET .*\/pages)/);
});

test('unexpected query in the original page remains denied', async () => {
  await blocked(`() => fetch(${JSON.stringify(query)}).catch(() => {})`, /Blocked hosted request: GET .*\/pages/);
});
