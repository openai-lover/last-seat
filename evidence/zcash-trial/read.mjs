import fs from 'node:fs';
import { strict as a } from 'node:assert';
import { openProviders, rpc, fields, heightMessage } from './rpc.mjs';

const refund = process.argv.includes('--buyer');
const lookup = refund ? 'refund' : 'funded';
const txid = JSON.parse(fs.readFileSync('private/' + lookup)).txid;
a.ok(/^[0-9a-f]{64}$/.test(txid));
const target = Buffer.from(txid, 'hex').reverse();
const save = (f, b) =>
  fs.writeFileSync('private/' + lookup + '-' + f, b, { mode: 0o600 });
const clients = await openProviders();
try {
  a.equal(clients.length, 2);
  const both = async (method, msg) =>
    Promise.all(
      clients.map(({ client, entry }) => rpc(client, method, entry, msg)),
    );
  const [t, q] = await both(
    'GetTransaction',
    Buffer.concat([Buffer.from([26, 32]), target]),
  );
  const h = t.get(2),
    tip = Math.min(...clients.map((e) => e.entry.tip));
  console.log('two testnet providers', !!h, 'depth', h ? tip - h + 1 : 0);
  a.ok(h >= 4465026 && h <= tip && h === q.get(2) && t.get(1).equals(q.get(1)));
  save('tx', t.get(1));
  const stop = Math.min(tip, h + 9);
  let prev;
  for (let i = h; i <= stop; i++) {
    const [x, y] = await both('GetBlock', heightMessage(i));
    a.ok(x.get(2) === i && y.get(2) === i && x.get(3).equals(y.get(3)));
    if (prev) a.ok(x.get(4).equals(prev) && y.get(4).equals(prev));
    if (i === h)
      for (const b of [x, y])
        a.ok(b.all(7).some((e) => fields(e).get(2)?.equals(target)));
    const actions = (b) => b.all(7).flatMap((e) => fields(e).all(9));
    const ax = actions(x),
      ay = actions(y);
    a.ok(ax.length === ay.length && ax.every((act, i) => ay[i].equals(act)));
    prev = x.get(3);
    save('block' + i, x.raw);
  }
  const checkpoints =
    refund && stop === h + 9 ? [h - 1, h + 8, stop] : [h - 1, stop];
  for (const height of checkpoints) {
    const [t, u] = await both('GetTreeState', heightMessage(height));

    a.ok(
      t.get(2) === height &&
        u.get(2) === height &&
        t.get(7).equals(u.get(7)) &&
        t.get(3).equals(u.get(3)),
    );
    save('tree' + height, t.raw);
  }
  save(
    'obs',
    JSON.stringify({
      start: h,
      end: stop,
      verifiedAt: new Date().toISOString(),
      providers: 2,
    }),
  );
  console.log('source match', stop - h + 1);
} catch (e) {
  console.error(
    e.name,
    e.message.includes('Read failure')
      ? e.message
      : e.stack
          ?.split('\n')
          .find((s) => s.includes('read.mjs'))
          ?.split(':')
          .slice(-2)
          .join(':'),
  );
  process.exitCode = 1;
} finally {
  for (const { client } of clients) client.destroy();
}
