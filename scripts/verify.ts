import {run,permutations} from './experiment.ts'
import {seat} from './seat.ts'
import {writeFileSync} from 'node:fs'
const results=[]
for(const sequence of permutations){
 const start=performance.now()
 const output=await run(sequence)
 results.push({...output,ms:Number((performance.now()-start).toFixed(3))})
}
const chain=await seat()
const verified=results.every(r=>r.duplicates===2&&r.admissions===1&&r.bOnly&&r.obligations===1&&r.extra===0&&r.check.status==='verified'&&r.short.status==='rejected'&&r.adapter.events.length===1)
const report={observed:new Date().toISOString(),environment:'Synthetic payment inputs and local SQLite, recording provider',results,realReceipts:0}
if(process.argv.includes('--record')){
 writeFileSync('evidence/seat.json',JSON.stringify(chain,null,2)+'\n')
 writeFileSync('evidence/refund-redacted.json',JSON.stringify(report,null,2)+'\n')
}
console.log({local:verified?'verified':'rejected',events:chain.events,permutations:results.length,short:results[0].short,network:'inconclusive · No BSC deployment or shielded wallet output'})
if(!verified)process.exitCode=1
