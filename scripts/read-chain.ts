import {writeFileSync} from 'node:fs'
import {Interface,id,isAddress} from 'ethers'
const url='https://bsc-testnet-dataseed.bnbchain.org'
const rows:{method:string;observed:string;ms:number;ok:boolean;value:string|null}[]=[]
async function rpc(method:string,params:unknown[]){
 const observed=new Date().toISOString(),start=performance.now(),index=rows.length+1
 let value=null
 try{
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',method,params,id:index}),signal:AbortSignal.timeout(8000),redirect:'error'})
  const result=await r.json()
  if(r.ok&&result.id===index&&result.jsonrpc==='2.0'&&!result.error&&typeof result.result==='string')value=result.result
 }catch{/* retain a failed row */}
 rows.push({method,observed,ms:Math.round(performance.now()-start),ok:value!==null,value})
 return value
}
if(await rpc('eth_chainId',[])==='0x61'){
 const height=await rpc('eth_blockNumber',[])
 const to=process.argv[2]
 if(height&&to&&isAddress(to)){
  const api=new Interface(['function seats(bytes32) view returns (uint64,uint64,uint64,bytes32,bool,bool)'])
  const result=await rpc('eth_call',[{to,data:api.encodeFunctionData('seats',[id('show/1/seat/F12')])},height])
  if(result){const state=api.decodeFunctionResult('seats',result);console.log({generation:state[0],issued:state[4],source:'caller-specified contract, provenance unchecked'})}
 }
}
console.log({url,rows})
if(process.argv[2]==='--record')writeFileSync('evidence/bsc-health.json',JSON.stringify({url,rows},null,2)+'\n')
