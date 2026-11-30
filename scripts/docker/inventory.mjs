// Leitura local de sinais de instalação. Só ids e data atravessam o limite do Mac.
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { SIGNALS, OFF_REGISTRY, findOnPath } from '../../packages/core/src/harness/catalog.ts';

const directory = join(import.meta.dirname, '../../workspace');
const file = join(directory, 'mac-harnesses.json');
const signals = [...Object.entries(SIGNALS), ...OFF_REGISTRY.map((h) => [h.id, h.signals])];

function scan() {
  const ids = signals.filter(([, names]) => names.some((name) => findOnPath(name))).map(([id]) => id);
  mkdirSync(directory, { recursive: true });
  const tmp = file + '.' + process.pid;
  writeFileSync(tmp, JSON.stringify({ at: Date.now(), ids }));
  renameSync(tmp, file);
}

scan();
if (!process.argv.includes('--once')) {
  setInterval(() => {
    try {
      const running = execFileSync('docker', ['inspect', '--format', '{{.State.Running}}', 'buddy-fenix-prod'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 });
      if (running.trim() !== 'true') process.exit(0);
    } catch { process.exit(0); }
    scan();
  }, 30_000);
}
