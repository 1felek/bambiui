#!/usr/bin/env node
// Default: coordinator-built out/. --preview: HTTP-only. --hosted-recovery: direct keyboard recovery on authorized Pages/loopback.
// Never builds or generates sources. Node 22.18+, Chrome (CHROME_PATH overrides macOS default), native CDP; synthetic data only.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readdir, readFile, realpath, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { spawnDisposableBrowser, stopDisposableBrowser } from './disposable-browser-process.mjs';
import { keys, recoveryFixture, recoveryRecords, roadmapCanary } from './studio-system-only-fixtures.mjs';

const root = fileURLToPath(new URL('../out/', import.meta.url));
const fixturePath = '/__system_only_fixture__.html';
const fixtureHtml = '<!doctype html><title>Disposable QA storage setup</title>';
const recoveryName = 'bambiui-local-recovery.json';
const foundations = { '/colors': 'Colors', '/typography': 'Typography', '/spacing': 'Shape & spacing' };
const recoveryPaths = ['/pages', '/examples/page-editor'];
const retained = ['/', ...Object.keys(foundations), ...recoveryPaths];
const owned = ['button', 'input', 'switch', 'checkbox', 'badge', 'card', 'text'];
const retired = ['/develop', ...[...owned, 'colors', 'typography', 'spacing'].map(slug => `/develop/${slug}`),
  ...owned.map(slug => `/${slug}`), '/examples/account-settings'];
const missing = [...retired, '/pages/nested', '/qa-unknown-route'];
const oldDom = '[data-component-matrix], [data-component-playground], .system-switcher, .view-switch, '
  + '[aria-label="New project name"], [aria-label="Page canvas"], [aria-label="Interactive frame canvas"], '
  + '#project-inspector, [aria-label="Project layers and assets"], [aria-label="Insert palette"]';
const q = selector => `document.querySelector(${JSON.stringify(selector)})`;
const named = (selector, name) => `qaNamed(${JSON.stringify(selector)}, ${JSON.stringify(name)})`;
const recoveryButton = named('button', 'Download local recovery data');
let server, denyProxy, chrome, profile, downloadPath, origin, debuggingPort, mainSession, stage = 'startup', checks = 0, stopping = false;
let auditHostedTraffic = false;
const sessions = new Set(), errors = [], downloads = [], downloadStarts = [], requests = [];
const auditKey = 'bambiui.qa.system-only.audit';
const readAuditKey = 'bambiui.qa.system-only.read-audit';
let checkedReads = 0;
const abort = new AbortController();
const deadline = Date.now() + 180_000;
const watchdog = setTimeout(() => {
  abort.abort();
  for (const session of sessions) session.fail(new Error(`Smoke exceeded 180 seconds during ${stage}`));
}, 180_000);

// Audit attempts, even no-ops and writes later undone. sessionStorage keeps the log across reloads.
// Only the inert fixture document is exempt; it runs no application scripts.
const instrumentation = `(() => {
  if (location.pathname === ${JSON.stringify(fixturePath)}) return;
  const auditKey = ${JSON.stringify(auditKey)};
  const readAuditKey = ${JSON.stringify(readAuditKey)};
  const { getItem, setItem, key } = Storage.prototype;
  const length = Object.getOwnPropertyDescriptor(Storage.prototype, 'length');
  const logAttempt = (audit, operation, key) => {
    const log = JSON.parse(getItem.call(sessionStorage, audit) || '[]');
    log.push({ operation, key, path: location.pathname });
    setItem.call(sessionStorage, audit, JSON.stringify(log));
  };
  window.qa = { storageEvents: [], focusEvents: [], failedReads: 0 };
  // Harness comparisons bypass both the app audit and the controlled read failure.
  qa.localSnapshot = () => Object.fromEntries(Object.keys(localStorage).map(name => [name, getItem.call(localStorage, name)]));
  qa.readAudit = () => JSON.parse(getItem.call(sessionStorage, readAuditKey) || '[]');
  for (const operation of ['setItem', 'removeItem', 'clear']) {
    const original = Storage.prototype[operation];
    Storage.prototype[operation] = function (...args) {
      if (this === localStorage) {
        logAttempt(auditKey, operation, operation === 'clear' ? null : String(args[0]));
      }
      return original.apply(this, args);
    };
  }
  Storage.prototype.getItem = function (...args) {
    if (this === localStorage) {
      const name = String(args[0]);
      logAttempt(readAuditKey, 'getItem', name);
      if (qa.failKey === name) {
        qa.failedReads++;
        throw new DOMException('QA controlled read failure', 'SecurityError');
      }
    }
    return getItem.apply(this, args);
  };
  Storage.prototype.key = function (...args) {
    const name = key.apply(this, args);
    if (this === localStorage) logAttempt(readAuditKey, 'key', name);
    return name;
  };
  Object.defineProperty(Storage.prototype, 'length', { ...length, get() {
    if (this === localStorage) logAttempt(readAuditKey, 'length', null);
    return length.get.call(this);
  } });
  addEventListener('storage', e => {
    if (e.storageArea === localStorage) qa.storageEvents.push({ key: e.key, oldValue: e.oldValue, newValue: e.newValue, url: e.url, trusted: e.isTrusted });
  });
  for (const event of ['focus', 'blur']) addEventListener(event, e => {
    if (e.target === window && e.isTrusted) qa.focusEvents.push(event);
  });
  const labelText = label => {
    const copy = label.cloneNode(true);
    copy.querySelectorAll('input,select,textarea,[aria-hidden="true"]').forEach(control => control.remove());
    return copy.textContent;
  };
  window.qaNamed = (selector, name) => [...document.querySelectorAll(selector)].find(e => {
    const refs = (e.getAttribute('aria-labelledby') || '').trim().split(/\\s+/).filter(Boolean);
    const label = refs.map(id => document.getElementById(id)?.textContent).filter(Boolean).join(' ')
      || e.getAttribute('aria-label') || [...(e.labels || [])].map(labelText).join(' ') || e.textContent;
    return label.trim().replace(/\\s+/g, ' ') === name;
  });
})()`;

