import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { test } from 'node:test';
import { generatePreviewOutput } from '../scripts/preview-output.mjs';

const execute = promisify(execFile);
const script = fileURLToPath(new URL('../scripts/preview-output.mjs', import.meta.url));
const sourceConfiguration = await readFile(new URL('../vercel.json', import.meta.url), 'utf8');
const projectRef = 'wvegljmwszvywhngcitr';
const origin = `https://${projectRef}.supabase.co`;
const productionRef = 'twkpgzxkzdtgkkuahntr';
const gitCommitSha = '1234567890abcdef1234567890abcdef12345678';
const previewEnv = { VERCEL_ENV: 'preview', PHASE5_STAGING_PROJECT_REF: projectRef, VITE_SUPABASE_URL: origin, VERCEL_GIT_COMMIT_SHA: gitCommitSha };

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'phase5-preview-output-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'dist', 'assets'), { recursive: true });
  await mkdir(path.join(root, 'dist', 'brand'), { recursive: true });
  await writeFile(path.join(root, 'vercel.json'), sourceConfiguration);
  await writeFile(path.join(root, 'dist', 'index.html'), '<!doctype html><html lang="es"><body>local fixture</body></html>');
  await writeFile(path.join(root, 'dist', 'assets', 'app-abc.js'), 'console.log("local static fixture");');
  await writeFile(path.join(root, 'dist', 'brand', 'logo.png'), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  await writeFile(path.join(root, 'dist', 'sw.js'), '// local retired worker');
  return root;
}

async function outputConfig(root) {
  return JSON.parse(await readFile(path.join(root, '.vercel', 'output', 'config.json'), 'utf8'));
}

