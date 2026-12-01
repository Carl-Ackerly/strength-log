import assert from 'node:assert/strict';
import { APP_VERSION } from '../src/data.js';
const base = new URL(process.env.LIVE_URL || 'https://carl-ackerly.github.io/strength-log/');
async function get(url) {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  assert.equal(response.ok, true, 'HTTP ' + response.status + ': ' + url);
  return response.text();
}
let error;
for (let attempt = 0; attempt < 12; attempt++) {
  try {
    const landing = new URL(base); landing.searchParams.set('release', process.env.GITHUB_SHA || APP_VERSION);
    const html = await get(landing);
    assert.match(html, /<title>Training Journal<\/title>/);
    const script = html.match(/<script[^>]+src="([^"]+)"/)?.[1];
    const stylesheet = html.match(/href="([^"]+\.css)"/)?.[1];
    assert.ok(script && stylesheet, 'Production assets missing');
    const [js, css, manifest, sw] = await Promise.all([
      get(new URL(script, base)), get(new URL(stylesheet, base)),
      get(new URL('manifest.webmanifest', base)), get(new URL('sw.js', base)),
    ]);
    assert.ok(js.includes(APP_VERSION), 'Live bundle is not version ' + APP_VERSION);
    assert.ok(css.toLowerCase().includes('#65a9e6'), 'Steel-blue theme missing');
    assert.equal(JSON.parse(manifest).display, 'standalone');
    assert.ok(sw.includes("self.addEventListener('fetch'"), 'Offline service worker missing');
    console.log('Verified live Training Journal ' + APP_VERSION + ': ' + base.href + ' (HTML, versioned JS, CSS, manifest and service worker all returned successfully).');
    process.exit(0);
  } catch (e) { error = e; if (attempt < 11) await new Promise(resolve => setTimeout(resolve, 5000)); }
}
throw error;
