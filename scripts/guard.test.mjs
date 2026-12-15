import test from 'node:test';
import assert from 'node:assert/strict';
import { checkPath, checkContent, checkTarget } from './guard.mjs';

test('private data stays local even if added with git add -f', () => {
  for (const path of ['.env', '.env.local', 'wp-content/uploads/a.jpg', 'import/site.wpress',
    'backups/a.sql', 'docs/copy.SQL.gz', 'docs/screenshots/before.png', '.local/a.md',
    'wp-content/plugins/plugin.php', 'docs/auth.json', 'assets/images/raw.webp', 'docs/key.pem']) {
    assert.throws(() => checkPath(path), /Private/);
  }
  for (const path of ['.env.example', 'wp-content/mu-plugins/mail.php', 'wp-content/themes/runtime-m/theme.json',
    'docs/progress.md', 'docs/screenshots/public/home.webp']) checkPath(path);
});

test('reject accidental credentials, unexpected binaries and invalid JSON', () => {
  for (const sample of ['ghp_' + 'X'.repeat(36), 'DB_PASSWORD=' + 'example', 'sk-' + 'Y'.repeat(35)]) {
    assert.throws(() => checkContent('file.md', Buffer.from(sample)), /credential/);
  }
  assert.throws(() => checkContent('file.md', Buffer.of(0)), /binary/);
  assert.throws(() => checkContent('theme.json', Buffer.from('{')), SyntaxError);
  checkContent('theme.json', Buffer.from('{}'));
});

test('only project branches on project origin', () => {
  const url = 'https://github.com/luxsordel/runtime-m-redesign.git';
  checkTarget(url, 'feat/example');
  assert.throws(() => checkTarget(url, 'main'));
  assert.throws(() => checkTarget(url + '/other', 'fix/example'));
});
