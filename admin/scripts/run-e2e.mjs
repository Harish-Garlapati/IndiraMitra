import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const adminDir = path.resolve(__dirname, '..');
const backendDir = path.resolve(adminDir, '..', 'backend');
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
    cwd: backendDir,
    stdio: 'pipe',
    env: process.env,
  });

  const adminProc = spawn(npmCmd, ['run', 'start'], {
    cwd: adminDir,
    stdio: 'pipe',
    shell: isWin,
    env: process.env,
  });

  let exitCode = 1;
  try {
    await waitForUrl('http://127.0.0.1:4000/api/v1/health');
    await waitForUrl('http://127.0.0.1:3001');
    console.log('Backend and Admin servers ready. Launching Playwright Admin UI tests...');

    exitCode = await new Promise((resolve) => {
      const pw = spawn(npmCmd, ['run', 'test:e2e'], {
        cwd: adminDir,
        stdio: 'inherit',
        shell: isWin,
      });
      pw.on('exit', (code) => resolve(code ?? 1));
    });
  } finally {
    killTree(backendProc.pid);
    killTree(adminProc.pid);
  }

  process.exit(exitCode);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
