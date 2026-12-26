// Fixed Zcash Testnet endpoints. Unary subset of https://github.com/zcash/lightwallet-protocol/tree/main/walletrpc
import { connect } from 'node:http2';
import { strict as a } from 'node:assert';

import { once } from 'node:events';
const origin = ['https://testnet.lwd.zfnd.org', 'https://testnet.zec.rocks'];
function fields(data) {
  const m = new Map();
  let i = 0;
  function uint() {
    let n = 0n;
    for (let j = 0n; j < 70n; j += 7n) {
      if (i >= data.length) throw Error('Truncated uint');
      const c = data[i++];
      n |= BigInt(c & 127) << j;
      if (c < 128) return Number(n);
    }
    throw Error('Invalid uint');
  }
  while (i < data.length) {
    const tag = uint(),
      id = Math.floor(tag / 8),
      wire = tag % 8;
    a.ok(id > 0);
    let value;
    if (wire === 0) value = uint();
    else {
      const n = wire === 1 ? 8 : wire === 5 ? 4 : wire === 2 ? uint() : -1;
      if (n < 0 || n > data.length - i) throw Error('Bad protobuf frame');
      value = data.subarray(i, i + n);
      i += n;
    }
    if (!m.has(id)) m.set(id, []);
    m.get(id).push(value);
  }
  return { get: (k) => m.get(k)?.[0], all: (k) => m.get(k) || [] };
}
function heightMessage(n) {
  a.ok(Number.isSafeInteger(n) && n > 0);
  const values = [8];
  while (n >= 128) {
    values.push(128 + (n % 128));
    n = Math.floor(n / 128);
  }
  return Buffer.from([...values, n]);
}
async function rpc(client, method, entry, msg = Buffer.alloc(0)) {
  a.ok(
    [
      'GetLightdInfo',
      'GetLatestBlock',
      'GetBlock',
      'GetTransaction',
      'GetTreeState',
      'SendTransaction',
    ].includes(method),
  );
  const start = performance.now(),
    row = { method, ok: false };
  entry.calls.push(row);
  const req = client.request({
    ':method': 'POST',
    ':path': '/cash.z.wallet.sdk.rpc.CompactTxStreamer/' + method,
    'content-type': 'application/grpc',
    te: 'trailers',
    'grpc-timeout': '8S',
  });
  req.setTimeout(9000, () => req.destroy(Error('RPC timeout')));
  const chunks = [];
  let status,
    grpc,
    n = 0;
  req.on('response', (headers) => {
    status = headers[':status'];
    grpc = headers['grpc-status'];
  });
  req.on('trailers', (headers) => {
    grpc = headers['grpc-status'];
  });
  const header = Buffer.alloc(5);
  header.writeUInt32BE(msg.length, 1);
  req.end(Buffer.concat([header, msg]));
  try {
    for await (const chunk of req) {
      n += chunk.length;
      if (n > 2097152) throw Error('Large message');
      chunks.push(chunk);
    }
    const b = Buffer.concat(chunks);
    if (
      status !== 200 ||
      grpc !== '0' ||
      b[0] !== 0 ||
      b.length < 5 ||
      b.readUInt32BE(1) !== b.length - 5
    )
      throw Error('Read failure HTTP ' + status + ' gRPC ' + grpc);
    const result = fields(b.subarray(5));
    row.ok = true;
    return { ...result, raw: b.subarray(5) };
  } finally {
    row.ms = Math.round(performance.now() - start);
  }
}
export async function openProviders(n = 2) {
  const clients = [];
  for (const url of origin.slice(0, n)) {
    const entry = { url, calls: [], blocks: [] };
    const client = connect(url);
    client.setTimeout(12000, () => client.destroy(Error('Connection timeout')));
    client.on('error', () => {});
    try {
      await once(client, 'connect');
      const info = await rpc(client, 'GetLightdInfo', entry);
      entry.chain = info.get(4).toString();
      a.equal(entry.chain, 'test');
      entry.tip = (await rpc(client, 'GetLatestBlock', entry)).get(1);
      a.ok(Number.isSafeInteger(entry.tip) && entry.tip > 1000);
      clients.push({ client, entry });
    } catch (e) {
      entry.error = e.code || e.message;
      client.destroy();
    }
  }
  return clients;
}
export { rpc, fields, heightMessage };
