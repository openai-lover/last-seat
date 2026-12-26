// Fresh standalone demonstration. A random order reference substitutes for the external seat commitment.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
process.umask(0o077);
fs.mkdirSync('private', { mode: 0o700 });
execFileSync('./target/release/init', [], { stdio: 'ignore' });
const save = (k, t) =>
  fs.writeFileSync('private/' + k, t, { mode: 0o600, flag: 'wx' });
save('units', '1000000');
save(
  'order.json',
  JSON.stringify({ commitment: '0x' + randomBytes(32).toString('hex') }),
);
console.log(
  'Generated a fresh test-only order reference and two new local wallet seeds. Never share private/.',
);
