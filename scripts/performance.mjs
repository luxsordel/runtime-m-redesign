import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const qa = createRequire(new URL('../.local/qa/package.json', import.meta.url));
const puppeteer = await import(pathToFileURL(qa.resolve('puppeteer-core')));
const { default: lighthouse } = await import(pathToFileURL(qa.resolve('lighthouse')));
const { default: desktop } = await import(pathToFileURL(qa.resolve('lighthouse/core/config/desktop-config.js')));
const metrics = ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift'];

export async function measure(url, name) {
  const { origin } = new URL(url);
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) throw Error('Expected loopback origin');
  await mkdir('.local/audit', { recursive: true });
  for (const mode of ['mobile', 'desktop']) {
    const browser = await puppeteer.launch({
      channel: 'chrome', headless: true,
      args: ['--disable-background-networking', '--no-proxy-server', '--disable-quic',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']
    });
    try {
      const page = await browser.newPage();
      await page.setBypassServiceWorker(true);
      await page.setRequestInterception(true);
      page.on('request', request => {
        const local = new URL(request.url()).origin === origin && request.method() === 'GET';
        if (request.isInterceptResolutionHandled()) return;
        if (local) return request.continue();
        return request.abort('blockedbyclient');
      });
      const { lhr } = await lighthouse(url, {
        logLevel: 'silent', output: 'json', onlyCategories: ['performance'],
        disableStorageReset: true, maxWaitForLoad: 75000
      }, mode === 'desktop' ? desktop : undefined, page);
      if (lhr.runtimeError || lhr.finalDisplayedUrl !== url || lhr.categories.performance.score == null) {
        throw Error('Invalid Lighthouse result for ' + name + ' (' + mode + ')');
      }
      const result = {
        name, mode, version: lhr.lighthouseVersion, score: Math.round(lhr.categories.performance.score * 100),
        ...Object.fromEntries(metrics.map(key => [key, lhr.audits[key].numericValue])),
        warnings: lhr.runWarnings.length
      };
      await writeFile('.local/audit/lh-' + name + '-' + mode + '.json', JSON.stringify(result, null, 2) + '\n');
      console.log(JSON.stringify(result));
    } finally {
      await browser.close();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await measure('http://localhost:8080/', 'before');
}