async function bounded(promise, label, ms = 7000) {
  let timer;
  try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${label} timed out during ${stage}`)), ms); })]); }
  finally { clearTimeout(timer); }
}
async function connect(url, { intercept, browser = false } = {}) {
  const socket = new WebSocket(url), pending = new Map();
  let sequence = 0;
  const session = {
    socket, documents: new Map(),
    fail(error) { for (const task of pending.values()) { clearTimeout(task.timer); task.reject(error); } pending.clear(); },
    send(method, params = {}) {
      if (abort.signal.aborted || socket.readyState !== WebSocket.OPEN) return Promise.reject(new Error(`CDP unavailable: ${method}`));
      return new Promise((resolve, reject) => {
        const id = ++sequence, timer = setTimeout(() => { pending.delete(id); reject(new Error(`CDP timeout: ${method} during ${stage}`)); }, 7000);
        pending.set(id, { resolve, reject, timer });
        try { socket.send(JSON.stringify({ id, method, params })); } catch (error) { clearTimeout(timer); pending.delete(id); reject(error); }
      });
    },
    async evaluate(expression) {
      const { result, exceptionDetails } = await session.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    },
  };
  sessions.add(session);
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const task = pending.get(message.id); if (!task) return;
      pending.delete(message.id); clearTimeout(task.timer);
      if (message.error) task.reject(new Error(JSON.stringify(message.error))); else task.resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    else if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) errors.push(message.params.args.map(arg => arg.value ?? arg.description).join(' '));
    else if (message.method === 'Page.javascriptDialogOpening') {
      errors.push(`Unexpected dialog: ${message.params.message}`);
      session.send('Page.handleJavaScriptDialog', { accept: false }).catch(error => errors.push(String(error)));
    } else if (message.method === 'Browser.downloadWillBegin') downloadStarts.push(message.params);
    else if (message.method === 'Browser.downloadProgress' && message.params.state !== 'inProgress') downloads.push(message.params);
    else if (message.method === 'Network.responseReceived' && message.params.type === 'Document') session.documents.set(message.params.loaderId, message.params.response.status);
    else if (message.method === 'Network.requestWillBeSent') requests.push({ url: message.params.request.url, method: message.params.request.method, type: message.params.type });
    else if (message.method === 'Fetch.requestPaused' && intercept) {
      intercept(session, message.params).catch(error => errors.push(`Hosted request interception: ${error.message}`));
    }
  });
  socket.addEventListener('close', () => { if (!stopping) session.fail(new Error(`CDP closed during ${stage}`)); });
  await bounded(new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); }), 'CDP connection');
  if (!browser) {
    await session.send('Runtime.enable'); await session.send('Page.enable'); await session.send('Network.enable');
    if (intercept) await session.send('Fetch.enable', { patterns: [{ urlPattern: 'http://*' }, { urlPattern: 'https://*' }] });
  }
  return session;
}
async function wait(session, expression, label = expression) {
  const until = Math.min(deadline, Date.now() + 8000);
  do {
    assert.deepEqual(errors, [], `Browser errors during ${stage}`);
    if (await session.evaluate(`Boolean(${expression})`)) return;
    await delay(60);
  } while (!abort.signal.aborted && Date.now() < until);
  throw new Error(`Timed out during ${stage}: ${label}`);
}
async function waitUntil(predicate, label) {
  const until = Math.min(deadline, Date.now() + 8000);
  do { if (await predicate()) return; await delay(60); } while (!abort.signal.aborted && Date.now() < until);
  throw new Error(`Timed out during ${stage}: ${label}`);
}
async function key(session, name, modifiers = 0, commands) {
  const windowsVirtualKeyCode = { Tab: 9, Enter: 13, Escape: 27, a: 65 }[name];
  await session.send('Input.dispatchKeyEvent', { type: 'keyDown', key: name, code: name === 'a' ? 'KeyA' : name, windowsVirtualKeyCode, modifiers, ...(name === 'Enter' ? { text: '\r' } : {}), ...(commands ? { commands } : {}) });
  await session.send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, windowsVirtualKeyCode, modifiers });
}
async function startLocalServer() {
  for (const file of ['index.html', 'colors.html', 'typography.html', 'spacing.html', 'pages.html', 'examples/page-editor.html', '404.html']) await stat(resolve(root, file));
  const realRoot = await realpath(root);
  const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
  server = createServer(async (req, res) => {
    try {
      if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (pathname === fixturePath) { res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' }).end(fixtureHtml); return; }
      const path = resolve(realRoot, '.' + pathname);
      if (path !== realRoot && !path.startsWith(realRoot + sep)) { res.writeHead(403).end(); return; }
      // Exact pathname only: /pages/nested never falls back to pages.html.
      const candidates = [path, ...(extname(path) ? [] : [path + '.html', resolve(path, 'index.html')])];
      let body, chosen;
      for (const candidate of candidates) {
        try {
          const actual = await realpath(candidate);
          if (!actual.startsWith(realRoot + sep)) continue;
          if (!(await stat(actual)).isFile()) continue;
          body = await readFile(actual); chosen = actual; break;
        } catch (error) { if (!['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) throw error; }
      }
      const status = chosen ? 200 : 404;
      if (!chosen) { chosen = resolve(realRoot, '404.html'); body = await readFile(chosen); }
      res.writeHead(status, { 'Content-Type': mime[extname(chosen)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(req.method === 'HEAD' ? undefined : body);
    } catch (error) { errors.push(`Static host: ${error.message}`); res.writeHead(500).end('QA host error'); }
  });
  await bounded(new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); }), 'static host startup');
  origin = `http://127.0.0.1:${server.address().port}`;
}