test('preview output preserves static resources, security headers and cache rules with isolated backend routing', async t => {
  const root = await fixture(t);
  await generatePreviewOutput({ root, env: { ...previewEnv, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_not_metadata' } });
  const config = await outputConfig(root);
  assert.equal(config.version, 3);
  const global = config.routes.find(route => route.src === '^/(.*)$');
  const source = JSON.parse(sourceConfiguration).headers.find(route => route.source === '/(.*)');
  const originalCsp = source.headers.find(header => header.key === 'Content-Security-Policy').value;
  assert.equal(global.continue, true);
  assert.equal(global.headers['X-Robots-Tag'], 'noindex, nofollow');
  assert.equal(global.headers['Content-Security-Policy'], originalCsp.replace(/connect-src[^;]+/, `connect-src 'self' ${origin} wss://${projectRef}.supabase.co`));
  assert.deepEqual(global.transforms, [{
    type: 'response.headers', op: 'set', target: { key: 'content-security-policy' },
    args: global.headers['Content-Security-Policy'],
  }], 'Set the final response policy after Vercel merges the source config headers');
  assert.ok(!JSON.stringify(config).includes(productionRef));
  for (const header of source.headers.filter(header => header.key !== 'Content-Security-Policy')) {
    assert.equal(global.headers[header.key], header.value);
  }
  const filesystem = config.routes.findIndex(route => route.handle === 'filesystem');
  assert.ok(filesystem > config.routes.findIndex(route => route.headers?.['Cache-Control'] === 'no-store'));
  assert.ok(filesystem > config.routes.findIndex(route => route.headers?.['Cache-Control'] === 'no-cache'));
  const fallback = config.routes.at(-1);
  assert.equal(filesystem, config.routes.length - 2);
  assert.equal(fallback.dest, '/index.html');
  const matcher = new RegExp(fallback.src);
  assert.ok(matcher.test('/inventario'));
  assert.ok(matcher.test('/recuperar'));
  assert.ok(!matcher.test('/brand/missing.png'));
  assert.ok(!matcher.test('/assets/missing.js'));
  const sw = config.routes.find(route => new RegExp(route.src || '^never$').test('/sw.js') && route.headers?.['Cache-Control']);
  assert.equal(sw.headers['Cache-Control'], 'no-store');
  assert.ok(!new RegExp(sw.src).test('/swXjs'));
  for (const file of ['index.html', 'assets/app-abc.js', 'brand/logo.png', 'sw.js']) {
    assert.deepEqual(await readFile(path.join(root, '.vercel', 'output', 'static', file)), await readFile(path.join(root, 'dist', file)));
  }
  const metadata = await readFile(path.join(root, '.vercel', 'output', 'static', 'preview-environment.json'), 'utf8');
  assert.deepEqual(JSON.parse(metadata), { environment: 'preview', projectRef, gitCommitSha });
  assert.ok(!metadata.includes('sb_publishable_test_not_metadata'));
  assert.equal(await readFile(path.join(root, 'vercel.json'), 'utf8'), sourceConfiguration);
});

test('label OCR assets remain same-origin static files under the narrow WASM policy', async t => {
  const root = await fixture(t);
  const directory = path.join(root, 'dist', 'assets', 'label-ocr-v1');
  await mkdir(directory, { recursive: true });
  const files = { 'worker.min.js': '// fixture worker', 'tesseract-core-lstm.wasm': 'fixture wasm', 'eng.traineddata.gz': 'fixture language data' };
  for (const [name, body] of Object.entries(files)) await writeFile(path.join(directory, name), body);
  await generatePreviewOutput({ root, env: previewEnv });
  const config = await outputConfig(root);
  const policy = config.routes.find(route => route.src === '^/(.*)$').headers['Content-Security-Policy'];
  assert.match(policy, /script-src 'self' 'wasm-unsafe-eval';/);
  assert.match(policy, /worker-src 'self';/);
  assert.ok(!policy.includes("'unsafe-eval'"));
  assert.ok(!policy.includes('worker-src blob:'));
  const fallback = new RegExp(config.routes.at(-1).src);
  for (const [name, body] of Object.entries(files)) {
    const resource = `/assets/label-ocr-v1/${name}`;
    assert.ok(!fallback.test(resource));
    assert.equal(await readFile(path.join(root, '.vercel', 'output', 'static', resource), 'utf8'), body);
  }
});

for (const environment of [undefined, 'development', 'production']) {
  test(`normal ${environment ?? 'local'} build is a no-op even without staging configuration`, async t => {
    const root = await fixture(t);
    await mkdir(path.join(root, '.vercel', 'output'), { recursive: true });
    await writeFile(path.join(root, '.vercel', 'output', 'existing-marker'), 'leave generated files unchanged');
    assert.deepEqual(await generatePreviewOutput({ root, env: { VERCEL_ENV: environment } }), { generated: false });
    assert.equal(await readFile(path.join(root, '.vercel', 'output', 'existing-marker'), 'utf8'), 'leave generated files unchanged');
    await assert.rejects(readFile(path.join(root, '.vercel', 'output', 'config.json')), { code: 'ENOENT' });
    assert.equal(await readFile(path.join(root, 'vercel.json'), 'utf8'), sourceConfiguration);
  });
}

test('a production build removes only positively identified prior staging output', async t => {
  const root = await fixture(t);
  await generatePreviewOutput({ root, env: previewEnv });
  assert.equal((await outputConfig(root)).version, 3);
  const dist = await readFile(path.join(root, 'dist', 'index.html'));
  assert.deepEqual(await generatePreviewOutput({ root, env: { VERCEL_ENV: 'production' } }), { generated: false, cleaned: true });
  await assert.rejects(readFile(path.join(root, '.vercel', 'output', 'config.json')), { code: 'ENOENT' });
  assert.deepEqual(await readFile(path.join(root, 'dist', 'index.html')), dist);
  assert.equal(await readFile(path.join(root, 'vercel.json'), 'utf8'), sourceConfiguration);
});

test('production cleanup leaves unrelated or unrecognized output metadata untouched', async t => {
  const root = await fixture(t);
  const staticRoot = path.join(root, '.vercel', 'output', 'static');
  await mkdir(staticRoot, { recursive: true });
  const configFile = path.join(root, '.vercel', 'output', 'config.json');
  await writeFile(configFile, '{"version":3,"unrelated":true}');
  for (const metadata of [
    JSON.stringify({ environment: 'preview', projectRef: 'another-project' }),
    JSON.stringify({ environment: 'production', projectRef }),
    'incomplete JSON',
  ]) {
    await writeFile(path.join(staticRoot, 'preview-environment.json'), metadata);
    assert.deepEqual(await generatePreviewOutput({ root, env: { VERCEL_ENV: 'production' } }), { generated: false });
    assert.equal(await readFile(configFile, 'utf8'), '{"version":3,"unrelated":true}');
  }
});

for (const [name, override] of [
  ['missing project reference', { PHASE5_STAGING_PROJECT_REF: undefined }],
  ['wrong project reference', { PHASE5_STAGING_PROJECT_REF: productionRef }],
  ['missing API origin', { VITE_SUPABASE_URL: undefined }],
  ['production API origin', { VITE_SUPABASE_URL: `https://${productionRef}.supabase.co` }],
  ['another staging origin', { VITE_SUPABASE_URL: 'https://different-project.supabase.co' }],
  ['primary origin overrides compatible fallback', { VITE_SUPABASE_URL: `https://${productionRef}.supabase.co`, NEXT_PUBLIC_SUPABASE_URL: origin }],
]) {
  test(`preview rejects ${name} before replacing output`, async t => {
    const root = await fixture(t);
    await mkdir(path.join(root, '.vercel', 'output'), { recursive: true });
    await writeFile(path.join(root, '.vercel', 'output', 'existing-marker'), 'previous build');
    await assert.rejects(generatePreviewOutput({ root, env: { ...previewEnv, ...override } }), /dedicated Phase 5 staging/);
    assert.equal(await readFile(path.join(root, '.vercel', 'output', 'existing-marker'), 'utf8'), 'previous build');
  });
}

test('compatibility URL fallback is supported and invalid commit metadata is never echoed', async t => {
  const root = await fixture(t);
  await generatePreviewOutput({ root, env: { ...previewEnv, VITE_SUPABASE_URL: undefined, NEXT_PUBLIC_SUPABASE_URL: origin, VERCEL_GIT_COMMIT_SHA: 'not-a-git-sha' } });
  const metadata = JSON.parse(await readFile(path.join(root, '.vercel', 'output', 'static', 'preview-environment.json'), 'utf8'));
  assert.deepEqual(metadata, { environment: 'preview', projectRef, gitCommitSha: null });
});

test('missing Vite output and changed security/routing assumptions fail before publication', async t => {
  const root = await fixture(t);
  await rm(path.join(root, 'dist', 'index.html'));
  await assert.rejects(generatePreviewOutput({ root, env: previewEnv }), { code: 'ENOENT' });
  await assert.rejects(readFile(path.join(root, '.vercel', 'output', 'config.json')), { code: 'ENOENT' });
  await writeFile(path.join(root, 'dist', 'index.html'), '<!doctype html>');
  const config = JSON.parse(sourceConfiguration);
  const csp = config.headers[0].headers.find(header => header.key === 'Content-Security-Policy');
  csp.value = "default-src 'self'";
  await writeFile(path.join(root, 'vercel.json'), JSON.stringify(config));
  await assert.rejects(generatePreviewOutput({ root, env: previewEnv }), /exactly one connect-src/);
  const routing = JSON.parse(sourceConfiguration);
  routing.rewrites = [{ source: '/(.*)', destination: '/index.html' }];
  await writeFile(path.join(root, 'vercel.json'), JSON.stringify(routing));
  await assert.rejects(generatePreviewOutput({ root, env: previewEnv }), /reviewed SPA fallback/);
});

test('CLI generates the preview and rebuild removes stale generated files', async t => {
  const root = await fixture(t);
  await mkdir(path.join(root, '.vercel', 'output', 'static'), { recursive: true });
  await writeFile(path.join(root, '.vercel', 'output', 'static', 'stale.js'), 'old output');
  const { stdout } = await execute(process.execPath, [script], { cwd: root, env: { ...process.env, ...previewEnv } });
  assert.match(stdout, /Generated isolated Phase 5 preview output/);
  assert.equal((await outputConfig(root)).version, 3);
  await assert.rejects(readFile(path.join(root, '.vercel', 'output', 'static', 'stale.js')), { code: 'ENOENT' });
});


test('Official Brand Kit V1.0 uses exact full-frame V4 assets at every public compatibility path', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const asset = (file) => path.join(root, file);
  const image192 = await readFile(asset('public/icons/official-v1-full-192.png'));
  const image512 = await readFile(asset('public/icons/official-v1-full-512.png'));
  for (const [size, image] of [[192,image192],[512,image512]]) {
    assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert.equal(image.readUInt32BE(16),size);
    assert.equal(image.readUInt32BE(20),size);
    for (const legacy of ['public/icons/icon-', 'icons/icon-']) {
      assert.deepEqual(await readFile(asset(legacy+size+'.png')),image,
        'Old icon route '+legacy+size+' must use the EXACT official full-logo artwork');
    }
  }
  assert.deepEqual(await readFile(asset('public/brand/square_icon.png')),image512,
    'Even legacy square_icon fallback must no longer contain white margins');
  const { createHash } = await import('node:crypto');
  const expected = {
    "public/icons/official-v1-full-180.png": "078c3133965a1c817903782463d00faee54ffbcf",
    "public/icons/official-v1-full-192.png": "037376d75b73165a015602bcfb17b3b723d355b2",
    "public/icons/official-v1-full-512.png": "831414b00573d35de56e4ef83e0a2238a290b613",
    "public/brand/official-v1-header.png": "3fc4fe386a9f4f36c46d63e3ea24917b198d6928",
    "public/brand/official-v1-sidebar-transparent.png": "7488479dd966c6f56b5387ce01d896adfb7afdf9",
    "public/brand/official-v1-login.png": "204e0399e1a28b518c041dc5df08853d15894dcb",
    "public/brand/official-v1-master.png": "a20ba973e01d5c27f5870d1731a86d44288734ec",
    "public/icons/official-v1-symbol-32.png": "ea54219e1b7bdedbce7f8cd5d6907121f7eb3b58",
    "public/icons/official-v1-symbol-192.png": "a366d2796376e08e9dc62dbbc0790f829e61a116",
    "public/icons/official-v1-maskable-512.png": "f54000176d960da5891f44a9f5043c0d7e54f194"
  };
  for (const [file, hash] of Object.entries(expected)) {
    const bytes = await readFile(asset(file));
    const gitHash = createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    assert.equal(gitHash,hash,'Exact original Brand Kit bytes: '+file);
  }
  const manifest = JSON.parse(await readFile(asset('public/manifest.json'),'utf8'));
  assert.deepEqual(JSON.parse(await readFile(asset('manifest.json'),'utf8')),manifest);
  assert.equal(manifest.icons[2].purpose,'maskable');
  assert.deepEqual(manifest.icons.map(icon=>icon.src),[
    '/icons/official-v1-full-192.png','/icons/official-v1-full-512.png',
    '/icons/official-v1-maskable-512.png',
  ]);
  const html = await readFile(asset('index.html'),'utf8');
  assert.match(html,/rel="icon" href="\/icons\/official-v1-symbol-32\.png"/);
  assert.match(html,/rel="apple-touch-icon" href="\/apple-touch-icon\.png"/);
  assert.deepEqual(await readFile(asset('public/apple-touch-icon.png')),
    await readFile(asset('public/icons/official-v1-full-180.png')));
  assert.match(html,/class="sl-startup-logo" src="\/icons\/official-v1-full-512\.png"/);
  assert.doesNotMatch(html,/square_icon|icon-192\.png|favicon\.svg/);
  await assert.rejects(readFile(asset('public/favicon.svg')),{code:'ENOENT'});
  await assert.rejects(readFile(asset('icons/icon.svg')),{code:'ENOENT'});
});

test('Official Brand Kit V1.0 has no remaining runtime references to the old white-frame icon', async () => {
  const { readdir } = await import('node:fs/promises');
  const root = fileURLToPath(new URL('../', import.meta.url));
  const found = [];
  async function scan(dir) {
    for (const entry of await readdir(dir,{withFileTypes:true})) {
      const filepath=path.join(dir,entry.name);
      if (entry.isDirectory()) { await scan(filepath); continue; }
      if (!/\.(?:ts|tsx|js|jsx|mjs|css)$/.test(entry.name) ||
          /\.(?:test|spec)\./.test(entry.name)) continue;
      const body=await readFile(filepath,'utf8');
      if (/\/brand\/square_icon\.png|\/icons\/icon-(?:192|512)\.png|\/icons\/s-mart-living-v[34]-|\/brand\/(?:primary_dark|alternate_light|circular_badge)\.png/.test(body)) {
        found.push(path.relative(root,filepath));
      }
    }
  }
  await scan(path.join(root,'src'));
  assert.deepEqual(found,[],
    'Runtime UI must use the official V1.0 icon paths, not deprecated sources.');
});
