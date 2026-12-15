// Публикация продакшен-сборки (dist/) на GitHub Pages в ветку gh-pages.
// Запуск из корня проекта:  npm run deploy   (сначала собирает проект, затем пушит dist)
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');

if (!existsSync(resolve(dist, 'index.html'))) {
  console.error('Нет dist/index.html — сначала выполните npm run build.');
  process.exit(1);
}

const remote = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' }).trim();
if (!remote) {
  console.error('Не настроен git remote origin.');
  process.exit(1);
}

const run = (cwd, ...args) => execFileSync('git', args, { cwd, stdio: ['ignore', 'inherit', 'inherit'] });

// GitHub Pages не должен прогонять файлы через Jekyll
writeFileSync(resolve(dist, '.nojekyll'), '');

// Каждый деплой — один чистый коммит в gh-pages
if (existsSync(resolve(dist, '.git'))) rmSync(resolve(dist, '.git'), { recursive: true, force: true });

run(dist, 'init', '-b', 'gh-pages');
run(dist, 'add', '-A');
run(
  dist,
  '-c',
  'user.name=Step11kk Weather deploy',
  '-c',
  'user.email=deploy@users.noreply.github.com',
  'commit',
  '-m',
  `deploy ${new Date().toISOString()}`,
);
run(dist, 'remote', 'add', 'origin', remote);
run(dist, 'push', '--force', 'origin', 'gh-pages');
// Служебный .git внутри dist больше не нужен
rmSync(resolve(dist, '.git'), { recursive: true, force: true });

console.log(`Готово: ветка gh-pages отправлена в ${remote}`);
