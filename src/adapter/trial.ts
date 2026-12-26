import {depthControl} from '../buyer/depth.ts'
import {ZcashClient,type MaxTransferParams} from '@noir-wallet/sdk/chains/zcash'
import {assertReceiver,memo,zec,adapterCheck} from './noir.ts'
import {sapling,unified} from '../../fixtures/receivers.ts'
import {show} from '../../fixtures/scenario.ts'
import {sample} from '../buyer/trial.ts'

export async function runTrial(units:string){
 const depth=depthControl()
 const compare=sample(depth.mined)
 const count=depth.tip-depth.mined+1
 const entered=compare(units,count)
 const full=compare(String(show.units),count),short=compare(String(show.units-1n),count)
 const pending=compare(String(show.units),depth.previous-depth.mined+1)
 if(full.status!=='verified'||short.status!=='rejected'||pending.status!=='inconclusive')throw Error('Unexpected refund control')
 const ref=crypto.randomUUID().replaceAll('-','')
 assertReceiver(sapling,'sapling')
 const request:MaxTransferParams={to:unified,fundingSource:'shielded',feeTier:'standard',memo:memo(ref,sapling,'sapling')}
 const client=new ZcashClient({
  request:async({method,params})=>{
   if(method!=='zcash_getMaxTransfer'||params?.length!==1||params[0]!==request)throw Error('Unrecognized estimate')
   return {maxAmount:zec(show.units),fee:'0.00010000'}
  },on:()=>{},disconnect:async()=>{}
 })
 const quote=await client.getMaxTransfer(request)
 if(quote.maxAmount!==zec(show.units))throw Error('Capacity mismatch')
 // The payment request is checked on a second inert provider, separate from the return note.
 const trace=await adapterCheck(unified,'sapling',ref,sapling,show.units)
 if(trace.events.length!==1||trace.networkBroadcasts!==0)throw Error('Local request check failed')
 return {depth,value:units,decision:entered.status,exact:full.status,short:short.status,pending:pending.status,
  receiver:'Sapling',requests:trace.events.length+1,broadcasts:trace.networkBroadcasts}
}
