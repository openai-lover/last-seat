import {ZcashClient} from '@noir-wallet/sdk/chains/zcash'
import {strict as a} from 'node:assert'
import {writeFileSync,readFileSync} from 'node:fs'
import {sapling} from '../fixtures/receivers.ts'
import {memo,assertReceiver,validateBytes} from '../src/adapter/noir.ts'
const sdk=JSON.parse(readFileSync('node_modules/@noir-wallet/sdk/package.json')).version
a.equal(sdk,'2.2.1')
const report={sdk,at:new Date().toISOString(),scope:'Local official SDK getMaxTransfer against a non-network recording provider. Test-only amounts and encoding vectors. No funds or wallet.',sdkRequests:0,controls:[],walletConnections:0,broadcasts:0}
const args={to:sapling,memo:memo('a'.repeat(32),sapling,'sapling'),fundingSource:'shielded',feeTier:'standard'}
assertReceiver(args.to,'sapling')
const parse=s=>{
 if(typeof s!=='string'||! /^(0|[1-9][0-9]{0,7})(\.[0-9]{1,8})?$/.test(s))return null
 const [i,f='']=s.split('.')
 const n=BigInt(i)*100000000n+BigInt(f.padEnd(8,'0'))
 return n<=2100000000000000n?n:null
}
const samples=[['0.01250000','capacity only'],['0.01249999','short'],['0.012500001','unknown'],['1e-2','unknown'],['-1','unknown'],[null,'unknown']]
for(const [sample,want] of samples){
 const before=report.sdkRequests
 const client=new ZcashClient({request:async({method,params})=>{
  report.sdkRequests++
  a.equal(method,'zcash_getMaxTransfer');a.deepEqual(params,[args])
  return {maxAmount:sample,fee:'0.00010000'}
 },on:()=>{},disconnect:async()=>{}})
 const q=await client.getMaxTransfer(args)
 const units=parse(q.maxAmount)
 const status=units===null?'unknown':units>=1250000n?'capacity only':'short'
 a.equal(status,want);a.equal(report.sdkRequests,before+1)
 report.controls.push({syntheticMax:sample,status})
}
const deny=new ZcashClient({request:async()=>{throw Error('Unexpected provider call')},on:()=>{},disconnect:async()=>{}})
await a.rejects(deny.getMaxTransfer({...args,fundingSource:'bonsai'}),e=>e.message!=='Unexpected provider call')
a.equal(validateBytes('🎟'.repeat(128)),512)
a.throws(()=>validateBytes('🎟'.repeat(128)+'!'))
report.bonsaiMemo='rejected before provider'
report.applicationBoundary='512 UTF-8 bytes accepted, 513 rejected'
console.log(report)
if(process.argv.includes('--record'))writeFileSync('evidence/noir-capacity.json',JSON.stringify(report,null,2)+'\n')
