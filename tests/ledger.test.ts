import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Ledger,order} from '../src/merchant/ledger.ts'
import {verifyOutput} from '../src/buyer/receipt.ts'
import {validateBytes,assertReceiver,memo,zec} from '../src/adapter/noir.ts'
import {sapling,unified} from '../fixtures/receivers.ts'
import {permutations,incoming,run} from '../scripts/experiment.ts'
import {seat} from '../scripts/seat.ts'
for(const sequence of permutations)test('restart and replay '+sequence,async()=>{
 const r=await run(sequence)
 assert.deepEqual([r.bOnly,r.duplicates,r.admissions,r.obligations,r.dispatches,r.extra],[true,2,1,1,1,0])
 assert.equal(r.check.status,'verified');assert.equal(r.short.status,'rejected')
 assert.equal(r.state,'broadcast uncertain')
 assert.equal(r.adapter.networkBroadcasts,0)
})
test('run compiled Solidity in an isolated VM',async()=>{
 const r=await seat()
 assert.deepEqual(r.events,['Reserved 1','ScanCleared 1','Reserved 2','Issued 2'])
 assert.equal(r.calls.filter(c=>c.method==='issue'&&c.ok).length,1)
})
test('testnet receiver and accounting boundaries',()=>{
 assertReceiver(sapling,'sapling')
 assert.throws(()=>assertReceiver(unified,'orchard'))
 for(const bad of ['tex1','t1','Bonsai','utest1x',sapling+'1'])assert.throws(()=>assertReceiver(bad,'sapling'))
 assert.equal(zec(1n),'0.00000001');assert.throws(()=>zec(0n))
 assert.throws(()=>memo('x',sapling,'sapling'))
})
test('UTF-8 byte limit',()=>{
 for(const bytes of [511,512])assert.equal(validateBytes('예'.repeat(170)+'x'.repeat(bytes-510)),bytes)
 assert.throws(()=>validateBytes('예'.repeat(171)))
})
test('review under reorg, gaps, missing memo, deadline and duplicate outputs',()=>{
 const db=new Ledger(':memory:'),o=order(1,160,sapling,'sapling'),n=incoming(o)
 for(const change of [{reorg:true},{scanned:n.tip-1},{memo:''},{mined:102}])assert.equal(db.observe(o,{...n,...change},258,unified),'hold')
 assert.equal(db.observe(o,n,250,unified),'hold')
 for(const change of [{network:'mainnet'},{memo:n.memo+'|extra'},{memo:memo(o.ref,unified,'sapling')},{units:'1250001'}])assert.equal(db.observe(o,{...n,...change},258,unified),'quarantine')
 assert.equal(db.observe(o,n,258,unified),'return')
 assert.equal(db.observe(o,{...n,index:3},258,unified),'quarantine')
 assert.equal(db.reserveOnce(o.ref,false),false)
 assert.equal(db.reserveOnce(o.ref,true),true)
 assert.equal(db.reserveOnce(o.ref,true),false)
 assert.equal(db.appeal('other',o.token,300),false)
 assert.equal(db.appeal(o.ref,'bad',300),false)
 assert.equal(db.appeal(o.ref,o.token,300000),false)
 assert.equal(db.appeal(o.ref,o.token,300),true)
 assert.equal(db.appeal(o.ref,o.token,300),false)
 db.close()
})
test('same value is insufficient',()=>{
 const o=order(1,160,sapling,'sapling'),n=incoming(o)
 assert.equal(verifyOutput(n,null).status,'inconclusive')
 for(const change of [{txid:'a'.repeat(64)},{index:3},{network:'mainnet'},{address:sapling},{units:'1249999'},{pool:'transparent'},{memo:'wrong'}])assert.equal(verifyOutput(n,{...n,...change}).status,'rejected')
})
