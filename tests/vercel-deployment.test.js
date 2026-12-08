import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

process.env.SUNIYE_SERVERLESS = '1';
process.env.SARVAM_API_KEY = '';
const { default: server, app } = await import('../server/index.js');

test('Vercel deploys Vite assets and one bounded Node function for the existing API server', async () => {
  const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  const functionSource = await readFile(new URL('../api/[...path].js', import.meta.url), 'utf8');
  const vite = await readFile(new URL('../vite.config.js', import.meta.url), 'utf8');
  assert.equal(config.framework, 'vite');
  assert.equal(config.buildCommand, 'npm run build');
  assert.equal(config.outputDirectory, 'dist');
  assert.equal(config.functions['api/[...path].js'].maxDuration, 300);
  assert.match(functionSource, /process\.env\.SUNIYE_SERVERLESS = '1'/);
  assert.match(functionSource, /await import\('\.\.\/server\/index\.js'\)/);
  assert.match(vite, /target:'http:\/\/127\.0\.0\.1:8787',ws:true/);
  assert.match(vite, /__VERCEL_DEPLOYMENT__/);
});

test('the Express server retains all three HTTP API routes and does not start a listener when imported', () => {
  const routes = app._router.stack.filter(layer => layer.route).map(layer => layer.route);
  assert.deepEqual(routes.map(route => `${Object.keys(route.methods).join(',').toUpperCase()} ${route.path}`), [
    'GET /api/status', 'POST /api/transcribe', 'POST /api/translate',
  ]);
  assert.equal(server.listening, false);
  let payload;
  routes[0].stack[0].handle({}, { json(value) { payload = value; return this; } });
  assert.deepEqual(Object.keys(payload).sort(), ['engine', 'sarvamConfigured']);
  assert.equal(typeof routes[1].stack[0].handle, 'function'); // existing multer multipart parser
  assert.equal(typeof routes[2].stack.at(-1).handle, 'function');
});

test('the configured realtime WebSocket path reaches its existing upgrade handler', () => {
  const upgrade = server.listeners('upgrade')[0];
  assert.equal(typeof upgrade, 'function');
  const invalidPathSocket = { destroyed: false, destroy() { this.destroyed = true; } };
  upgrade({ url: '/wrong-path', headers: {} }, invalidPathSocket, Buffer.alloc(0));
  assert.equal(invalidPathSocket.destroyed, true);

  const response = { ended: '', once() {}, end(value) { this.ended = value; } };
  upgrade({ url: '/api/transcribe-stream?client_session_id=12', headers: { upgrade: 'websocket', 'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==' } }, response, Buffer.alloc(0));
  assert.match(response.ended, /^HTTP\/1\.1 503 Service Unavailable/);
});

test('Vercel upload boundary is explicit and leaves the local 20 MB route limit intact', async () => {
  const backend = await readFile(new URL('../server/index.js', import.meta.url), 'utf8');
  const frontend = await readFile(new URL('../src/main.jsx', import.meta.url), 'utf8');
  assert.match(backend, /\(process\.env\.VERCEL \|\| process\.env\.SUNIYE_SERVERLESS\) \? 4 \* 1024 \* 1024 : 20 \* 1024 \* 1024/);
  assert.match(frontend, /Vercel’s 4\.5 MB function request limit/);
  assert.match(frontend, /VERCEL_SOCKET_FORCE_ROTATION_MS/);
  assert.match(frontend, /scheduleVercelSocketRotation/);
  assert.match(frontend, /clearTimeout\(realtimeRotationRef\.current\)/);
});
