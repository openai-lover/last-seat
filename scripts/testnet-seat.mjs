// Execute the actual Seat contract as an ephemeral read-only BSC testnet eth_call.
// No account, key, persistent contract, broadcast, linked wallet or testnet funds.
import {readFileSync,writeFileSync} from 'node:fs'
import {strict as a} from 'node:assert'
import {AbiCoder,id,keccak256} from 'ethers'
import solc from 'solc'
const url='https://bsc-testnet-dataseed.bnbchain.org'
const source=readFileSync('contracts/Seat.sol','utf8')
const wrapper=`
// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.9.0;
import "./Seat.sol";
contract Desk {
 function hold(Seat s,bytes32 k,bytes32 owner) external {
  s.reserve(k,0,owner,uint64(block.timestamp+120));
 }
 function issue(Seat s,bytes32 k,bytes32 owner) external {
  s.issue(k,1,owner,uint64(block.timestamp));
 }
}
contract ReadOnlyCheck {
 constructor() {
  Desk left=new Desk();
  Desk right=new Desk();
  Seat s=new Seat(address(left),address(right),address(this));
  bytes32 k=keccak256("show/1/seat/F12");
  bytes32 A=keccak256("synthetic A");
  bytes32 B=keccak256("synthetic B");
  right.hold(s,k,B);
  uint256 rejected=0;
  try left.hold(s,k,A) {} catch { rejected+=1; }
  try right.issue(s,k,B) {} catch { rejected+=1; }
  try s.issue(k,1,A,uint64(block.timestamp)) {} catch { rejected+=1; }
  try s.issue(k,0,B,uint64(block.timestamp)) {} catch { rejected+=1; }
  s.issue(k,1,B,uint64(block.timestamp));
  try s.issue(k,1,B,uint64(block.timestamp)) {} catch { rejected+=1; }
  try left.hold(s,k,A) {} catch { rejected+=1; }
  (uint64 gen,,,bytes32 owner,bool issued,)=s.seats(k);
  bytes memory result=abi.encode(block.chainid,block.number,gen,owner==B,issued,rejected);
  assembly {return(add(result,32),mload(result))}
 }
}`
const sources={'Seat.sol':{content:source},'ReadOnlyCheck.sol':{content:wrapper}}
const build=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{evmVersion:'paris',outputSelection:{'*':{'*':['evm.bytecode.object']}}}})))
if(!build.contracts)throw Error(JSON.stringify(build.errors))
const data='0x'+build.contracts['ReadOnlyCheck.sol'].ReadOnlyCheck.evm.bytecode.object
const rec={scope:'Ephemeral constructor simulation at a public BSC 97 block. Synthetic seat data. Zero contracts persisted, zero ZEC transactions.',at:new Date().toISOString(),compiler:solc.version(),url,sourceId:id(source),callDataHash:keccak256(data),rpc:[],attempts:[],payments:0}
async function rpc(method,params){
 a.ok(['eth_chainId','eth_blockNumber','eth_getBlockByNumber','eth_call'].includes(method))
 const idx=rec.rpc.length+1,entry={method,at:new Date().toISOString(),ok:false},start=performance.now()
 try{
  const resp=await fetch(url,{method:'POST',credentials:'omit',redirect:'error',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',method,params,id:idx}),signal:AbortSignal.timeout(10000)})
  const r=await resp.json()
  a.ok(resp.ok&&r.jsonrpc==='2.0'&&r.id===idx)
  if(r.error)throw Error('Public RPC '+r.error.code+' '+r.error.message.slice(0,100))
  a.ok(r.result)
  entry.ok=true;return r.result
 }finally{entry.ms=Math.round(performance.now()-start);rec.rpc.push(entry)}
}
try{
 a.equal(await rpc('eth_chainId',[]),'0x61')
 const height=process.argv.find(x=>/^0x[0-9a-f]{4,12}$/.test(x))||'0x'+(BigInt(await rpc('eth_blockNumber',[]))-25n).toString(16)
 const block=await rpc('eth_getBlockByNumber',[height,false])
 a.equal(block.number,height)
 rec.block={height,hash:block.hash,timestamp:Number(BigInt(block.timestamp))}
 for(let n=0;n<2;n++){
  const raw=await rpc('eth_call',[{data,gas:'0x7a1200'},height])
  const row=AbiCoder.defaultAbiCoder().decode(['uint256','uint256','uint64','bool','bool','uint256'],raw).toArray()
  a.deepEqual(row,[97n,BigInt(height),1n,true,true,6n])
  rec.attempts.push({chainId:97,height,generation:1,ownerB:true,issued:true,invalidCallsRejected:6,returnData:raw})
 }
 a.equal(block.hash,(await rpc('eth_getBlockByNumber',[height,false])).hash)
 rec.unchangedBlockHash=true
}catch(e){rec.error=(e.cause?.code||e.message).slice(0,140);process.exitCode=1}
console.log(JSON.stringify(rec,null,2))
if(process.argv.includes('--record'))writeFileSync('evidence/seat-call.json',JSON.stringify(rec,null,2)+'\n')
