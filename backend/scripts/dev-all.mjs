import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const services = [
  { name: 'backend', cwd: path.join(rootDir, 'backend'), color: '\x1b[36m' },
  { name: 'frontend', cwd: path.join(rootDir, 'frontend'), color: '\x1b[33m' },
];

const resetColor = '\x1b[0m';
const children = [];
let shuttingDown = false;

function prefixLines(stream, label, color, output) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      output.write(`${color}[${label}]${resetColor} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      output.write(`${color}[${label}]${resetColor} ${buffer}\n`);
    }
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed && child.pid) {
      if (isWindows) {
        spawn('taskkill', ['/pid', String(child.pid), '/f', '/t'], {
          stdio: 'ignore',
        });
      } else {
        child.kill('SIGTERM');
      }
    }
  }
  setTimeout(() => process.exit(exitCode), 300);
}

for (const svc of services) {
  const child = spawn(npmCmd, ['run', 'dev'], {
    cwd: svc.cwd,
    shell: isWindows,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  children.push(child);

  prefixLines(child.stdout, svc.name, svc.color, process.stdout);
  prefixLines(child.stderr, svc.name, svc.color, process.stderr);

  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(
        `[${svc.name}] berhenti dengan kode keluar ${code ?? 'unknown'}`
      );
      shutdown(code ?? 1);
    }
  });
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
