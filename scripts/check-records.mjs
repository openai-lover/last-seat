// Check the stored public observations without opening a network connection.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { AbiCoder, id } from 'ethers'

const read = name => JSON.parse(readFileSync('evidence/' + name + '.json', 'utf8'))
const seat = read('seat-call')
const original = read('seat')
assert.equal(seat.sourceId, id(readFileSync('contracts/Seat.sol', 'utf8')))
assert.equal(seat.sourceId, original.sourceId)
assert.equal(seat.compiler, original.compiler)
assert.equal(seat.unchangedBlockHash, true)
assert.equal(seat.payments, 0)
assert.match(seat.block.hash, /^0x[0-9a-f]{64}$/)
assert.equal(seat.rpc.filter(r => r.method === 'eth_call').length, 2)
assert.ok(seat.rpc.every(r => r.ok && ['eth_chainId', 'eth_blockNumber', 'eth_getBlockByNumber', 'eth_call'].includes(r.method)))
assert.equal(seat.attempts.length, 2)
for (const run of seat.attempts) {
  const decoded = AbiCoder.defaultAbiCoder().decode(
    ['uint256', 'uint256', 'uint64', 'bool', 'bool', 'uint256'], run.returnData
  ).toArray()
  assert.deepEqual(decoded, [97n, BigInt(seat.block.height), 1n, true, true, 6n])
  assert.deepEqual([run.chainId, run.height, run.generation, run.ownerB, run.issued, run.invalidCallsRejected],
    [97, seat.block.height, 1, true, true, 6])
}

for (const name of ['compact-initial', 'compact-testnet']) {
  const sample = read(name)
  assert.equal(sample.walletScans, 0)
  assert.equal(sample.confirmedReceipts, 0)
  assert.equal(sample.twoSourcesAgree, true)
  assert.deepEqual(sample.sources.map(r => r.url), ['https://testnet.lwd.zfnd.org', 'https://testnet.zec.rocks'])
  for (const source of sample.sources) {
    assert.equal(source.chain, 'test')
    assert.ok(source.checked && source.calls.every(c => c.ok))
    assert.equal(source.blocks.length, 2)
    const [parent, child] = source.blocks
    assert.equal(child.height, parent.height + 1)
    assert.equal(parent.hashInternal, child.prevHashInternal)
    assert.equal(child.orchardCommitments - parent.orchardCommitments, child.orchardActions)
    assert.equal(child.saplingCommitments - parent.saplingCommitments, child.saplingOutputs)
    if (name === 'compact-testnet') assert.ok(child.orchardActions > 0)
    for (const block of source.blocks) {
      assert.match(block.hashInternal, /^[0-9a-f]{64}$/)
      assert.equal(block.depth, source.tip - block.height + 1)
      assert.ok(block.depth >= 10)
    }
  }
  // Providers may be one block apart at observation time.
  const content = source => source.blocks.map(({ depth, ...fields }) => fields)
  assert.deepEqual(content(sample.sources[0]), content(sample.sources[1]))
}
const noGrowth = read('compact-quiet')
assert.ok(noGrowth.selectionError && !noGrowth.twoSourcesAgree)
const capacity = read('noir-capacity')
assert.equal(capacity.sdk, '2.2.1')
assert.equal(capacity.broadcasts + capacity.walletConnections, 0)
assert.deepEqual(capacity.controls.map(x => x.status), ['capacity only', 'short', 'unknown', 'unknown', 'unknown', 'unknown'])
console.log('Consistent recorded observations. Two BSC call results, two Zcash block pairs, one failed activity search. No live refund evidence.')

const {depthControl}=await import('../src/buyer/depth.ts')
const control=depthControl()
assert.equal(control.tip-control.mined+1,10)
assert.equal(control.previous-control.mined+1,9)
assert.ok(control.brokenLinkRejected)
console.log('Recorded testnet depth. Synthetic payment only.',control)
