import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', windowsHide: true, maxBuffer: 8 << 20 }).trimEnd();
}

const origin = 'https://github.com/luxsordel/runtime-m-redesign.git';
export function checkTarget(url, branch) {
  if (url !== origin || !/^(feat|fix|docs)\/[a-z0-9][a-z0-9._/-]*$/.test(branch)) {
    throw Error('Use the project origin and a feat/, fix/ or docs/ branch.');
  }
}

export function checkPath(path) {
  const name = path.toLowerCase();
  if (name === '.env.example' || name === 'assets/images/.gitkeep' || name === 'docs/screenshots/.gitkeep') return;
  if (/(^|\/)(\.env($|\.)|\.local\/|\.codex\/|uploads\/|import\/|backups?\/|auth\.json$|wp-config\.php$|node_modules\/)|\.(sql|wpress|pem|key|pfx|p12|zip|tar|7z|gz|log|bak|dump|sqlite|csv)(\.|$)/.test(name)
    || /^(assets\/images\/|docs\/screenshots\/(?!public\/)|wp-content\/(?!themes\/runtime-m\/|mu-plugins\/))/.test(name)) {
    throw Error('Private or unexpected file in Git: ' + path);
  }
}

export function checkContent(path, data) {
  if (data.includes(0)) {
    if (!/^(docs\/screenshots\/public\/|wp-content\/themes\/runtime-m\/).+\.(png|jpe?g|avif|webp|woff2)$/i.test(path)) {
      throw Error('Unexpected binary file: ' + path);
    }
    return;
  }
  const body = data.toString('utf8');
  if (/-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|github_pat_[\w]{30,}|gh[pousr]_[\w]{30,}|AKIA[A-Z0-9]{16}|sk-(?:proj-)?[\w-]{32,}|https?:\/\/[^/\s:@]+:[^/\s@]+@/i.test(body)
    || (path !== '.env.example' && /^\s*(?:DB_(?:ROOT_)?PASSWORD|WP_ADMIN_PASSWORD|API_KEY|GITHUB_TOKEN)\s*=\s*['"]?[\w-]{5,}/im.test(body))) {
    throw Error('Review possible credential in ' + path);
  }
  if (path.endsWith('.json')) JSON.parse(body);
}

export function checkTree(tree = null, seen = new Set()) {
  const files = tree ? git('ls-tree', '-rz', tree) : git('ls-files', '--stage', '-z');
  for (const entry of files.split('\0').filter(Boolean)) {
    const tab = entry.indexOf('\t');
    const path = entry.slice(tab + 1);
    const [mode, typeOrHash, hashOrStage] = entry.slice(0, tab).split(' ');
    if (!/^100(644|755)$/.test(mode) || (!tree && hashOrStage !== '0')) throw Error('Review Git entry: ' + path);
    checkPath(path);
    const hash = tree ? hashOrStage : typeOrHash;
    const id = hash + ':' + path;
    if (seen.has(id)) continue;
    const data = execFileSync('git', ['cat-file', 'blob', hash], { windowsHide: true, maxBuffer: 16 << 20 });
    checkContent(path, data);
    seen.add(id);
  }
}

export function checkHistory(head) {
  const seen = new Set();
  for (const sha of git('rev-list', head, '^refs/remotes/origin/main').split('\n').filter(Boolean)) {
    checkTree(sha, seen);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] === '--push') {
      const [, , , remote, url] = process.argv;
      if (remote !== 'origin') throw Error('Expected origin');
      for (const line of readFileSync(0, 'utf8').trim().split('\n')) {
        const [local, sha, dest] = line.split(' ');
        if (!dest?.startsWith('refs/heads/') || local !== dest) throw Error('Push a matching project branch.');
        checkTarget(url, dest.slice('refs/heads/'.length));
        checkHistory(sha);
      }
    } else {
      checkTree();
    }
    console.log('Git checks passed.');
  } catch (error) {
    console.error(error instanceof SyntaxError ? 'Invalid JSON in Git.' : error.message);
    process.exitCode = 1;
  }
}
