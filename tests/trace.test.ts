import test from 'node:test'
import assert from 'node:assert/strict'
import seat from '../evidence/seat-public.json' with {type:'json'}
import {checkTimeline,walletReport} from '../src/trace-check.ts'

test('Saved BSC timeline has exactly one issuance after 128 seconds',()=>{
 const data=checkTimeline(seat)
 assert.equal(data.elapsed,128)
 for(const patch of [{hash:'0x'+'1'.repeat(64)},{time:seat.readyAt-1},{height:seat.deploy.height},
  {events:seat.reassign.events.filter(e=>e.event!=='Issued')},{events:[...seat.reassign.events,seat.reassign.events[2]]}]){
  assert.throws(()=>checkTimeline({...seat,reassign:{...seat.reassign,...patch}}))
 }
})
test('The wallet report requires both deployment binding and depth',()=>{
 const sample={network:'zcash-testnet',status:'matched',pool:'ironwood',deploymentMatched:true,
  minimumDepth:10,amountMatched:true,orderMatched:true,scanComplete:true,memoMatched:true,depthMet:true}
 assert.equal(walletReport(sample),'matched')
 for(const k of ['deploymentMatched','amountMatched','orderMatched','memoMatched','scanComplete','depthMet'])
  assert.equal(walletReport({...sample,[k]:false}),'unverified')
 assert.equal(walletReport({...sample,status:'pending',depthMet:false}),'observed')
 assert.equal(walletReport({...sample,status:'pending',depthMet:false,scanComplete:false}),'pending')
})