function hostedAsset({ pathname, search }) {
  const rscQuery = !search || /^\?_rsc(?:=[\w-]{0,24})?$/.test(search);
  const route = retained.includes(pathname) || retained.some(path => path !== '/' && pathname === `${path}.txt`);
  const segment = /^__next\.(?:_(?:tree|full)|[!$\w.-]+\.__PAGE__)\.txt$/.test(pathname.split('/').at(-1));
  const segmentParent = pathname.slice(0, pathname.lastIndexOf('/')) || '/';
  return (route || segment && retained.includes(segmentParent)) && rscQuery
    || !search && (/^\/_next\/static\/[\w./-]+\.(?:css|js|ttf|woff2?)$/.test(pathname) || pathname === '/manifest.webmanifest')
    || /^\/(?:favicon\.ico|icon\.svg|apple-icon)$/.test(pathname) && (!search || /^\?[\w.-]{1,48}$/.test(search));
}

function hostedRequests(base) {
  let fixtureAvailable = true;
  return async (session, { requestId, request, resourceType, redirectedRequestId }) => {
    const url = new URL(request.url);
    const fixture = fixtureAvailable && url.href === base + fixturePath && resourceType === 'Document' && request.method === 'GET' && !redirectedRequestId;
    if (fixture) {
      fixtureAvailable = false;
      await session.send('Fetch.fulfillRequest', {
        requestId, responseCode: 200, responseHeaders: [
          { name: 'Content-Type', value: 'text/html; charset=utf-8' },
          { name: 'Cache-Control', value: 'no-store' },
          { name: 'Content-Security-Policy', value: "default-src 'none'" },
        ], body: Buffer.from(fixtureHtml).toString('base64'),
      });
    } else if (url.origin === base && !url.username && !url.password && ['GET', 'HEAD'].includes(request.method)
      && !request.hasPostData && !redirectedRequestId && hostedAsset(url)) {
      // Node retrieves only static resources: no browser headers, credentials, body or redirects.
      const response = await fetch(url, {
        method: request.method, redirect: 'manual', signal: AbortSignal.any([abort.signal, AbortSignal.timeout(5000)]),
      });
      if (response.status >= 300 && response.status < 400) {
        await response.body?.cancel();
        errors.push(`Blocked hosted redirect: ${request.method} ${url.origin}${url.pathname} (${response.status})`);
        await session.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
        return;
      }
      const responseHeaders = ['content-type', 'content-security-policy', 'x-content-type-options']
        .filter(name => response.headers.has(name)).map(name => ({ name, value: response.headers.get(name) }));
      await session.send('Fetch.fulfillRequest', {
        requestId, responseCode: response.status, responseHeaders,
        body: Buffer.from(await response.arrayBuffer()).toString('base64'),
      });
    } else {
      errors.push(`Blocked hosted request: ${request.method} ${url.origin}${url.pathname}${redirectedRequestId ? ' (redirect)' : ''}`);
      await session.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' });
    }
  };
}

async function startDenyProxy() {
  // A no-forwarding proxy on the test browser context covers all its targets, even without CDP.
  // Do not log request URLs, query strings or bodies that may contain fixture values.
  const deny = method => {
    // Startup services can attempt connections while only the inert document exists. Deny those too.
    if (auditHostedTraffic) errors.push(`Blocked browser-wide request outside the hosted gate (${method})`);
  };
  denyProxy = createServer((request, response) => {
    deny(request.method);
    response.writeHead(403, { Connection: 'close' }).end();
  });
  for (const event of ['connect', 'upgrade']) {
    denyProxy.on(event, (request, socket) => {
      deny(request.method);
      socket.on('error', () => socket.destroy());
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    });
  }
  await bounded(new Promise((resolve, reject) => {
    denyProxy.once('error', reject);
    denyProxy.listen(0, '127.0.0.1', resolve);
  }), 'hosted deny proxy startup');
  return `http://127.0.0.1:${denyProxy.address().port}`;
}

async function startBrowser(hosted) {
  assert.equal(typeof WebSocket, 'function', 'Node 22.18+ with native WebSocket is required');
  profile = await mkdtemp(resolve(tmpdir(), 'bambiui-system-only-'));
  downloadPath = await mkdtemp(resolve(profile, 'downloads-'));
  // Default-context Chromium services cannot reach the network or pollute the test context audit.
  const hostedFlags = hosted ? [
    '--proxy-bypass-list=<-loopback>', '--disable-quic', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp',
    '--disable-features=PreconnectToSearch,NewTabPagePreconnect,OptimizationHints,OptimizationGuideModelDownloading',
  ] : [];
  chrome = spawnDisposableBrowser(process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--proxy-server=http://127.0.0.1:9', ...hostedFlags, 'about:blank']);
  let stderr = '', spawnError;
  chrome.once('error', error => { spawnError = error; }); chrome.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-4000); });
  await waitUntil(async () => {
    if (spawnError) throw spawnError;
    assert.equal(chrome.exitCode, null, stderr);
    try { debuggingPort = Number((await readFile(resolve(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); } catch { return false; }
    return !!debuggingPort;
  }, 'Chrome debugging port');
  const cdp = path => fetch(`http://127.0.0.1:${debuggingPort}/json/${path}`, { signal: AbortSignal.timeout(5000) }).then(r => r.json());
  let targetId, browserContextId;
  if (hosted) {
    const browser = await connect((await cdp('version')).webSocketDebuggerUrl, { browser: true });
    ({ browserContextId } = await browser.send('Target.createBrowserContext', {
      disposeOnDetach: true, proxyServer: await startDenyProxy(), proxyBypassList: '<-loopback>',
    }));
    ({ targetId } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId }));
  }
  const target = (await cdp('list')).find(target => target.type === 'page' && (!targetId || target.id === targetId));
  assert.ok(target);
  const main = await connect(target.webSocketDebuggerUrl, { intercept: hosted && hostedRequests(hosted) });
  mainSession = main;
  await main.send('Page.addScriptToEvaluateOnNewDocument', { source: instrumentation });
  await main.send('Browser.setDownloadBehavior', { behavior: 'allowAndName', browserContextId, downloadPath, eventsEnabled: true });
  await main.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await main.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  return main;
}

