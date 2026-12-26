import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classify } from './check.mjs';
// These syntactic values are local unit-test fixtures only. No key or valid receiving address.
const e = {
  pool: 'ironwood',
  index: 1,
  txid: 'f'.repeat(64),
  address: 'utest1' + 'a'.repeat(40),
  units: '42',
  memo: JSON.stringify({ commitment: '0x' + 'b'.repeat(64), units: '42' }),
};
const n = {
  ...e,
  network: 'zcash-testnet',
  mined: 31,
  tip: 40,
  scanned: 40,
  reorg: false,
};
test('ten linked observations meet the local policy', () =>
  assert.equal(classify(e, n), 'verified'));
for (const [name, delta] of Object.entries({
  short: { units: '41' },
  network: { network: 'other' },
  pool: { pool: 'orchard' },
  index: { index: 2 },
  receiver: { address: 'utest1' + 'b'.repeat(40) },
  memo: { memo: '{}' },
  transaction: { txid: '0'.repeat(64) },
})) {
  test('reject a changed ' + name, () =>
    assert.equal(classify(e, { ...n, ...delta }), 'rejected'),
  );
}
for (const [name, delta] of Object.entries({
  ninth: { tip: 39, scanned: 39 },
  reorganized: { reorg: true },
  incomplete: { scanned: 39 },
})) {
  test('keep ' + name + ' pending', () =>
    assert.equal(classify(e, { ...n, ...delta }), 'pending'),
  );
}
test('a shared malformed memo is still rejected', () =>
  assert.equal(
    classify({ ...e, memo: '{}' }, { ...n, memo: '{}' }),
    'rejected',
  ));
test('the public record stays redacted and consistent with its measured depth', () => {
  const text = readFileSync(
    new URL('./evidence.json', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(
    text,
    /\b(?:0x)?[0-9a-f]{40,}\b|utest1[a-z0-9]{15,}|\b\d{6,}\b/i,
  );
  const { refund: r, controls, providers, realMoneyUsed } = JSON.parse(text);
  assert.equal(realMoneyUsed, false);
  assert.equal(providers.length, 2);
  assert.equal(
    r.initialState,
    r.initialObservedDepth >= 10 ? 'verified' : 'pending',
  );
  assert.ok(
    r.initialObservedDepth > 0 &&
      r.initialObservedDepth <= r.blocksChecked &&
      r.blocksChecked <= 10,
  );
  assert.equal(r.status, r.blocksChecked === 10 ? 'verified' : 'pending');
  assert.equal(r.shieldedPool, 'Ironwood');
  for (const key of [
    'broadcastAccepted',
    'signedBytesEqualMinedBytes',
    'outputIndexMatched',
    'oneIndependentRecipientOutput',
    'compactScanMatchesFullDecryption',
    'netAmountMatched',
    'orderCommitmentInsideShieldedMemo',
    'notePositionAndWitnessVerified',
    'blockAndTreeAgreement',
    'receiverMatched',
  ])
    assert.equal(r[key], true);
  assert.equal(r.transparentBundle, false);
  assert.equal(r.unrelatedWalletMatches, 0);
  if (r.status === 'verified') {
    assert.equal(r.nineBlockReplay.status, 'pending');
    assert.equal(r.nineBlockReplay.blocksScanned, 9);
    assert.equal(r.nineBlockReplay.separateTreeCheck, true);
    assert.equal(controls.results.oneZatoshiShort, 'rejected');
    assert.equal(controls.results.nineConfirmations, 'pending');
    assert.equal(controls.results.incompleteScan, 'pending');
    assert.equal(controls.results.reorgFlag, 'pending');
  }
});
