import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tempDir = mkdtempSync(path.join(os.tmpdir(), 'svetlana-offline-worker-'));

function runWorker(source, initialCacheNames = []) {
  const handlers = new Map();
  const stored = [];
  const deleted = [];
  let cacheNames = [...initialCacheNames];
  const cache = {
    async addAll() {},
    async put(request) { stored.push(request.url || String(request)); },
    async match() { return undefined; },
  };
  const caches = {
    async keys() { return [...cacheNames]; },
    async open(name) {
      if (!cacheNames.includes(name)) cacheNames.push(name);
      return cache;
    },
    async match() { return undefined; },
    async delete(name) {
      deleted.push(name);
      cacheNames = cacheNames.filter((key) => key !== name);
      return true;
    },
  };
  const self = {
    location: { origin: 'https://school.example' },
    registration: { scope: 'https://school.example/' },
    clients: { claim: async () => {} },
    skipWaiting() {},
    addEventListener(type, handler) { handlers.set(type, handler); },
  };
  vm.runInNewContext(source, {
    self,
    caches,
    URL,
    Request,
    Response,
    Promise,
    fetch: async () => new Response('private response body', { status: 200 }),
  });
  return { handlers, stored, deleted };
}

test('generated offline worker does not cache authenticated API GET responses', async () => {
  const outputDir = path.join(tempDir, 'generated');
  execFileSync(process.execPath, [path.join(root, 'scripts/build-offline.js'), '--out', outputDir], {
    cwd: root,
    stdio: 'ignore',
  });
  const source = readFileSync(path.join(outputDir, 'sw.js'), 'utf8');
  const worker = runWorker(source);
  let responsePromise;
  const event = {
    request: new Request('https://school.example/api/me', {
      method: 'GET',
      headers: { Authorization: 'Bearer private-user-token' },
    }),
    respondWith(promise) { responsePromise = promise; },
  };

  worker.handlers.get('fetch')(event);
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(responsePromise, undefined);
  assert.deepEqual(worker.stored, []);
});

test('offline service workers preserve cache entries outside their own namespace', async () => {
  const generatedDir = path.join(tempDir, 'generated');
  const generatedSource = readFileSync(path.join(generatedDir, 'sw.js'), 'utf8');
  const generated = runWorker(generatedSource, ['offline-old', 'aet-v9', 'webllm-models']);
  let generatedActivation;
  generated.handlers.get('activate')({ waitUntil(promise) { generatedActivation = promise; } });
  await generatedActivation;
  assert.deepEqual(generated.deleted, ['offline-old']);

  const mainSource = readFileSync(path.join(root, 'apps/web/public/sw.js'), 'utf8');
  const main = runWorker(mainSource, ['aet-v8', 'aet-v9', 'webllm-models', 'another-app']);
  let mainActivation;
  main.handlers.get('activate')({ waitUntil(promise) { mainActivation = promise; } });
  await mainActivation;
  assert.deepEqual(main.deleted, ['aet-v8']);
});

test.after(() => {
  rmSync(tempDir, { recursive: true, force: true });
});
