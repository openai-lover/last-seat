import {is_valid_zcash_address,get_address_receivers} from '@elemental-zcash/zaddr_wasm_parser'
import {ZcashClient,type SendTransactionParams} from '@noir-wallet/sdk/chains/zcash'
export type Pool='sapling'|'orchard'
export function assertReceiver(address:string,pool:Pool){
 if(!/^(utest1|ztestsapling1)/.test(address)||!['sapling','orchard'].includes(pool)||!is_valid_zcash_address(address))throw Error('Expected a testnet shielded address')
 const receivers=get_address_receivers(address)
 if(!receivers[pool]||receivers.p2sh||receivers.p2pkh)throw Error('Receiver unavailable or ambiguous')
}
export function validateBytes(text:string){
 const count=new TextEncoder().encode(text).length
 if(count>512)throw Error('Memo exceeds 512 UTF-8 bytes')
 return count
}
export function memo(reference:string,address:string,pool:Pool){
 if(!/^[0-9a-f]{32}$/.test(reference))throw Error('Invalid reference')
 assertReceiver(address,pool)
 const text=['LS1',reference,address].join('|')
 validateBytes(text)
 return text
}
export function zec(units:bigint){
 if(units<=0n||units>2100000000000000n)throw Error('Invalid amount')
 return String(units/100000000n)+'.'+String(units%100000000n).padStart(8,'0')
}
// This harness only ever constructs a recording provider. It cannot access an extension.
export async function adapterCheck(to:string,pool:Pool,reference:string,address:string,units:bigint){
 assertReceiver(to,pool)
 const args:SendTransactionParams={to,amount:zec(units),memo:memo(reference,address,pool),fundingSource:'shielded'}
 const events:string[]=[]
 const wallet=new ZcashClient({
  request:async ({method,params})=>{
   if(method!=='zcash_sendTransaction'||params?.length!==1||params[0]!==args)throw Error('Request changed')
   events.push(method)
   return 'local-request-only'
  },on:()=>{},disconnect:async()=>{}
 })
 await wallet.sendTransaction(args)
 return {source:'Noir Wallet SDK 2.2.1, recording provider',events,networkBroadcasts:0}
}
