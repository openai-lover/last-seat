// BSC testnet 97. No signing, transport credentials, storage or broadcast.
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {AbiCoder,Interface,ZeroAddress,ZeroHash,getAddress,getCreateAddress,hexlify,id,keccak256,toQuantity,zeroPadValue} from 'ethers'
import solc from 'solc'

function ensure(ok,label){if(!ok)throw new Error(label)}
const uint=(v)=>typeof v==='string'&&/^[1-9][0-9]{0,15}$/.test(v)&&BigInt(v)<=2100000000000000n
const word=v=>typeof v==='string'&&/^0x[\da-f]{64}$/.test(v)&&v!==ZeroHash
const fresh=()=>hexlify(randomBytes(32))
const coder=AbiCoder.defaultAbiCoder()
const domain='last-seat/bsc97/zcash-testnet/rehearsal/v1'

export function commitment(opening){
 const {orderId,units,salt}=opening
 ensure(typeof orderId==='string'&&/^[a-zA-Z0-9_-]{6,64}$/.test(orderId)&&uint(units)&&word(salt),'Invalid local opening')
 return keccak256(coder.encode(['string','uint256','bytes32','string','uint64'],[domain,97,salt,orderId,units]))
}

// Keep this output on the operator's local machine and off the public repo.
// A new opening is required for each rehearsal. No wallet secrets are used.
export function makeOpening({orderId,units}){
 const o={orderId,units,salt:fresh()}
 commitment(o)
 return o
}
export function matchesOpening(digest,opening){
 try{return word(digest)&&commitment(opening)===digest}catch{return false}
}

let built
export function compile(){
 if(built)return built
 ensure(solc.version().startsWith('0.9.0+commit.e1c1dafd.'),'Unexpected Solidity compiler')
 const sources={}
 for(const name of ['Seat.sol','LastSeatDemo.sol'])
  sources[name]={content:readFileSync(new URL('../contracts/'+name,import.meta.url),'utf8')}
 const settings={evmVersion:'paris',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object','evm.deployedBytecode.immutableReferences']}}}
 const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings})))
 ensure(out.contracts&&!out.errors?.some(e=>e.severity==='error'),'Compilation failed')
 function artifact(name){
  const {abi,evm}=out.contracts[name==='Seat'?'Seat.sol':'LastSeatDemo.sol'][name]
  const runtime='0x'+evm.deployedBytecode.object
  const refs=Object.values(evm.deployedBytecode.immutableReferences).flat()
  return {api:new Interface(abi),bytecode:'0x'+evm.bytecode.object,
   runtime:(parent)=>{
    if(name==='LastSeatDemo')ensure(refs.length===0,'Unexpected immutable')
    else ensure(refs.length>0&&parent,'Missing immutable')
    let bytes=runtime
    for(const {start,length} of refs){
     ensure(length===32,'Wrong immutable size')
     const i=2+2*start
     bytes=bytes.slice(0,i)+zeroPadValue(parent,32).slice(2).toLowerCase()+bytes.slice(i+64)
    }
    return bytes
   }}
 }
 built={compiler:solc.version(),sourceHashes:Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,id(v.content)])),
  demo:artifact('LastSeatDemo'),book:artifact('Seat'),desk:artifact('ReplacementDesk')}
 return built
}
function assemble(slot,first,second){
 const words=[slot,first,second]
 ensure(words.every(word)&&new Set(words).size===3,'Invalid commitments')
 const {demo,compiler,sourceHashes}=compile()
 const data=demo.bytecode+demo.api.encodeDeploy(words).slice(2)
 return {chainId:97,compiler,sourceHashes,slot,first,second,
   deploy:{data,value:'0x0',gas:toQuantity(1500000)},
   action:demo.api.encodeFunctionData('reassignMock')}
}
export function makePlan(opening){return assemble(fresh(),commitment(opening),fresh())}
export function decodeDeployment(data){
 ensure(typeof data==='string'&&data.length>194,'Missing deployment')
 const tail=data.slice(-192)
 const plan=assemble(...[0,64,128].map(i=>'0x'+tail.slice(i,i+64)))
 ensure(data===plan.deploy.data,'Deployment does not match compiled bytecode')
 return plan
}

