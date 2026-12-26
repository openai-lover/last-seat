import fs from 'node:fs';
import { strict as a } from 'node:assert';
import { openProviders, rpc, heightMessage } from './rpc.mjs';

import { execFileSync } from 'node:child_process';
if (process.argv.length !== 3 || process.argv[2] !== '--broadcast-testnet-only')
  throw Error('Explicit testnet broadcast flag required');
const clients = await openProviders(1);
try {
  a.equal(clients.length, 1);
  const { client, entry } = clients[0];
  a.equal(entry.chain, 'test');
  a.ok(entry.tip >= 4465026);
  const height = JSON.parse(fs.readFileSync('private/funded-obs')).end;
  a.ok(entry.tip >= height && entry.tip - height < 30);
  execFileSync('./target/release/seat-zec-receipt', ['preflight'], {
    stdio: 'ignore',
  });
  const tx = fs.readFileSync('private/candidate');
  a.ok(tx.length > 1000 && tx.length < 50000);
  const bytes = Buffer.concat([
    Buffer.from([10]),
    heightMessage(tx.length).subarray(1),
    tx,
  ]);
  fs.writeFileSync('private/attempt-send', '1', { flag: 'wx', mode: 0o600 });
  const r = await rpc(client, 'SendTransaction', entry, bytes);
  const code = r.get(1) || 0;
  if (code !== 0) {
    const message = r.get(2)?.toString() || '';
    for (const pattern of [
      'fee',
      'expired',
      'unknown',
      'already',
      'anchor',
      'version',
      'proof',
      'signature',
      'branch',
      'duplicate',
    ]) {
      if (message.toLowerCase().includes(pattern))
        console.log('rejection category', pattern);
    }
    throw new Error('refused');
  }
  fs.writeFileSync('private/accepted', '1', { flag: 'wx', mode: 0o600 });
  console.log('Testnet submission returned code zero. Mining unconfirmed.');
} catch {
  console.log('Acceptance unavailable. No automatic retry.');
  process.exitCode = 1;
} finally {
  for (const { client } of clients) client.destroy();
}
