import {verifyOutput,type Note,type ReturnClaim} from './receipt.ts'
import {sapling} from '../../fixtures/receivers.ts'
import {show} from '../../fixtures/scenario.ts'

function randomHex(size:number){
 return Array.from(crypto.getRandomValues(new Uint8Array(size)),v=>v.toString(16).padStart(2,'0')).join('')
}
// Public encoding vector and random local identifiers. No wallet, scan or chain activity.
export function sample(mined=100){
 const claim:ReturnClaim={txid:randomHex(32),pool:'sapling',index:0,address:sapling,
  units:show.units.toString(),memo:randomHex(16)}
 return (units:string,depth=10)=>{
  const note:Note={...claim,units,network:'zcash-testnet',mined,tip:mined+depth-1,scanned:mined+depth-1,reorg:false}
  return {claim,note,...verifyOutput(claim,note)}
 }
}
