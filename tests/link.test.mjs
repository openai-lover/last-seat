import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createBlock} from '@ethereumjs/block'
import {createVM} from '@ethereumjs/vm'
import {createCustomCommon,Mainnet,Hardfork} from '@ethereumjs/common'
import {createAddressFromString} from '@ethereumjs/util'
import {getBytes,hexlify,id,toQuantity,ZeroHash,getCreateAddress} from 'ethers'
import {compile,makeOpening,makePlan,matchesOpening,decodeDeployment,prepareNext,verifyPublic,publicRead} from '../scripts/link.mjs'

const sender='0x'+'1'.repeat(40),other='0x'+'2'.repeat(40)
const fake=()=>makeOpening({orderId:randomUUID(),units:'999'})
const address=v=>v?createAddressFromString(v):undefined
async function lab(chainId=97){
 const vm=await createVM({common:createCustomCommon({chainId},Mainnet,{hardfork:Hardfork.Paris})})
 const plan=makePlan(fake())
 const receipts=new Map(),txs=new Map(),blocks=new Map()
 let head
 const tag=toQuantity
 function tick(height,time){
   head={number:tag(height),hash:id('block-'+height),timestamp:tag(time),transactions:[]}
   blocks.set(head.number,head)
 }
 async function run(req,caller=sender,dry=true){
   const block=createBlock({header:{timestamp:BigInt(head.timestamp),number:BigInt(head.number)}},{common:vm.common})
   const limit=BigInt(req.gas||'0x100000')-53000n
   if(dry)await vm.stateManager.checkpoint()
   try{
    return await vm.evm.runCall({caller:address(caller),to:address(req.to),data:getBytes(req.data),gasLimit:limit,block,value:BigInt(req.value||0)})
   }finally{if(dry)await vm.stateManager.revert()}
 }
 async function record(req){
   const result=await run(req,sender,false),r=result.execResult
   assert.equal(r.exceptionError,undefined)
   const hash=id('tx-'+head.number)
   const common={from:sender,to:req.to||null,blockHash:head.hash,blockNumber:head.number,transactionIndex:'0x0'}
   const tx={...common,hash,chainId:tag(chainId),value:req.value,input:req.data,gas:req.gas,nonce:tag(txs.size)}
   const logs=r.logs.map(([emitter,topics,data],index)=>({address:hexlify(emitter),topics:topics.map(x=>hexlify(x)),data:hexlify(data),
    logIndex:tag(index),transactionHash:hash,blockNumber:head.number,blockHash:head.hash,removed:false}))
   const receipt={...common,status:'0x1',transactionHash:hash,logs,
     contractAddress:result.createdAddress?.toString()||null,gasUsed:tag(r.executionGasUsed+53000n)}
   head.transactions.push(hash)
   receipts.set(hash,receipt);txs.set(hash,tx)
   return hash
 }
 async function rpc(method,[x,block]){
   switch(method){
    case 'eth_chainId':return tag(chainId)
    case 'eth_getTransactionByHash':return txs.get(x)
    case 'eth_getTransactionReceipt':return receipts.get(x)
    case 'eth_getBlockByNumber':return x==='latest'?head:blocks.get(x)
    case 'eth_getCode':assert.equal(block,head.number);return hexlify(await vm.stateManager.getCode(address(x)))
    case 'eth_call':{
     assert.equal(block,head.number)
     const {execResult:r}=await run(x,x.from||other)
     assert.equal(r.exceptionError,undefined)
     return hexlify(r.returnValue)
    }
    default:assert.fail('Unexpected RPC')
   }
 }
 tick(1,100)
 return {plan,tick,record,rpc,run,receipts,txs,blocks}
}

test('Salted terms stay local and fresh across independent orders',async()=>{
 const a=fake(),plan=makePlan(a),otherOpening=makeOpening(a)
 assert(matchesOpening(plan.first,a))
 assert(!matchesOpening(plan.first,otherOpening))
 assert(!matchesOpening(plan.first,{...a,units:'998'}))
 assert(!matchesOpening(plan.first,{...a,orderId:randomUUID()}))
 assert.throws(()=>makePlan({...a,salt:ZeroHash}))
 assert.throws(()=>makePlan({...a,units:'0'}))
 assert(!JSON.stringify(plan).includes(a.orderId))
 assert(!JSON.stringify(plan).includes(a.salt.slice(2)))
 assert.deepEqual(decodeDeployment(plan.deploy.data),plan)
 assert.throws(()=>decodeDeployment(plan.deploy.data+'00'))
 await assert.rejects(publicRead('eth_sendRawTransaction',[]),/supported read/)
})

test('Wrong chain and duplicate reservation commitments revert at deployment',async()=>{
 const otherNetwork=await lab(98)
 assert((await otherNetwork.run(otherNetwork.plan.deploy)).execResult.exceptionError)
 const {plan,run}=await lab()
 assert((await run({...plan.deploy,data:plan.deploy.data.slice(0,-64)+plan.first.slice(2)})).execResult.exceptionError)
})

