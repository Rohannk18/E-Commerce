// Legacy entry point now runs against an isolated SQLite database.
import { execFileSync } from 'node:child_process';
execFileSync(process.execPath, ['--require', 'tsx/cjs', '--test', 'scripts/commerce.test.cjs'], {
  stdio: 'inherit',
});
