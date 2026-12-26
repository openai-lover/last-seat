import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
if (process.argv[2] !== '--read-testnet')
  throw Error('Explicit public testnet read flag required');
let complete = false;
const stop = Date.now() + 20 * 60 * 1000;
while (Date.now() < stop) {
  const r = spawnSync(process.execPath, ['read.mjs', '--buyer'], {
    timeout: 70000,
    stdio: 'inherit',
  });
  if (r.status === 0) {
    const audit = spawnSync('./target/release/seat-zec-receipt', ['receive'], {
      timeout: 20000,
      stdio: 'inherit',
    });
    if (audit.status !== 0) throw Error('Receipt check failed.');
    if (!fs.existsSync('private/initial-receipt.json'))
      fs.copyFileSync(
        'private/receipt.json',
        'private/initial-receipt.json',
        fs.constants.COPYFILE_EXCL,
      );
    const { start, end } = JSON.parse(fs.readFileSync('private/refund-obs'));
    if (end - start + 1 >= 10) {
      complete = true;
      break;
    }
  }
  await new Promise((resolve) => setTimeout(resolve, 18500));
}

if (!complete) {
  console.error(
    'The ten-block observation is still pending. Retry only this read.',
  );
  process.exitCode = 2;
}
