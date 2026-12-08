// Existing GitHub Actions entry point; no new dependencies or workflow required.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const script = fileURLToPath(new URL('./sync_v5.py', import.meta.url));
const python = process.platform === 'win32' ? 'python' : 'python3';
const result = spawnSync(python, [script, ...process.argv.slice(2)], {stdio:'inherit', timeout: 600_000});
if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