test('The original Seat rejects untrusted calls, early clearance, second issuance and rebooking',async()=>{
 const {plan,tick,record,rpc,run,receipts}=await lab()
 const deployHash=await record(plan.deploy)
 const to=receipts.get(deployHash).contractAddress
 const input={rpc,deployHash}
 tick(2,220)
 const early=await prepareNext(input)
 assert.equal(early.status,'wait')
 assert.equal(early.waitSeconds,1)
 assert.equal(early.tx,null)
 assert((await run({to,data:plan.action})).execResult.exceptionError)
 tick(3,221)
 const ready=await prepareNext(input)
 assert.equal(ready.status,'ready')
 assert((await run(ready.tx,other)).execResult.exceptionError)
 const book=getCreateAddress({from:to,nonce:2}),desk=getCreateAddress({from:to,nonce:1})
 const abi=compile().book.api
 assert((await run({to:desk,data:compile().desk.api.encodeFunctionData('hold',[book,plan.slot,plan.second])},other)).execResult.exceptionError)
 const reassignHash=await record(ready.tx)
 tick(4,222)
 const verified=await verifyPublic({...input,reassignHash})
 assert.equal(verified.issuedEvents,1)
 assert.deepEqual(verified.state,{generation:2,deadline:341,graceEnd:431,issued:true,mockRefundDue:true})
 assert.deepEqual(verified.reassign.events.map(e=>e.event),['ScanCleared','Reserved','Issued','MockRefundOpened'])
 assert.equal((await prepareNext(input)).status,'already-issued')
 assert((await run(ready.tx)).execResult.exceptionError)
 const badCalls=[['issue',[plan.slot,1,plan.first,100]],['issue',[plan.slot,2,plan.second,221]],['reserve',[plan.slot,2,plan.first,300]]]
 for(const [method,args] of badCalls)assert((await run({to:book,data:abi.encodeFunctionData(method,args)},to)).execResult.exceptionError)
})

test('Receipt verification fails on missing evidence, wrong chain, logs, code or timing',async()=>{
 const {plan,tick,record,rpc}=await lab()
 const deployHash=await record(plan.deploy)
 tick(2,221)
 const reassignHash=await record((await prepareNext({rpc,deployHash})).tx)
 tick(3,222)
 const corrupt=[
   (m,x,r)=>m==='eth_chainId'?'0x62':r,
   (m,x,r)=>m==='eth_getCode'?'0x':r,
   (m,x,r)=>m==='eth_getTransactionByHash'&&x===deployHash?{...r,input:r.input+'00'}:r,
   (m,x,r)=>m==='eth_getTransactionByHash'&&x===reassignHash?{...r,value:'0x1'}:r,
   (m,x,r)=>m==='eth_getTransactionReceipt'&&x===reassignHash?{...r,logs:r.logs.slice(1)}:r,
   (m,x,r)=>m==='eth_getTransactionReceipt'&&x===deployHash?{...r,status:'0x0'}:r,
   (m,x,r)=>m==='eth_getBlockByNumber'&&x==='0x2'?{...r,timestamp:toQuantity(220)}:r,
   (m,x,r)=>m==='eth_getBlockByNumber'&&x==='0x3'?{...r,hash:id('other')}:r
 ]
 for(const alter of corrupt){
   const changed=async(m,p)=>alter(m,p[0],await rpc(m,p))
   await assert.rejects(verifyPublic({deployHash,reassignHash,rpc:changed}))
 }
})

test('Private supplied note comparison redacts terms and rejects a wrong order, short amount or missing depth',async()=>{
 const {compareLocalFields:verifyLocalRefund}=await import('../scripts/link-refund.mjs')
 const opening=fake(),plan=makePlan(opening)
 const expected={pool:'orchard',txid:'a'.repeat(64),address:'synthetic-recipient',index:2,units:opening.units,
   memo:JSON.stringify({commitment:plan.first,units:opening.units})}
 const observed={...expected,network:'zcash-testnet',mined:51,tip:60,scanned:60,reorg:false}
 const input={opening,deploymentInput:plan.deploy.data,expected,observed}
 const out=verifyLocalRefund(input)
 assert.equal(out.status,'matched')
 for(const s of [opening.salt,opening.orderId,opening.units,plan.first,expected.txid,expected.address,expected.memo])assert(!JSON.stringify(out).includes(s))
 for(const change of [{units:'998'},{memo:'wrong'},{pool:'other'},{address:'wrong'},{index:0}]){
  assert.equal(verifyLocalRefund({...input,observed:{...observed,...change}}).status,'rejected')
 }
 assert.equal(verifyLocalRefund({...input,observed:{...observed,tip:59}}).status,'pending')
 assert.equal(verifyLocalRefund({...input,observed:{...observed,scanned:59}}).status,'pending')
 assert.equal(verifyLocalRefund({...input,opening:fake()}).status,'rejected')
})

test('A separate Ironwood comparison requires a complete scan and exact supplied fields',async()=>{
 const {compareLocalFields:verifyLocalRefund}=await import('../scripts/link-refund.mjs')
 const {verifyOutput}=await import('../src/buyer/receipt.ts')
 const opening=fake(),plan=makePlan(opening)
 const expected={pool:'ironwood',txid:'b'.repeat(64),address:'synthetic-receiver',index:1,units:opening.units,
  memo:JSON.stringify({commitment:plan.first,units:opening.units})}
 const observed={...expected,network:'zcash-testnet',mined:51,tip:60,scanned:60,reorg:false}
 const check=patch=>verifyLocalRefund({opening,deploymentInput:plan.deploy.data,expected,observed:{...observed,...patch}})
 assert.equal(check({}).status,'matched')
 assert.equal(check({scanned:59}).status,'pending')
 assert.equal(check({tip:59}).status,'pending')
 assert.equal(check({tip:59}).depthMet,false)
 assert.equal(check({tip:59,units:'995'}).status,'rejected')
 const {verifyLocalRefund:verifyDeployed}=await import('../scripts/link-refund.mjs')
 assert.equal(verifyDeployed({opening,deploymentInput:plan.deploy.data,expected,observed}).deploymentMatched,false)
 for(const patch of [{index:0},{network:'unknown'},{address:'other'},{units:'998'},{memo:'no'}])
   assert.equal(check(patch).status,'rejected')
 assert.equal(verifyOutput(expected,observed).status,'rejected')
})
