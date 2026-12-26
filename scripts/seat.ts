import {show} from '../fixtures/scenario.ts'
import {createVM} from '@ethereumjs/vm'
import {createBlock} from '@ethereumjs/block'
import {createAddressFromString} from '@ethereumjs/util'
import {Interface,getBytes,hexlify,id} from 'ethers'
import solc from 'solc'
import {readFileSync} from 'node:fs'
export async function seat(){
 const source=readFileSync('contracts/Seat.sol','utf8')
 const input={language:'Solidity',sources:{'Seat.sol':{content:source}},settings:{evmVersion:'paris',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}}
 const built=JSON.parse(solc.compile(JSON.stringify(input)))
 if(!built.contracts)throw Error(JSON.stringify(built.errors))
 const {abi,evm}=built.contracts['Seat.sol'].Seat
 const api=new Interface(abi), vm=await createVM()
 const sellers=['1','2','3'].map(s=>createAddressFromString('0x'+s.repeat(40)))
 const [one,two,observer]=sellers
 const code=getBytes('0x'+evm.bytecode.object+api.encodeDeploy(sellers.map(x=>x.toString())).slice(2))
 const deployed=await vm.evm.runCall({caller:observer,data:code,gasLimit:8000000n})
 const to=deployed.createdAddress
 if(!to||deployed.execResult.exceptionError)throw Error('Local deployment failed')
 const events:string[]=[],calls:{method:string;time:number;ok:boolean}[]=[]
 const key=id('show/1/seat/'+show.seat), a=id('synthetic A'), b=id('synthetic B')
 async function call(caller:typeof one,time:number,method:string,args:(number|string)[],expect:boolean){
  const block=createBlock({header:{timestamp:BigInt(time)}},{common:vm.common})
  const {execResult:r}=await vm.evm.runCall({caller,to,block,data:getBytes(api.encodeFunctionData(method,[key,...args])),gasLimit:2000000n})
  const ok=!r.exceptionError
  calls.push({method,time,ok})
  if(ok!==expect)throw Error(method+' unexpected '+r.exceptionError?.error)
  for(const [,topics,data] of r.logs??[]){
   const e=api.parseLog({topics:topics.map(t=>hexlify(t)),data:hexlify(data)})
   if(e)events.push(e.name+' '+e.args[1])
  }
  return r.returnValue
 }
 await call(one,100,'reserve',[0,a,160],true)
 await call(two,100,'reserve',[0,b,180],false)
 await call(observer,250,'clearAfterScan',[1],false)
 await call(two,251,'reserve',[1,b,390],false)
 await call(observer,252,'clearAfterScan',[1],true)
 await call(two,253,'reserve',[1,b,390],true)
 await call(observer,260,'issue',[1,a,258],false)
 await call(one,340,'issue',[2,b,325],false)
 await call(observer,341,'issue',[2,a,325],false)
 await call(observer,342,'issue',[2,b,325],true)
 await call(observer,342,'issue',[2,b,325],false)
 await call(one,500,'reserve',[2,a,600],false)
 const state=api.decodeFunctionResult('seats',await call(one,500,'seats',[],true))
 const owner=state[3]===b?'B':state[3]===a?'A':'unassigned', count=events.filter(e=>e.startsWith('Issued')).length
 if(!state[4]||owner!=='B'||count!==1)throw Error('Invalid final seat')
 return {environment:'Local EthereumJS VM, simulated timestamps, no BSC deployment',compiler:solc.version(),sourceId:id(source),generation:Number(state[0]),owner,count,events,calls}
}
