import {test} from 'node:test'
import assert from 'node:assert/strict'
import captured from '../evidence/depth.json' with {type:'json'}
import {depthControl,windowOf} from '../src/buyer/depth.ts'
import {sample} from '../src/buyer/trial.ts'
import {show} from '../fixtures/scenario.ts'

test('public testnet sequence supplies both replay heights to the synthetic note check',()=>{
 const r=depthControl()
 assert.deepEqual(r,{mined:4775130,previous:4775138,tip:4775139,blocks:10,sources:2,outputs:2,brokenLinkRejected:true})
 const evaluate=sample(r.mined)
 const short=evaluate(String(show.units),r.previous-r.mined+1)
 assert.equal(short.note.tip,r.previous)
 assert.equal(short.status,'inconclusive')
 const full=evaluate(String(show.units),r.tip-r.mined+1)
 assert.equal(full.note.tip,r.tip)
 assert.equal(full.status,'verified')
 assert.equal(evaluate(String(show.units-1n),10).status,'rejected')
})
test('one inconsistent source, truncated window, changed chain or duplicate provider fails closed',()=>{
 for(const change of [
  (s:typeof captured)=>{s.sources[0].blocks[5].time++},
  (s:typeof captured)=>{s.sources[1].blocks.pop()},
  (s:typeof captured)=>{s.sources[0].chain='main'},
  (s:typeof captured)=>{s.sources[1].url=s.sources[0].url},
  (s:typeof captured)=>{s.sources[0].blocks[4].saplingOutputs++},
  (s:typeof captured)=>{s.sources[1].blocks[3].depth--},
  (s:typeof captured)=>{s.sources[0].blocks[0].saplingOutputs=0}
 ]){
  const copy=structuredClone(captured)
  change(copy)
  assert.throws(()=>windowOf(copy))
 }
})