// rpc(method, params) must return raw JSON-RPC result values. No provider
// connection is created until the caller explicitly asks for a public read.
const allowed=new Set(['eth_chainId','eth_getTransactionByHash','eth_getTransactionReceipt','eth_getBlockByNumber','eth_getCode','eth_call'])
let sequence=0
export async function publicRead(method,params){
 ensure(allowed.has(method),'Not a supported read')
 const requestId=++sequence
 const response=await fetch('https://bsc-testnet-dataseed.bnbchain.org',{
   method:'POST',redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
   headers:{'content-type':'application/json'},signal:AbortSignal.timeout(12000),
   body:JSON.stringify({jsonrpc:'2.0',id:requestId,method,params})})
 ensure(response.ok,'Testnet read unavailable')
 const body=await response.json()
 ensure(body.jsonrpc==='2.0'&&body.id===requestId&&!body.error&&body.result!=null,'Missing RPC result')
 return body.result
}
const addr=x=>getAddress(x)
const same=(a,b)=>addr(a)===addr(b)
function n(x){
 ensure(typeof x==='string'&&/^0x[0-9a-f]+$/.test(x),'Expected RPC quantity')
 const v=Number(BigInt(x))
 ensure(Number.isSafeInteger(v)&&v>=0,'Invalid RPC quantity')
 return v
}
async function block(rpc,height){
 const result=await rpc('eth_getBlockByNumber',[height,false])
 ensure(result&&word(result.hash)&&(height==='latest'||height===result.number),'Block missing')
 return {height:n(result.number),hash:result.hash,time:n(result.timestamp),tag:result.number,transactions:result.transactions}
}
async function transaction(rpc,hash){
 ensure(word(hash),'Invalid transaction hash')
 const tx=await rpc('eth_getTransactionByHash',[hash])
 const rec=await rpc('eth_getTransactionReceipt',[hash])
 ensure(tx&&rec&&tx.hash===hash&&rec.transactionHash===hash&&n(rec.status)===1,'Missing successful receipt')
 ensure(same(tx.from,rec.from)&&!same(tx.from,ZeroAddress)&&n(tx.value)===0,'Unexpected transaction')
 ensure(tx.chainId!=null?n(tx.chainId)===97:[229,230].includes(n(tx.v)),'Expected chain 97')
 ensure(tx.blockNumber===rec.blockNumber&&tx.blockHash===rec.blockHash&&tx.transactionIndex===rec.transactionIndex,'Unmatched transaction and receipt')
 const b=await block(rpc,tx.blockNumber)
 ensure(b.hash===tx.blockHash&&b.transactions?.[n(tx.transactionIndex)]===hash,'Noncanonical transaction')
 ensure(rec.logs.every(l=>!l.removed&&l.transactionHash===hash&&l.blockHash===b.hash&&l.blockNumber===b.tag),'Wrong log provenance')
 const gasUsed=n(rec.gasUsed)
 ensure(gasUsed>0&&gasUsed<=n(tx.gas),'Invalid gas receipt')
 return {tx,rec,b,summary:{hash,height:b.height,blockHash:b.hash,time:b.time,gasUsed}}
}
function expectEvents(logs,ctx,rows){
 const {book,demo}=compile()
 ensure(logs.length===rows.length,'Wrong event count')
 let last=-1
 return rows.map(([name,generation],i)=>{
  const log=logs[i],fromBook=name!=='MockRefundOpened'
  ensure(n(log.logIndex)>last&&same(log.address,fromBook?ctx.book:ctx.address),'Wrong event emitter or order')
  last=n(log.logIndex)
  const decoded=(fromBook?book:demo).api.parseLog(log)
  ensure(decoded?.name===name&&decoded.args[0]===ctx.plan.slot&&decoded.args[1]===BigInt(generation),'Wrong event')
  return {event:name,generation,index:last}
 })
}
async function deployed(rpc,hash){
 ensure(n(await rpc('eth_chainId',[]))===97,'Expected BSC testnet')
 const {tx,rec,b,summary}=await transaction(rpc,hash)
 ensure(tx.to===null&&rec.to===null,'Expected contract creation')
 const address=addr(rec.contractAddress)
 const operator=addr(tx.from)
 ensure(address===getCreateAddress({from:operator,nonce:n(tx.nonce)}),'Deployment address mismatch')
 const plan=decodeDeployment(tx.input)
 const ctx={address,operator,plan,desk:getCreateAddress({from:address,nonce:1}),
   book:getCreateAddress({from:address,nonce:2}),readyAt:b.time+121,deploy:summary}
 summary.events=expectEvents(rec.logs,ctx,[['Reserved',1]])
 return ctx
}
async function stable(rpc,head){
 ensure((await block(rpc,head.tag)).hash===head.hash,'Head changed during read')
}
async function inspect(rpc,ctx){
 const head=await block(rpc,'latest')
 const {address,book,desk,operator,plan}=ctx,art=compile()
 ensure(head.height>=ctx.deploy.height,'Stale RPC head')
 const runtimeHashes={}
 for(const [key,to] of [['demo',address],['book',book],['desk',desk]]){
   const code=await rpc('eth_getCode',[to,head.tag])
   ensure(code===art[key].runtime(address),'Unexpected deployed bytecode')
   runtimeHashes[key]=keccak256(code)
 }
 async function view(key,to,method,args=[]){
  const {api}=art[key]
  const result=await rpc('eth_call',[{to,data:api.encodeFunctionData(method,args)},head.tag])
  return api.decodeFunctionResult(method,result)
 }
 // Both child addresses, authority and commitments also follow from the
 // checked creation bytecode, nonce and constructor arguments.
 ensure(same((await view('demo',address,'operator'))[0],operator),'Wrong operator')
 ensure(same((await view('demo',address,'book'))[0],book),'Wrong seat contract')
 const [due]=await view('demo',address,'mockRefundDue')
 const [gen,deadline,grace,reservation,issued,cleared]=await view('book',book,'seats',[plan.slot])
 ensure(!cleared&&issued===due&&gen===(issued?2n:1n)&&reservation===(issued?plan.second:plan.first)&&
   grace===deadline+90n&&(issued||deadline===BigInt(ctx.deploy.time+30)),'Inconsistent seat state')
 return {head,runtimeHashes,state:{generation:Number(gen),deadline:Number(deadline),graceEnd:Number(grace),issued,mockRefundDue:due}}
}

