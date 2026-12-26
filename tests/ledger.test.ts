import {show} from '../fixtures/scenario.ts'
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
 const db=new Ledger(':memory:'),o=order(1,160,sapling,'sapling',show.seat,show.units),n=incoming(o)
 assert.equal(db.register(o,unified,100),true)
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
 const o=order(1,160,sapling,'sapling',show.seat,show.units),n=incoming(o)
 assert.equal(verifyOutput(n,null).status,'inconclusive')
 for(const change of [{txid:'a'.repeat(64)},{index:3},{network:'mainnet'},{address:sapling},{units:'1249999'},{pool:'transparent'},{memo:'wrong'}])assert.equal(verifyOutput(n,{...n,...change}).status,'rejected')
})

test('arbitrary seats and generations require clearance and bind immutable terms',()=>{
 const db=new Ledger(':memory:')
 const hold=(g:number,seat='BOX-9')=>order(g,200*g,sapling,'sapling',seat,67899n)
 try{
  const first=hold(1),second=hold(2),third=hold(3),other=hold(1,'C4')
  assert(db.register(first,unified,100))
  assert(!db.register(second,unified,290,true),'grace not elapsed')
  assert(!db.register(second,unified,291),'scan not cleared')
  assert(!db.register(third,unified,291,true),'cannot skip a generation')
  assert(db.register(second,unified,291,true))
  assert(db.register(third,unified,491,true))
  assert(db.register(other,unified,100))
  assert.equal(db.observe({...third,seat:'C4'},incoming(third),550,unified),'quarantine')
  assert.equal(db.observe(third,incoming(third),550,unified,450),'quarantine')
  assert.equal(db.observe(second,incoming(second),510,unified,399),'hold','late scan of prior payment')
  assert.equal(db.observe(second,incoming(second),510,unified,402),'return')
  assert.equal(db.observe(third,incoming(third),630,unified,599),'admit','paid before deadline, scanned in grace')
  assert(!db.register(hold(4),unified,700,true),'cannot reassign sold seat')
  assert.equal(db.observe(other,incoming(other),190,unified),'admit')
  assert.equal(db.db.prepare('SELECT COUNT(*) n FROM admitted').get()?.n,2)
 }finally{db.close()}
})

import {runTrial} from '../src/adapter/trial.ts'
test('the same browser trial uses the SDK recording provider and independently verifies the return amount',async()=>{
 const exact=await runTrial(String(show.units))
 assert.equal(exact.decision,'verified')
 assert.equal(exact.broadcasts,0)
 assert.equal(exact.requests,2)
 assert.equal(exact.pending,'inconclusive')
 for(const value of [String(show.units-1n),String(show.units+1n),'1.0','0','-1',''])assert.equal((await runTrial(value)).decision,'rejected')
})
