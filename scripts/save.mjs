import { execFileSync } from 'node:child_process';
import { setTimeout as wait } from 'node:timers/promises';
import { git, checkTarget, checkHistory } from './guard.mjs';
import { check } from './check.mjs';

const repo = 'luxsordel/runtime-m-redesign';
function gh(...args) {
  return execFileSync('gh', [...args, '--repo', repo], {
    encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000
  }).trim();
}

async function save() {
  const branch = git('branch', '--show-current');
  checkTarget(git('remote', 'get-url', '--push', '--all', 'origin'), branch);
  checkTarget(git('remote', 'get-url', 'origin'), branch);
  if (git('config', '--get', 'core.hooksPath') !== '.githooks') throw Error('Enable .githooks first.');
  const staged = git('diff', '--cached', '--name-only', '-z');
  const message = process.argv[2];
  if (staged && !/^(feat|fix|docs|test|ci|chore|refactor|perf|style|build)(\([a-z0-9._/-]+\))?!?: [^\r\n]+$/.test(message ?? '')) {
    throw Error('Pass one Conventional Commits title for the staged changes.');
  }
  if (!staged && message) throw Error('Stage only reviewed files first. Retry an existing commit without a title.');
  const snapshot = git('write-tree');
  await check();
  if (snapshot !== git('write-tree')) throw Error('The index changed during checks.');
  if (staged) git('commit', '-m', message);
  const head = git('rev-parse', 'HEAD');
  if (!git('rev-list', head, '^origin/main')) throw Error('No commits ahead of origin/main.');
  checkHistory(head);
  git('push', '--set-upstream', 'origin', branch);
  console.log('Saved', head.slice(0, 10), branch);
  const prs = JSON.parse(gh('pr', 'list', '--head', branch, '--base', 'main', '--state', 'open', '--json', 'url'));
  const url = prs[0]?.url ?? gh('pr', 'create', '--draft', '--head', branch, '--base', 'main',
    '--title', git('log', '-1', '--format=%s'), '--body',
    'Состояние и следующий шаг — в docs/progress.md. Локально проверены Docker Compose, PHP, JSON, четыре страницы и sitemap. Публикация сайта не выполняется.');
  console.log(url);
  for (let attempt = 0; attempt < 60; attempt++) {
    const runs = JSON.parse(gh('run', 'list', '--workflow', 'ci.yml', '--commit', head,
      '--event', 'pull_request', '--json', 'status,conclusion,url'));
    if (runs[0]?.status === 'completed') {
      console.log('CI:', runs[0].conclusion, runs[0].url);
      if (runs[0].conclusion !== 'success') process.exitCode = 1;
      return;
    }
    await wait(10000);
  }
  throw Error('Pushed. CI not confirmed within 10 minutes. Check the PR before continuing.');
}

save().catch(error => {
  console.error(error.status != null ? 'Command failed: ' + error.path + '. Check git status and PR before retrying.' : error.message);
  process.exitCode = 1;
});