async function httpRoutes(base) {
  const results = await Promise.all([...retained, ...missing].map(async path => {
    const expected = retained.includes(path) ? 200 : 404;
    const response = await fetch(base + path, { redirect: 'manual', signal: AbortSignal.timeout(10_000) });
    await response.body?.cancel();
    return { path, expected, actual: response.status };
  }));
  const mismatches = results.filter(({ actual, expected }) => actual !== expected);
  if (mismatches.length) throw new Error(mismatches.map(({ path, actual, expected }) => `GET ${path}: ${actual}, expected ${expected}`).join('\n'));
  console.log(`PASS direct HTTP GET: ${retained.length} retained routes return 200; ${missing.length} retired/unknown routes return 404`);
}

function options(args) {
  if (!args.length) return {};
  const [mode, value] = args;
  assert.ok(args.length === 2 && ['--preview', '--hosted-recovery'].includes(mode),
    'Usage: studio-system-only-smoke.mjs [--preview ORIGIN | --hosted-recovery ORIGIN]');
  const url = new URL(value);
  assert.ok(['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && url.href === `${url.origin}/`,
    `${mode} takes an HTTP(S) origin only (no credentials, path, query or fragment)`);
  if (mode === '--hosted-recovery') {
    assert.ok((url.protocol === 'https:' && !url.port && url.hostname.endsWith('.pages.dev'))
      || ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname),
    '--hosted-recovery requires an authorized HTTPS Cloudflare Pages deployment origin (*.pages.dev) or loopback for QA; no custom domains');
  }
  return { mode, base: url.origin };
}

async function hostedPreflight(base) {
  await Promise.all(recoveryPaths.map(async path => {
    const url = base + path;
    let response;
    try {
      response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10_000) });
    } catch (error) {
      throw new Error(`GET ${url} failed (10s limit): ${error.cause?.message || error.message}. Check the exact authorized deployment's reachability; Chrome was not started.`, { cause: error });
    }
    await response.body?.cancel();
    assert.equal(response.status, 200, `GET ${url} must return 200 directly (no redirects or fallback origin)`);
    console.log(`PASS direct HTTP GET ${url}: 200`);
  }));
}

const settle = session => session.evaluate(`document.visibilityState === 'hidden'
  ? new Promise(resolve => setTimeout(resolve, 50))
  : new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))`);

async function navigate(session, path, status = 200) {
  const before = await session.evaluate('performance.timeOrigin');
  const result = await session.send('Page.navigate', { url: origin + path });
  assert.equal(result.errorText, undefined, `Navigate ${origin + path}: ${result.errorText || ''}`);
  await wait(session, `performance.timeOrigin !== ${before} && document.readyState === 'complete'`, `load ${path}`);
  assert.equal(await session.evaluate('location.href'), origin + path, 'Exact direct document URL');
  assert.equal(session.documents.get(result.loaderId), status, `Main document HTTP status for ${path}`);
  await settle(session);
}

async function seed(session, entries) {
  await navigate(session, fixturePath);
  // This is a freshly created profile. Seed only via the inert same-origin response.
  assert.equal(await session.evaluate('localStorage.length'), 0, 'Do not seed over existing storage');
  await session.evaluate(`for (const [key, raw] of Object.entries(${JSON.stringify(entries)})) localStorage.setItem(key, raw)`);
}

async function unchanged(session, entries) {
  await settle(session);
  assert.equal(await session.evaluate('typeof qa'), 'object', 'Pre-document audit probe installed');
  assert.deepEqual(await session.evaluate(`JSON.parse(sessionStorage.getItem(${JSON.stringify(auditKey)}) || '[]')`), [], 'Application attempted localStorage writes');
  assert.deepEqual(await session.evaluate('qa.localSnapshot()'), entries, 'Exact localStorage key set and raw strings');
  await noLegacyReads(session);
}

async function readAuditSinceCheckpoint(session) {
  const log = await session.evaluate('qa.readAudit()');
  assert.ok(log.length >= checkedReads, 'Read audit survives document navigation');
  const unread = log.slice(checkedReads);
  checkedReads = log.length;
  return unread;
}

async function noLegacyReads(session) {
  const unread = await readAuditSinceCheckpoint(session);
  const unexpected = unread.filter(({ operation, key, path }) =>
    !(operation === 'getItem' && key === keys.roadmap && path === '/'));
  assert.deepEqual(unexpected, [], 'No localStorage reads or enumeration outside explicit recovery (except the landing roadmap key)');
}