export async function prepareNext({rpc=publicRead,deployHash}){
 const ctx=await deployed(rpc,deployHash)
 const {state,head}=await inspect(rpc,ctx)
 const waitSeconds=Math.max(0,ctx.readyAt-head.time)
 const info={chainId:97,address:ctx.address,operator:ctx.operator,readyAt:ctx.readyAt,waitSeconds,at:head.time,state}
 let tx=null
 if(!state.issued&&!waitSeconds){
  tx={to:ctx.address,data:ctx.plan.action,value:'0x0',gas:toQuantity(200000)}
  const result=await rpc('eth_call',[{...tx,from:ctx.operator},head.tag])
  ensure(result===coder.encode(['bool'],[true]),'Reassignment simulation failed')
 }
 await stable(rpc,head)
 return {...info,tx,status:state.issued?'already-issued':tx?'ready':'wait'}
}

export async function verifyPublic({rpc=publicRead,deployHash,reassignHash}){
 const ctx=await deployed(rpc,deployHash)
 const {tx,rec,b,summary}=await transaction(rpc,reassignHash)
 ensure(b.height>ctx.deploy.height&&b.time>=ctx.readyAt&&same(tx.from,ctx.operator)&&same(tx.to,ctx.address)&&
  same(rec.to,ctx.address)&&!rec.contractAddress&&tx.input===ctx.plan.action,'Wrong reassignment transaction')
 summary.events=expectEvents(rec.logs,ctx,[['ScanCleared',1],['Reserved',2],['Issued',2],['MockRefundOpened',1]])
 const {head,state,runtimeHashes}=await inspect(rpc,ctx)
 ensure(head.height>=b.height&&state.issued&&state.mockRefundDue&&state.deadline===b.time+120,'Unexpected final state')
 await stable(rpc,head)
 return {scope:'Persistent BSC testnet rehearsal. The operator simulates scan clearance and both payment reports. No Zcash receipt, transfer or refund is established.',
   chainId:97,wrapper:ctx.address,seatContract:ctx.book,desk:ctx.desk,compiler:ctx.plan.compiler,
   sourceHashes:ctx.plan.sourceHashes,runtimeHashes,deploy:ctx.deploy,readyAt:ctx.readyAt,reassign:summary,
   observedBlock:head.height,observedHash:head.hash,confirmations:head.height-b.height+1,
   state,issuedEvents:summary.events.filter(e=>e.event==='Issued').length}
}

async function cli(){
 const [command,deployHash,reassignHash]=process.argv.slice(2)
 if(command==='plan'){
  const opening=JSON.parse(readFileSync(0,'utf8'))
  return makePlan(opening)
 }
 if(command==='next'&&deployHash&&!reassignHash)return prepareNext({deployHash})
 if(command==='verify'&&deployHash&&reassignHash)return verifyPublic({deployHash,reassignHash})
 throw Error('Use plan (opening on stdin), next DEPLOY_HASH or verify DEPLOY_HASH REASSIGN_HASH')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(await cli(),null,2))}
 catch{console.error('Inconclusive. Check the local input, chain 97, contracts, receipts and provider availability.');process.exitCode=1}
}
