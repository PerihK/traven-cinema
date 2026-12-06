// Публикует dist/ в ветку gh-pages репозитория PerihK/traven-landscape без засорения рабочей ветки.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dist = path.join(root, 'dist');
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  throw new Error('dist/index.html не найден — сначала выполните npm run build');
}

const run = (args, opts = {}) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...opts.env },
    input: opts.input,
  }).trim();

const remoteUrl = run(['remote', 'get-url', 'origin']);
const tmpIndex = path.join(os.tmpdir(), `traven-ghpages-idx-${Date.now()}`);

try {
  // Строим git tree ровно из содержимого dist/ через временный индекс
  const env = { GIT_INDEX_FILE: tmpIndex, GIT_WORK_TREE: dist };
  run(['add', '--all', '--force'], { env });
  const tree = run(['write-tree'], { env });

  const remote = run(['ls-remote', '--heads', 'origin', 'gh-pages']).split(/\s+/)[0];
  let parentArgs = [];
  if (remote) {
    run(['fetch', '--no-tags', '--depth=1', 'origin', 'refs/heads/gh-pages']);
    if (run(['rev-parse', `${remote}^{tree}`]) === tree) {
      console.log('GitHub Pages уже актуален: https://perihk.github.io/traven-landscape/');
      process.exit(0);
    }
    parentArgs = ['-p', remote];
  }

  const commit = run(['commit-tree', tree, ...parentArgs], {
    input: `Deploy traven-landscape to GitHub Pages\n`,
  });
  run(['push', '--no-follow-tags', 'origin', `${commit}:refs/heads/gh-pages`]);
  console.log('Published to gh-pages:', commit);
  console.log('Remote:', remoteUrl);
  console.log('URL: https://perihk.github.io/traven-landscape/');
} finally {
  if (fs.existsSync(tmpIndex)) fs.rmSync(tmpIndex, { force: true });
}
