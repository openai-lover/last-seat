// Runs offline. The only output is an allowlist of facts about a completed local check.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { classify } from './check.mjs';
const read = (k) => JSON.parse(fs.readFileSync('private/' + k));
const must = (x) => {
  if (!x) throw Error('Observation mismatch');
};
const depth = (n) => n.tip - n.mined + 1;
const tool = './target/release/seat-zec-receipt';
try {
  for (const mode of ['check', 'preflight', 'receive'])
    execFileSync(tool, [mode], { stdio: 'ignore' });
  const { expected: e, observed: n } = read('receipt.json');
  const first = read('initial-receipt.json').observed;
  const obs = read('refund-obs'),
    start = read('funded-obs');
  must(
    obs.providers === 2 &&
      start.providers === 2 &&
      n.mined === obs.start &&
      n.tip === obs.end &&
      n.scanned === obs.end &&
      obs.end >= obs.start,
  );
  must(
    n.txid === first.txid &&
      n.mined === first.mined &&
      depth(first) <= depth(n),
  );
  must(
    fs.readFileSync('private/accepted', 'utf8') === '1' &&
      fs
        .readFileSync('private/refund-tx')
        .equals(fs.readFileSync('private/candidate')),
  );
  const memo = JSON.parse(n.memo);
  must(
    memo.commitment === read('order.json').commitment && memo.units === n.units,
  );
  const amount = n.units === fs.readFileSync('private/units', 'utf8').trim();
  const match = ['txid', 'pool', 'index', 'address', 'units', 'memo'].every(
    (k) => e[k] === n[k] && first[k] === n[k],
  );
  must(
    amount &&
      match &&
      n.address !== fs.readFileSync('private/merchant.ua', 'utf8') &&
      n.pool === 'ironwood',
  );
  const status = classify(e, n);
  must(status === (depth(n) >= 10 ? 'verified' : 'pending'));
  let nineBlockReplay = null;
  if (depth(n) >= 9) {
    execFileSync(tool, ['nine'], { stdio: 'ignore' });
    const prior = read('receipt-nine.json').observed;
    must(
      depth(prior) === 9 &&
        prior.txid === n.txid &&
        prior.mined === n.mined &&
        prior.scanned === prior.tip,
    );
    must(classify(e, prior) === 'pending');
    nineBlockReplay = {
      historicalPrefix: true,
      blocksScanned: depth(prior),
      separateTreeCheck: true,
      status: classify(e, prior),
    };
  }
  const controls = {};
  if (status === 'verified') {
    const controlsToTest = [
      ['oneZatoshiShort', { units: String(BigInt(n.units) - 1n) }, 'rejected'],
      ['differentOrderMemo', { memo: '{}' }, 'rejected'],
      [
        'differentReceiver',
        { address: fs.readFileSync('private/merchant.ua', 'utf8') },
        'rejected',
      ],
      ['wrongPool', { pool: 'orchard' }, 'rejected'],
      ['wrongIndex', { index: n.index + 1 }, 'rejected'],
      ['wrongNetwork', { network: 'other' }, 'rejected'],
      [
        'nineConfirmations',
        { tip: n.mined + 8, scanned: n.mined + 8 },
        'pending',
      ],
      ['incompleteScan', { scanned: n.tip - 1 }, 'pending'],
      ['reorgFlag', { reorg: true }, 'pending'],
    ];
    for (const [name, edit, want] of controlsToTest) {
      const got = classify(e, { ...n, ...edit });
      must(got === want);
      controls[name] = got;
    }
  }
  const report = {
    version: 1,
    scope:
      'One shielded refund between two fresh accounts controlled by the test operator. The late-payment trigger and seat scenario were simulated.',
    environment: 'Zcash public testnet',
    dateUTC: new Date(obs.verifiedAt).toISOString().slice(0, 10),
    realMoneyUsed: false,
    networkAsset: 'TAZ',
    faucet: 'Valar testnet faucet',
    libraries: {
      zcash_client_backend: '0.26.0',
      zcash_primitives: '0.32.1',
      orchard: '0.17.0',
    },
    providers: ['testnet.lwd.zfnd.org', 'testnet.zec.rocks'],
    funding: { walletDecrypted: true, scanAndTreeMatch: true },
    refund: {
      status,
      shieldedPool: 'Ironwood',
      broadcastAccepted: true,
      oneIndependentRecipientOutput: true,
      transparentBundle: false,
      signedBytesEqualMinedBytes: true,
      outputIndexMatched: true,
      netAmountMatched: amount,
      orderCommitmentInsideShieldedMemo: true,
      receiverMatched: true,
      unrelatedWalletMatches: 0,
      compactScanMatchesFullDecryption: true,
      notePositionAndWitnessVerified: true,
      blockAndTreeAgreement: true,
      initialObservedDepth: depth(first),
      initialState: classify(e, first),
      nineBlockReplay,
      blocksChecked: depth(n),
      windowLimit: 10,
      requiredDepth: 10,
    },
    controls: {
      scope:
        'Local changes to a copy of the observed receipt. No other payment was made.',
      results: controls,
    },
    limitations: [
      'Private observations were redacted. This summary does not expose a publicly verifiable payment proof.',
      'Two lightwallet servers supplied the data. The bounded scan checks links and the note tree without full-node consensus validation.',
      'The receipt is matched locally. No cross-chain atomic settlement, independent user observation, or Noir Wallet service is claimed.',
    ],
  };
  console.log(JSON.stringify(report, null, 2));
} catch {
  console.error('Receipt audit incomplete. No report issued.');
  process.exitCode = 1;
}
