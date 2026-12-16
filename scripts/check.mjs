import { execFileSync } from 'node:child_process';
import { setDefaultResultOrder } from 'node:dns';
import { pathToFileURL } from 'node:url';
import { git, checkTree } from './guard.mjs';

export async function check() {
  checkTree();
  const run = (program, args, input) => execFileSync(program, args, {
    input, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, timeout: 90000
  });
  run('git', ['diff', '--cached', '--check']);
  run('docker', ['compose', 'config', '--quiet']);
  run('node', ['--test', 'scripts/guard.test.mjs']);
  for (const file of git('ls-files', '-z', '--', 'wp-content/*.php').split('\0').filter(Boolean)) {
    const source = run('git', ['show', ':' + file]);
    run('docker', ['compose', 'exec', '-T', 'wordpress', 'php', '-l'], source);
    console.log('PHP OK', file);
  }
  setDefaultResultOrder('ipv4first');
  for (const route of ['/', '/offerings/', '/portfolio/', '/contact/', '/sitemap_index.xml', '/page-sitemap.xml']) {
    const result = await fetch('http://localhost:8080' + route, {
      redirect: 'manual', signal: AbortSignal.timeout(60000)
    });
    const body = await result.text();
    const expected = route.endsWith('.xml') ? /<(sitemapindex|urlset)\b/i : /<body\b/i;
    if (result.status !== 200 || !expected.test(body) || /<b>Fatal error<\/b>|id="error-page"/i.test(body)) {
      throw Error('Local page check failed: ' + route + ' (' + result.status + ')');
    }
    console.log('HTTP 200', route);
  }
  console.log('Project checks passed.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  check().catch(error => {
    console.error(error.status != null ? 'Command failed: ' + error.path : error.message);
    process.exitCode = 1;
  });
}