async function activateCapture(session, entries, blockedKey) {
  await tabTo(session, recoveryButton, 'Download local recovery data');
  await settle(session);
  await noLegacyReads(session); // Reaching/focusing the button is not an explicit capture.
  const path = await session.evaluate('location.pathname');
  await key(session, 'Enter');
  // The click handler captures synchronously, before download completion or failure UI checks.
  const reads = await readAuditSinceCheckpoint(session);
  assert.ok(reads.every(entry => entry.path === path), 'Capture reads stay on the activated recovery route');
  const allowed = recoveryRecords(entries).map(({ key }) => key);
  const sweeps = blockedKey ? 1 : 2;
  const expectedReads = blockedKey ? allowed.slice(0, allowed.indexOf(blockedKey) + 1) : [...allowed, ...allowed];
  assert.deepEqual(reads.filter(e => e.operation === 'getItem').map(e => e.key), expectedReads,
    'Recovery reads only allowlisted values, rechecks on success and stops at the blocked read on failure');
  const allKeys = Object.keys(entries).sort();
  assert.deepEqual(reads.filter(e => e.operation === 'key').map(e => e.key).sort(),
    Array.from({ length: sweeps }, () => allKeys).flat().sort(), 'Recovery enumerates keys for each capture sweep');
  assert.equal(reads.filter(e => e.operation === 'length').length, 2 * sweeps, 'Recovery bounds each enumeration with length checks');
}

async function noAuthoring(session) {
  assert.equal(await session.evaluate(`!!${q(oldDom)}`), false, 'No legacy authoring DOM, including hidden controls');
  assert.deepEqual(await session.evaluate(`(() => {
    const routes = new Set(${JSON.stringify(retired)});
    const retiredAction = /^(Develop|Project|New project|Create project|Create or open a project|Delete current system|Create system|Duplicate system|Import system|Export tokens|Download System JSON|Save page|Import page|Export page)$/i;
    return [...document.querySelectorAll('a,button,[role="button"],[role="menuitem"]')].filter(e => {
      const url = e.matches('a[href]') ? new URL(e.href) : null;
      const path = url?.origin === location.origin ? url.pathname.replace(/\\/$/, '') : '';
      return routes.has(path) || retiredAction.test((e.getAttribute('aria-label') || e.textContent).trim());
    }).map(e => e.getAttribute('href') || e.textContent.trim());
  })()`), [], 'No links to retired surfaces or legacy authoring actions');
}

async function heading(session, path, title) {
  await wait(session, `location.pathname === ${JSON.stringify(path)} && (${named('h1', title)})?.checkVisibility()`, `${path} heading: ${title}`);
  assert.deepEqual(await session.evaluate('[...document.querySelectorAll("h1")].map(e => e.textContent.trim())'), [title]);
  await noAuthoring(session);
}

async function assertAccessible(session, target, role, name) {
  await wait(session, `(${target})?.checkVisibility()`, name);
  const { result: { objectId } } = await session.send('Runtime.evaluate', { expression: target });
  assert.ok(objectId, name);
  try {
    const { nodes: [node] } = await session.send('Accessibility.getPartialAXTree', { objectId, fetchRelatives: false });
    assert.equal(node?.ignored, false, `${name} is in the accessibility tree`);
    assert.equal(node?.role?.value, role, name);
    assert.equal(node?.name?.value, name);
  } finally {
    await session.send('Runtime.releaseObject', { objectId });
  }
}

async function studio(session, path) {
  await heading(session, path, foundations[path]);
  await assertAccessible(session, named('a', 'Recover legacy local data'), 'link', 'Recover legacy local data');
}

async function recovery(session, path) {
  await heading(session, path, 'Local data recovery');
  await wait(session, `(${recoveryButton})?.checkVisibility() && !(${recoveryButton}).disabled`, 'enabled recovery download');
  await assertAccessible(session, recoveryButton, 'button', 'Download local recovery data');
  await assertAccessible(session, named('a', 'Open foundation studio'), 'link', 'Open foundation studio');
  assert.equal(await session.evaluate(`!!(${named('button', 'Reset preview')})`), false, 'No foundation editor mounted on recovery');
}

async function tabTo(session, target, label) {
  await wait(session, `(${target})?.checkVisibility()`, label);
  if (await session.evaluate(`document.activeElement === (${target})`)) return;
  for (let i = 0; i < 40; i++) {
    await key(session, 'Tab');
    if (await session.evaluate(`document.activeElement === (${target})`)) return;
  }
  throw new Error(`Not reachable by Tab: ${label}`);
}

async function activate(session, target, label) {
  await tabTo(session, target, label);
  await key(session, 'Enter');
}

