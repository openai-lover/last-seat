import fs from 'node:fs';
if (process.argv[2] !== '--request-test-tokens')
  throw Error('Explicit faucet request flag required');
const read = (key) => fs.readFileSync('private/' + key, 'utf8');
const save = (k, x) =>
  fs.writeFileSync('private/' + k, JSON.stringify(x), {
    mode: 0o600,
    flag: 'wx',
  });
const url = 'https://faucet.testnet.valargroup.dev/api/';
async function call(m, opt) {
  const r = await fetch(url + m, {
    ...opt,
    redirect: 'error',
    signal: AbortSignal.timeout(18000),
  });
  console.log('http', r.status);
  if (!r.ok) throw Error('unavailable');
  return r.json();
}
try {
  const { ready, network, chainHeight, walletSynced } = await call('status');
  console.log(ready, network, chainHeight, walletSynced);
  if (!ready || !walletSynced || network !== 'testnet' || chainHeight < 4465026)
    throw Error();
  const address = read('merchant.ua');
  if (!/^utest1[0-9a-z]{30,300}$/.test(address)) throw Error();
  if (!fs.existsSync('private/claim')) {
    save('attempt', { chainHeight });
    save(
      'claim',
      await call('claim', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ address }),
      }),
    );
  }
  const { id } = JSON.parse(read('claim'));
  if (!/^[a-zA-Z0-9_-]+$/.test(String(id))) throw Error();
  for (let i = 0; i < 9; i++) {
    const c = await call('claim/' + id);
    if (!['queued', 'sending', 'sent', 'failed', 'review'].includes(c.status))
      throw Error();
    console.log(c.status);
    if (c.status === 'sent' && /^[a-f0-9]{64}$/.test(c.txid)) {
      save('funded', c);
      break;
    }
    if (['review', 'failed'].includes(c.status)) break;
    await new Promise((r) => setTimeout(r, 6000));
  }
} catch {
  console.log('stopped without retry');
  process.exitCode = 1;
}
