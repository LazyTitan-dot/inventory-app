// node spatial/package-runtime.mjs spatial/.build/browser/GlassDemo public/assets/spatial
// Set SWIFTUIWEB_ROOT to the same checkout used to compile the app.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [, , source, destination] = process.argv;
if (!source || !destination || resolve(source) === resolve(destination)) {
  throw new Error('Supply separate SwiftUIWeb bundle and output directories.');
}

const pattern = /^([\w-]+)\.([a-f0-9]{8})\.(js|css|wasm)$/;
const assets = new Map();
for (const entry of readdirSync(source, { withFileTypes: true })) {
  const match = entry.name.match(pattern);
  if (!entry.isFile() || !match) continue;
  const [, stem, hash, extension] = match;
  const logical = stem + '.' + extension;
  const bytes = readFileSync(join(source, entry.name));
  if (assets.has(logical) || !createHash('sha256').update(bytes).digest('hex').startsWith(hash)) {
    throw new Error('Duplicate or corrupt SwiftUIWeb asset: ' + entry.name);
  }
  assets.set(logical, { name: entry.name, bytes });
}
function url(logical) {
  if (!assets.has(logical)) throw new Error('Missing runtime asset: ' + logical);
  return './' + assets.get(logical).name;
}
const files = {
  css: url('styles.css'), features: url('feature-loader.js'), icons: url('icon-adapter.js'),
  runtime: url('index.js'), wasm: url('app.wasm'),
};

// Serialize this self-contained entry point to a same-origin external module.
// No SwiftUIWeb source edits, inline scripts, code evaluation or worker bridge.
async function bootstrap(files) {
  const host = globalThis.parent;
  const report = id => {
    if (window.frameElement?.isConnected) host.spAct(window, id);
  };
  try {
    if (host === window || !window.frameElement || typeof host.spRead !== 'function' || typeof host.spAct !== 'function') {
      throw new Error('Dashboard host missing');
    }
    const root = document.documentElement;
    root.dataset.colorScheme ||= matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    root.style.colorScheme = root.dataset.colorScheme;
    const css = new Promise((done, fail) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = new URL(files.css, import.meta.url).href;
      link.onload = done;
      link.onerror = fail;
      document.head.append(link);
    });
    const [runtime] = await Promise.all([import(files.runtime), import(files.features), import(files.icons), css]);
    const encoder = new TextEncoder();
    let memory;
    const bridge = {
      read(index, ptr, size) {
        if (!window.frameElement?.isConnected) return 0;
        const value = host.spRead(window, index);
        if (typeof value !== 'string') return 0;
        if (!size) return encoder.encode(value).length;
        if (!ptr || size < 0) return 0;
        // A Swift allocation may grow memory between the length and copy calls.
        const buffer = new Uint8Array(memory.buffer, ptr >>> 0, size);
        return encoder.encodeInto(value, buffer).written;
      },
      act: report,
    };

    // SwiftUIWeb 0.1.46 creates an empty import namespace for each custom module
    // but exposes no import hook. Adapt only that one call in this iframe's realm.
    // The stock launcher invokes _initialize only after instantiate resolves.
    const original = WebAssembly.instantiate;
    async function withBridge(module, imports, ...args) {
      if (!(module instanceof WebAssembly.Module) || !imports?.spatial || !imports.browser_io) {
        return original(module, imports, ...args);
      }
      WebAssembly.instantiate = original;
      const instance = await original(module, { ...imports, spatial: bridge }, ...args);
      memory = instance.exports.memory;
      return instance;
    }
    WebAssembly.instantiate = withBridge;
    try {
      await runtime.instantiate(new URL(files.wasm, import.meta.url), { worker: false });
      if (!memory) throw new Error('Spatial imports missing');
    } finally {
      if (WebAssembly.instantiate === withBridge) WebAssembly.instantiate = original;
    }
    // A horizontal fling can suppress the synthetic click on the next tap.
    // Only activate the selected-day button on a short, stationary touch.
    // The Swift button owns the selection state and handles the ordinary click.
    let tap;
    document.addEventListener('touchstart', event => {
      const button = event.target.closest?.('button[aria-label^="Quitar selección, "]');
      const finger = event.touches[0];
      tap = button && event.touches.length === 1
        ? { button, x: finger.clientX, y: finger.clientY, time: event.timeStamp }
        : undefined;
    }, { capture: true, passive: true });
    const moved = (point, finger) =>
      Math.hypot(finger.clientX - point.x, finger.clientY - point.y) > 10;
    document.addEventListener('touchmove', event => {
      if (tap && (event.touches.length !== 1 || moved(tap, event.touches[0]))) tap = undefined;
    }, { capture: true, passive: true });
    document.addEventListener('touchcancel', () => { tap = undefined; }, true);
    document.addEventListener('touchend', event => {
      const start = tap;
      tap = undefined;
      if (!start || event.touches.length || event.defaultPrevented || !event.cancelable ||
          event.timeStamp - start.time > 600) return;
      const finger = event.changedTouches[0];
      if (!finger || moved(start, finger) ||
          !start.button.contains(document.elementFromPoint(finger.clientX, finger.clientY))) return;
      event.preventDefault();
      start.button.click();
    }, { capture: true, passive: false });
    report(-1);
  } catch {
    if (host !== window && window.frameElement && typeof host.spAct === 'function') report(-2);
  }
}

const framework = process.env.SWIFTUIWEB_ROOT;
if (!framework) throw new Error('Set SWIFTUIWEB_ROOT to include framework licenses.');
const notices = [
  'SwiftUIWeb 0.1.46 · https://github.com/Vitorsilveira31/SwiftUIWeb/tree/0.1.46',
  ...['THIRD_PARTY_NOTICES.md', 'LICENSE', 'LICENSES/Apache-2.0.txt'].map(path => readFileSync(join(framework, path), 'utf8')),
].join('\n\n').replace(/[ \t\r]+$/gm, '').trimEnd() + '\n';

const app = new WebAssembly.Module(assets.get('app.wasm').bytes);
const inputs = WebAssembly.Module.imports(app).filter(entry => entry.module === 'spatial');
if (!['read', 'act'].every(name => inputs.some(entry => entry.name === name && entry.kind === 'function'))) {
  throw new Error('Expected both inventory imports on the dashboard module.');
}

mkdirSync(destination, { recursive: true });
const old = readdirSync(destination).filter(name => {
  const match = name.match(pattern);
  if (!match) return false;
  const current = assets.get(match[1] + '.' + match[3]);
  return current && current.name !== name;
});
for (const { name, bytes } of assets.values()) writeFileSync(join(destination, name), bytes);
writeFileSync(join(destination, 'notices.txt'), notices);
writeFileSync(join(destination, 'bootstrap.js'),
  '// SwiftUIWeb 0.1.46 · ./notices.txt\n(' + bootstrap.toString() + ')(' + JSON.stringify(files) + ');\n');
for (const name of old) unlinkSync(join(destination, name));