async function editNative(session, selector, label, choose) {
  const target = named(selector, label);
  await tabTo(session, target, label);
  const before = await session.evaluate(`(${target}).value`);
  const next = await choose(before, target);
  assert.equal(typeof next, 'string', `${label}: expected an alternative native value`);
  assert.notEqual(next, before, `${label}: fixture must change the value`);
  // Drive the native control's input/change contract without automating the OS color picker.
  await session.evaluate(`(() => {
    const e = (${target});
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, ${JSON.stringify(next)});
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  return { target, before, next };
}

async function editText(session, label, next, commitKey) {
  const target = named('input[type="text"],input:not([type])', label);
  await tabTo(session, target, label);
  const before = await session.evaluate(`(${target}).value`);
  assert.notEqual(before, next);
  await key(session, 'a', 4, ['selectAll']);
  await session.send('Input.insertText', { text: next });
  await wait(session, `(${target}).value === ${JSON.stringify(next)}`, `${label} draft changed`);
  await key(session, commitKey);
  if (commitKey === 'Tab') assert.ok(await session.evaluate(`document.activeElement !== (${target})`), `${label} actually blurred`);
  return { target, before, next };
}

async function assertValues(session, fields, keyName) {
  await settle(session);
  for (const { target, [keyName]: value } of fields) {
    assert.equal(await session.evaluate(`(${target}).value`), value, `${keyName} value for ${target}`);
  }
}

async function reset(session, edited) {
  await assertValues(session, edited, 'next');
  await activate(session, named('button', 'Reset preview'), 'Reset preview');
  await assertValues(session, edited, 'before');
}

async function rendered(session, label, expression) {
  const section = named('section', label);
  await wait(session, `(${section})?.checkVisibility()`, label);
  await settle(session);
  return session.evaluate(`(section => ${expression})(${section})`);
}

const palettePreview = session => rendered(session, 'Generated colors', `({
  tokens: [...section.querySelectorAll('code')].map(e => e.textContent),
  swatches: [...section.querySelectorAll('li span[aria-hidden="true"]')].map(e => getComputedStyle(e).backgroundColor),
  background: getComputedStyle(section).backgroundColor,
  foreground: getComputedStyle(section).color,
})`);
const fontSizePreview = session => rendered(session, 'Typography specimen', `getComputedStyle(section.querySelector('p')).fontSize`);
const shapePreview = session => rendered(session, 'Shape and spacing specimen', `({
  radii: [...section.querySelectorAll(':scope > div > div')].map(e => getComputedStyle(e).borderRadius),
  gap: getComputedStyle(section.querySelector('div')).gap,
})`);

async function crossTab(main, entries) {
  const { targetId } = await main.send('Target.createTarget', { url: 'about:blank', background: true });
  const listResponse = await fetch(`http://127.0.0.1:${debuggingPort}/json/list`, { signal: AbortSignal.timeout(5000) });
  const target = (await listResponse.json()).find(item => item.id === targetId);
  assert.ok(target?.webSocketDebuggerUrl, 'Disposable writer target');
  const writer = await connect(target.webSocketDebuggerUrl);
  const storageKey = keys.systems;
  const replacement = `${entries[storageKey]}\n `;
  const set = raw => writer.evaluate(`localStorage.setItem(${JSON.stringify(storageKey)}, ${JSON.stringify(raw)})`);
  try {
    await main.send('Page.bringToFront');
    await wait(main, 'document.hasFocus()', 'Studio tab initially focused');
    await main.evaluate('qa.focusEvents.length = 0; qa.storageEvents.length = 0');
    await writer.send('Page.bringToFront');
    await navigate(writer, fixturePath);
    await wait(main, `!document.hasFocus() && qa.focusEvents.includes('blur')`, 'real blur when writer tab becomes active');
    await set(replacement);
    await wait(main, 'qa.storageEvents.length >= 1', 'real cross-tab replacement storage event');
    // The only allowed raw delta is from this inert writer, never from the app tab.
    await unchanged(main, { ...entries, [storageKey]: replacement });
  } finally {
    // A failing browser assertion must not prevent fixture restoration before cleanup.
    try {
      if (await writer.evaluate(`location.pathname === ${JSON.stringify(fixturePath)}`)) await set(entries[storageKey]);
    } finally {
      await main.send('Page.bringToFront');
      await main.send('Target.closeTarget', { targetId });
      writer.socket.close();
    }
  }
  await wait(main, `document.hasFocus() && qa.focusEvents.includes('focus') && qa.storageEvents.length >= 2`, 'real focus and restored storage event');
  const event = { key: storageKey, url: origin + fixturePath, trusted: true };
  assert.deepEqual(await main.evaluate('qa.storageEvents'), [
    { ...event, oldValue: entries[storageKey], newValue: replacement },
    { ...event, oldValue: replacement, newValue: entries[storageKey] },
  ]);
  await unchanged(main, entries);
}

async function download(session, entries) {
  const start = downloadStarts.length;
  const requestStart = requests.length;
  await activateCapture(session, entries);
  await waitUntil(() => downloads.some(item => item.guid === downloadStarts[start]?.guid), 'genuine browser download completion');
  assert.equal(downloadStarts.length, start + 1, 'One download per activation');
  const { guid, suggestedFilename, url } = downloadStarts[start];
  assert.equal(suggestedFilename, recoveryName);
  assert.ok(url.startsWith(`blob:${origin}/`), 'Recovery downloads a local blob');
  const result = downloads.find(item => item.guid === guid);
  assert.equal(result.state, 'completed');
  const file = resolve(downloadPath, guid);
  const bytes = await readFile(file);
  assert.equal(bytes.length, result.totalBytes);
  assert.deepEqual(JSON.parse(bytes.toString('utf8')), {
    format: 'bambiui.local-recovery', version: 1, records: recoveryRecords(entries),
  }, 'Exact sorted allowlist and original raw values, including empty, malformed, future and Unicode records');
  await rm(file);
  await unchanged(session, entries);
  noRecoveryNetwork(requestStart);
}

function noRecoveryNetwork(start) {
  assert.deepEqual(requests.slice(start).filter(({ url, type, method }) => /^https?:/.test(url) && (
    !['GET', 'HEAD'].includes(method) || ['Fetch', 'XHR', 'Ping', 'WebSocket', 'EventSource', 'Image'].includes(type)
  )), [], 'Recovery does not send stored data or make a recovery API request');
}

async function noDownload(session, action) {
  const start = downloadStarts.length, completed = downloads.length, requestStart = requests.length;
  await action();
  await delay(350); // Catch queued download events and .crdownload files as well as completed files.
  assert.equal(downloadStarts.length, start, 'No partial download started');
  assert.equal(downloads.length, completed, 'No partial download completed');
  assert.deepEqual(await readdir(downloadPath), [], 'No partial file on disk');
  await settle(session);
  noRecoveryNetwork(requestStart);
}

function liveMessage(pattern) {
  return `[...document.querySelectorAll('[role="alert"], [role="status"], [aria-live]')].some(e => e.checkVisibility() && ${pattern}.test(e.textContent))`;
}

async function check(name, run) {
  stage = name;
  await run();
  assert.deepEqual(errors, [], `Browser errors during ${stage}`);
  checks++;
  console.log(`PASS ${name}`);
}

async function blockedCapture(session, entries) {
  // The collection sorts late, so this tests failure after earlier records have been read.
  await session.evaluate(`qa.failKey = ${JSON.stringify(keys.systems)}`);
  try {
    await noDownload(session, async () => {
      await activateCapture(session, entries, keys.systems);
      await wait(session, `qa.failedReads > 0 && ${liveMessage(/fail|cannot|could not|unavailable|error|retry/i)}`, 'accessible recovery failure');
    });
  } finally {
    await session.evaluate('delete qa.failKey');
  }
  await unchanged(session, entries);
}

async function directRecovery(main, path, entries, { testBlockedRead = false } = {}) {
  await navigate(main, path);
  await recovery(main, path);
  await unchanged(main, entries);
  if (testBlockedRead) await blockedCapture(main, entries);
  await download(main, entries);
  await activate(main, named('a', 'Open foundation studio'), 'Open foundation studio');
  await studio(main, '/colors');
  await unchanged(main, entries);
}

async function hostedRecovery(main) {
  stage = 'hosted inert fixture setup';
  const entries = recoveryFixture();
  await seed(main, entries);
  auditHostedTraffic = true; // No deployed document or application script has run yet.
  for (const path of recoveryPaths) {
    await check(`hosted keyboard recovery ${path}: no partial file on read failure, exact raw download and Studio return`, async () => {
      await directRecovery(main, path, entries, { testBlockedRead: true });
      assert.deepEqual(await readdir(downloadPath), [], 'No remaining or partial downloads');
    });
  }
  await check('hosted Studio recovery link is visible, keyboard-operable, and read-only before download', async () => {
    await activate(main, named('a', 'Recover legacy local data'), 'Recover legacy local data');
    await recovery(main, '/pages');
    await unchanged(main, entries);
  });
  assert.equal(downloadStarts.length, recoveryPaths.length, 'No unsolicited downloads');
  assert.equal(downloads.length, recoveryPaths.length, 'Only the two explicit completed downloads');
}

async function browserFlow(main) {
  const entries = recoveryFixture();
  await check('empty Studio hydration does not persist default values', async () => {
    await navigate(main, '/colors');
    await studio(main, '/colors');
    await unchanged(main, {});
  });
  await check('seeded landing and keyboard navigation into foundation Studio are read-only', async () => {
    await seed(main, entries);
    await navigate(main, '/');
    await wait(main, `${q('#roadmap')}?.textContent.includes(${JSON.stringify(roadmapCanary)})`, 'local roadmap canary hydrates');
    await noAuthoring(main);
    await unchanged(main, entries);
    await activate(main, q('a[href="/colors"]'), 'landing link to Studio');
    await studio(main, '/colors');
    await unchanged(main, entries);
  });
  await check('temporary foundation edits update rendered previews and reset without accessing legacy storage', async () => {
    const palette = () => editNative(main, 'input[type="color"]', 'Palette source', before => before === '#3178ac' ? '#a0367c' : '#3178ac');
    const originalPalette = await palettePreview(main);
    assert.ok(originalPalette.tokens.length > 0, 'Generated palette renders token values');
    assert.equal(originalPalette.swatches.length, originalPalette.tokens.length, 'Each palette token has a swatch');
    const color = await palette();
    const recolored = await palettePreview(main);
    assert.notDeepEqual(recolored.tokens, originalPalette.tokens, 'Palette source changes generated token values');
    assert.notDeepEqual(recolored.swatches, originalPalette.swatches, 'Palette source changes computed swatch colors');
    const mode = await editNative(main, 'select', 'Color mode', async (before, target) =>
      main.evaluate(`[...(${target}).options].find(o => !o.disabled && o.value !== ${JSON.stringify(before)})?.value`));
    const switched = await palettePreview(main);
    assert.notDeepEqual(switched.tokens, recolored.tokens, 'Color mode changes generated token values');
    assert.notDeepEqual(switched.swatches, recolored.swatches, 'Color mode changes computed swatch colors');
    assert.notEqual(switched.background, recolored.background, 'Color mode changes the computed specimen background');
    await reset(main, [color, mode]);
    assert.deepEqual(await palettePreview(main), originalPalette, 'Reset restores generated tokens and computed palette');
    const last = await palette();
    await assertValues(main, [last], 'next');
    await unchanged(main, entries);
    const beforeReload = await main.evaluate('performance.timeOrigin');
    await main.send('Page.reload');
    await wait(main, `performance.timeOrigin !== ${beforeReload} && document.readyState === 'complete'`, 'reloaded Colors document');
    await studio(main, '/colors');
    await assertValues(main, [last], 'before');
    assert.deepEqual(await palettePreview(main), originalPalette, 'Reload restores the rendered palette');
    await unchanged(main, entries);

    await activate(main, q('a[href="/typography"]'), 'Typography navigation');
    await studio(main, '/typography');
    const originalSize = await fontSizePreview(main);
    assert.equal(originalSize, '16px', 'Initial computed font size');
    const invalid = await editText(main, 'Base font size', 'invalid', 'Enter');
    await wait(main, `(${invalid.target}).getAttribute('aria-invalid') === 'true'`, 'font size field is marked invalid');
    assert.equal(await fontSizePreview(main), originalSize, 'Invalid draft does not affect the specimen');
    await key(main, 'Escape');
    await assertValues(main, [invalid], 'before');
    assert.equal(await main.evaluate(`(${invalid.target}).hasAttribute('aria-invalid')`), false, 'Escape clears invalid state');
    assert.equal(await fontSizePreview(main), originalSize, 'Escape leaves the committed specimen unchanged');
    const size = await editText(main, 'Base font size', '21', 'Enter');
    assert.equal(await fontSizePreview(main), '21px', 'Enter commits the computed font size');
    await reset(main, [size]);
    assert.equal(await fontSizePreview(main), originalSize, 'Reset restores the computed font size');
    await unchanged(main, entries);

    await activate(main, q('a[href="/spacing"]'), 'Shape & spacing navigation');
    await studio(main, '/spacing');
    const originalShape = await shapePreview(main);
    assert.deepEqual(originalShape, { radii: ['12px', '12px'], gap: '16px' }, 'Initial computed shape and spacing');
    const radius = await editText(main, 'Corner radius', '19', 'Tab');
    assert.deepEqual(await shapePreview(main), { radii: ['19px', '19px'], gap: originalShape.gap }, 'Blur commits the computed radius only');
    const spacing = await editText(main, 'Spacing', '23', 'Enter');
    assert.deepEqual(await shapePreview(main), { radii: ['19px', '19px'], gap: '23px' }, 'Enter commits the computed gap');
    await reset(main, [radius, spacing]);
    assert.deepEqual(await shapePreview(main), originalShape, 'Reset restores computed radius and gap');
    await unchanged(main, entries);
  });
  await check('trusted foreground/background and cross-tab events are read-only', async () => {
    await crossTab(main, entries);
    await studio(main, '/spacing');
  });
  await check('both direct recovery bookmarks download exact raw records by keyboard and return to Studio', async () => {
    for (const path of recoveryPaths) await directRecovery(main, path, entries);
  });
  await check('Studio recovery link, blocked read without a partial, and keyboard retry preserve damaged originals', async () => {
    // Replace only the synthetic values, with the browser on the inert same-origin document.
    await navigate(main, fixturePath);
    const damaged = recoveryFixture({ damaged: true });
    await main.evaluate(`for (const [key, raw] of Object.entries(${JSON.stringify(damaged)})) localStorage.setItem(key, raw)`);
    await navigate(main, '/colors');
    await studio(main, '/colors');
    await unchanged(main, damaged);
    await activate(main, named('a', 'Recover legacy local data'), 'Recover legacy local data');
    await recovery(main, '/pages');
    await unchanged(main, damaged);
    await blockedCapture(main, damaged);
    await download(main, damaged);
    await activate(main, named('a', 'Open foundation studio'), 'Open foundation studio');
    await studio(main, '/colors');
    await main.evaluate('history.back()');
    await recovery(main, '/pages');
    await unchanged(main, damaged);
    await main.evaluate('history.forward()');
    await studio(main, '/colors');
    await unchanged(main, damaged);
  });
  await check('retired browser route serves a real 404 without Studio or authoring fallback', async () => {
    await navigate(main, '/develop/card', 404);
    await wait(main, 'document.body.innerText.includes("404")', 'exported 404 screen');
    await noAuthoring(main);
    assert.equal(await main.evaluate(`!!(${named('h1', 'Colors')}) || !!(${recoveryButton})`), false);
    await unchanged(main, recoveryFixture({ damaged: true }));
    assert.equal(downloadStarts.length, 3, 'No unsolicited downloads');
    assert.equal(downloads.length, 3, 'Only three explicit completed downloads');
  });
}

let mode;
try {
  const args = options(process.argv.slice(2));
  mode = args.mode;
  if (mode === '--preview') {
    stage = 'preview HTTP route contract';
    console.log(`HTTP-only preview probe: ${args.base} (no browser, fixture writes or redirects)`);
    await httpRoutes(args.base);
  } else if (mode === '--hosted-recovery') {
    stage = 'hosted direct HTTP recovery preflight';
    console.log(`Hosted keyboard recovery probe: ${args.base} (disposable Chromium; synthetic data only)`);
    await hostedPreflight(args.base);
    origin = args.base;
    stage = 'hosted Chrome startup';
    await hostedRecovery(await startBrowser(origin));
  } else {
    await startLocalServer();
    const main = await startBrowser();
    // Report stale/incorrect route artifacts without suppressing independent browser checks.
    try {
      await check('local static HTTP route contract', () => httpRoutes(origin));
    } catch (error) {
      process.exitCode = 1;
      console.error(`FAIL ${stage}: ${error.message}`);
    }
    await browserFlow(main);
  }
} catch (error) {
  process.exitCode = 1;
  console.error(`FAIL ${stage}: ${error.stack || error}`);
} finally {
  stopping = true;
  clearTimeout(watchdog);
  if (mainSession?.socket.readyState === WebSocket.OPEN && !abort.signal.aborted) {
    try { await bounded(mainSession.send('Browser.close'), 'graceful Browser.close', 1000); }
    catch (error) { console.log(`CLEANUP Browser.close response unavailable: ${error.message}`); }
  }
  abort.abort();
  for (const session of sessions) { session.fail(new Error('Smoke cleanup')); session.socket.close(); }
  try { await stopDisposableBrowser(chrome, 2000, true); }
  catch (error) { process.exitCode = 1; console.error(`FAIL browser cleanup: ${error.stack || error}`); }
  try {
    server?.closeAllConnections();
    if (server?.listening) await bounded(new Promise(resolve => server.close(resolve)), 'static host cleanup', 2000);
    denyProxy?.closeAllConnections();
    if (denyProxy?.listening) await bounded(new Promise(resolve => denyProxy.close(resolve)), 'hosted proxy cleanup', 2000);
    if (mode === '--hosted-recovery' && errors.length) {
      process.exitCode = 1;
      console.error(`FAIL hosted browser audit:\n${errors.join('\n')}`);
    }
    if (profile) await rm(profile, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 });
  } catch (error) { process.exitCode = 1; console.error(`FAIL fixture cleanup: ${error.stack || error}`); }
  if (mode === '--hosted-recovery') console.log(`RESULT ${checks} hosted keyboard checks passed; ${process.exitCode ? 'FAILED' : 'PASS'} (synthetic Chromium data; no production or manual accessibility sign-off)`);
  else if (origin) console.log(`RESULT ${checks} local checks passed; ${process.exitCode ? 'FAILED' : 'PASS'} (synthetic Chromium data; no build, hosting or manual accessibility sign-off)`);
}
