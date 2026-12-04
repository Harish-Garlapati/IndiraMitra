import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..', '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

function waitForUrl(url, timeoutMs = 45000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch {
        // retry
      }
      if (Date.now() - start > timeoutMs) {
        return reject(new Error(`Timed out waiting for ${url}`));
      }
      setTimeout(tick, 750);
    };
    tick();
  });
}

function killTree(pid) {
  if (!pid) return;
  try {
    if (isWin) {
      spawn('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      process.kill(pid, 'SIGTERM');
    }
  } catch {
    // ignore
  }
}

async function main() {
  const backendProc = spawn('node', ['dist/src/main.js'], {
    cwd: path.join(root, 'backend'),
    stdio: 'pipe',
    env: process.env,
  });

  const frontendProc = spawn(npmCmd, ['run', 'start', '--workspace=@sakhisetu/frontend'], {
    cwd: root,
    stdio: 'pipe',
    shell: isWin,
    env: process.env,
  });

  let exitCode = 1;
  try {
    await waitForUrl('http://127.0.0.1:4000/api/v1/health');
    await waitForUrl('http://127.0.0.1:3000');
    console.log('Backend and Frontend servers ready. Launching Playwright Frontend UI tests...');

    exitCode = await new Promise((resolve) => {
      const pw = spawn(npmCmd, ['run', 'test:e2e', '--workspace=@sakhisetu/frontend'], {
        cwd: root,
        stdio: 'inherit',
        shell: isWin,
      });
      pw.on('exit', (code) => resolve(code ?? 1));
    });
  } finally {
    killTree(backendProc.pid);
    killTree(frontendProc.pid);
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
