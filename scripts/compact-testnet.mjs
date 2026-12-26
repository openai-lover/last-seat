// Unary, read-only subset of https://github.com/zcash/lightwallet-protocol/tree/main/walletrpc
import {connect} from 'node:http2'
import {strict as a} from 'node:assert'
import {writeFileSync} from 'node:fs'
import {once} from 'node:events'
const origin=['https://testnet.lwd.zfnd.org','https://testnet.zec.rocks']
const report={scope:'Public Zcash Testnet compact block consistency and depth only. No wallet state, viewing key, payment, transaction id, proof of ownership or BSC linkage.',at:new Date().toISOString(),sources:[],walletScans:0,confirmedReceipts:0}
function fields(data){
 const m=new Map()
 let i=0
 function uint(){
  let n=0n
  for(let j=0n;j<70n;j+=7n){
   if(i>=data.length)throw Error('Truncated uint')
   const c=data[i++]; n|=BigInt(c&127)<<j
   if(c<128)return Number(n)
  }
  throw Error('Invalid uint')
 }
 while(i<data.length){
  const tag=uint(),id=Math.floor(tag/8),wire=tag%8
  a.ok(id>0)
  let value
  if(wire===0)value=uint()
  else{
   const n=wire===1?8:wire===5?4:wire===2?uint():-1
   if(n<0||n>data.length-i)throw Error('Bad protobuf frame')
   value=data.subarray(i,i+n); i+=n
  }
  if(!m.has(id))m.set(id,[])
  m.get(id).push(value)
 }
 return {get:k=>m.get(k)?.[0],all:k=>m.get(k)||[]}
}
function heightMessage(n){
 a.ok(Number.isSafeInteger(n)&&n>0)
 const values=[8]
 while(n>=128){values.push(128+(n%128));n=Math.floor(n/128)}
 return Buffer.from([...values,n])
}
async function rpc(client,method,entry,msg=Buffer.alloc(0)){
 a.ok(['GetLightdInfo','GetLatestBlock','GetBlock'].includes(method))
 const start=performance.now(),row={method,ok:false}
 entry.calls.push(row)
 const req=client.request({':method':'POST',':path':'/cash.z.wallet.sdk.rpc.CompactTxStreamer/'+method,'content-type':'application/grpc','te':'trailers','grpc-timeout':'8S'})
 req.setTimeout(9000,()=>req.destroy(Error('RPC timeout')))
 const chunks=[]
 let status,grpc,n=0
 req.on('response',headers=>{status=headers[':status'];grpc=headers['grpc-status']})
 req.on('trailers',headers=>{grpc=headers['grpc-status']})
 const header=Buffer.alloc(5);header.writeUInt32BE(msg.length,1)
 req.end(Buffer.concat([header,msg]))
 try{
  for await(const chunk of req){n+=chunk.length;if(n>2097152)throw Error('Large message');chunks.push(chunk)}
  const b=Buffer.concat(chunks)
  if(status!==200||grpc!=='0'||b[0]!==0||b.length<5||b.readUInt32BE(1)!==b.length-5)throw Error('Read failure HTTP '+status+' gRPC '+grpc)
  const result=fields(b.subarray(5))
  row.ok=true
  return result
 }finally{row.ms=Math.round(performance.now()-start)}
}
const clients=[]
for(const url of origin){
 const entry={url,calls:[],blocks:[]};report.sources.push(entry)
 const client=connect(url);client.setTimeout(12000,()=>client.destroy(Error('Connection timeout')))
 client.on('error',()=>{})
 try{
  await once(client,'connect')
  const info=await rpc(client,'GetLightdInfo',entry)
  entry.chain=info.get(4).toString()
  a.equal(entry.chain,'test')
  entry.tip=(await rpc(client,'GetLatestBlock',entry)).get(1)
  a.ok(Number.isSafeInteger(entry.tip)&&entry.tip>1000)
  clients.push({client,entry})
 }catch(e){entry.error=e.code||e.message;client.destroy()}
}
const windowMode=process.argv.includes('--depth')
const fixed=process.argv.find(x=>/^\d{6,9}$/.test(x))
const sapling=windowMode&&process.argv.includes('--sapling')
let height=fixed?Number(fixed):Math.min(...clients.map(x=>x.entry.tip))-(windowMode?20:10)
if(!fixed&&process.argv.includes('--activity')&&clients.length){
 const {client,entry}=clients[0]
 report.selection='Deliberate sample of public '+(sapling?'Sapling':'Orchard')+' tree growth. No account or transaction filter. No payment attribution.'
 try{
  const count=async height=>{
   const block=await rpc(client,'GetBlock',entry,heightMessage(height))
   a.equal(block.get(2),height)
   const n=fields(block.get(8)).get(sapling?1:2)
   a.ok(Number.isSafeInteger(n)&&n>0)
   return n
  }
  let hi=height+1,lo=hi-1048576
  const n=await count(hi)
  a.ok(await count(lo)<n)
  while(hi-lo>1){
   const mid=Math.floor((hi+lo)/2)
   if(await count(mid)<n)lo=mid
   else hi=mid
  }
  height=sapling?hi:lo
 }catch(e){report.selectionError=e.code||e.message;process.exitCode=1}
}
for(const {client,entry} of clients){
 try{
  for(const h of Array.from({length:windowMode?10:2},(_,i)=>height+i)){
   const block=await rpc(client,'GetBlock',entry,heightMessage(h))
   a.equal(block.get(2),h)
   const meta=fields(block.get(8))
   const txs=block.all(7).map(fields)
   const name=k=>{const b=block.get(k);a.equal(b?.length,32);return b.toString('hex')}
   entry.blocks.push({height:h,depth:entry.tip-h+1,hashInternal:name(3),prevHashInternal:name(4),time:block.get(5),saplingCommitments:meta.get(1),orchardCommitments:meta.get(2),saplingOutputs:txs.reduce((a,t)=>a+t.all(5).length,0),orchardActions:txs.reduce((a,t)=>a+t.all(6).length,0)})
  }
  const [x,y]=entry.blocks
  a.equal(x.hashInternal,y.prevHashInternal)
  a.equal(y.saplingCommitments-x.saplingCommitments,y.saplingOutputs)
  a.equal(y.orchardCommitments-x.orchardCommitments,y.orchardActions)
  a.ok(y.depth>=10)
  if(sapling)a.ok(x.saplingOutputs>0)
  else if(report.selection)a.ok(y.orchardActions>0)
  entry.checked=true
 }catch(e){entry.error=e.code||e.message}
 finally{client.destroy()}
}
const [first,second]=report.sources
report.twoSourcesAgree=!!(first.checked&&second.checked&&first.blocks.every((b,i)=>b.hashInternal===second.blocks[i].hashInternal))
report.finishedAt=new Date().toISOString()
console.log(JSON.stringify(report,null,2))
if(windowMode)report.scope='Ten consecutive compact blocks per public Zcash testnet source. No claim about wallet receipts or ownership.'
if(process.argv.includes('--record')&&report.twoSourcesAgree&&!report.selectionError)writeFileSync(windowMode?'evidence/depth.json':'evidence/compact-testnet.json',JSON.stringify(report,null,2)+'\n')
if(!report.twoSourcesAgree)process.exitCode=1
