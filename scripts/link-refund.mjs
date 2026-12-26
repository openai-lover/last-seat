// Offline buyer-side comparison. Never print or persist the input object.
import {keccak256} from 'ethers'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {verifyOutput} from '../src/buyer/receipt.ts'
import {decodeDeployment,matchesOpening} from './link.mjs'

// The separate Rust scan reported an Ironwood output. Check supplied fields
// here only. Neither the Noir adapter nor its receiver parser handles this pool.
function ironwood(expected,note){
 const outcome=status=>({status})
 if(note.network!=='zcash-testnet'||expected.pool!=='ironwood'||note.index<0||
    !/^[0-9a-f]{64}$/.test(note.txid)||![note.mined,note.tip,note.scanned].every(n=>Number.isSafeInteger(n)&&n>0))
   return outcome('rejected')
 for(const k of ['txid','pool','index','address','units','memo'])if(expected[k]!==note[k])return outcome('rejected')
 if(note.scanned<note.tip||note.mined>note.tip)return outcome('inconclusive')
 if(note.tip-note.mined+1<10)return outcome('shallow')
 return outcome('verified')
}

export function compareLocalFields({opening,deploymentInput,expected,observed}={}){
 const result=status=>({network:'zcash-testnet',status,minimumDepth:10,
   scope:'Local comparison of supplied wallet fields. No public proof of receipt or settlement.'})
 try{
  const {first}=decodeDeployment(deploymentInput)
  if(!matchesOpening(first,opening))return result('rejected')
  const memo=JSON.stringify({commitment:first,units:opening.units})
  if(!expected||!observed)return result('pending')
  if(typeof expected.address!=='string'||!expected.address||expected.units!==opening.units||expected.pool!==observed.pool||
    expected.memo!==memo||observed.reorg!==false||!Number.isSafeInteger(observed.index))return result('rejected')
  const outcome=observed.pool==='ironwood'?ironwood(expected,observed):verifyOutput(expected,observed)
  if(!['verified','shallow'].includes(outcome.status))return result(outcome.status==='inconclusive'?'pending':'rejected')
  return {...result(outcome.status==='verified'?'matched':'pending'),pool:observed.pool,orderMatched:true,amountMatched:true,memoMatched:true,scanComplete:true,depthMet:outcome.status==='verified'}
 }catch{return result('rejected')}
}
// Hash of the full public creation input, independently fetched from the BSC
// 97 reservation receipt's transaction. No private memo or order data here.
export const creationHash='0xd0cc0f4ace651227088ea7f66cc1e3b1669a6e3280bd6a2d931f2481f6f4ad67'
export function verifyLocalRefund(input={}){
 try{
  if(keccak256(input.deploymentInput)===creationHash)
   return {...compareLocalFields(input),deploymentMatched:true}
 }catch{/* Missing or malformed local data. */}
 return {network:'zcash-testnet',status:'rejected',minimumDepth:10,deploymentMatched:false}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const result=verifyLocalRefund(JSON.parse(readFileSync(0,'utf8')))
  console.log(JSON.stringify(result,null,2))
  if(result.status!=='matched')process.exitCode=2
 }catch{console.error('No readable local receipt.');process.exitCode=1}
}
