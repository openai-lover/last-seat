// Execute on the buyer's isolated machine. The approved claim and the independently scanned
// note enter via standard input, never a URL. A result establishes consistency only.
import {verifyOutput} from '../src/buyer/receipt.ts'
import {assertReceiver} from '../src/adapter/noir.ts'
let input=''
try{
 for await(const chunk of process.stdin){input+=chunk;if(input.length>12000)throw Error()}
 const {expected,observed}=JSON.parse(input)
 assertReceiver(expected.address,expected.pool)
 if(!expected.memo||!expected.txid||!expected.units)throw Error()
 console.log({scope:'Supplied wallet data only',...verifyOutput(expected,observed)})
}catch{console.log({status:'inconclusive',reason:'Missing or invalid local note data'})}
