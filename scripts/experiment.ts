import {show} from '../fixtures/scenario.ts'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {Ledger,order,type Order} from '../src/merchant/ledger.ts'
import {memo,adapterCheck} from '../src/adapter/noir.ts'
import {verifyOutput,type Note} from '../src/buyer/receipt.ts'
import {sapling,unified} from '../fixtures/receivers.ts'
const tx=()=>randomBytes(32).toString('hex')
export const permutations=['AABB','ABAB','ABBA','BAAB','BABA','BBAA']
export function incoming(o:Order):Note{
 return {network:'zcash-testnet',txid:tx(),pool:'sapling',index:2,address:unified,units:o.units,memo:memo(o.ref,o.address,o.pool),mined:101,tip:110,scanned:110,reorg:false}
}
export async function run(sequence:string){
 const dir=mkdtempSync(tmpdir()+'/last-seat-')
 let db=new Ledger(dir+'/test.sqlite')
 try{
 const a=order(1,160,sapling,'sapling',show.seat,show.units),b=order(2,390,sapling,'sapling',show.seat,show.units)
 if(!db.register(a,unified,100)||!db.register(b,unified,253,true))throw Error('Unexpected reservation state')
 const notes={A:incoming(a),B:incoming(b)}
 let dispatches=0,duplicates=0
 const responses=[]
 for(const person of sequence){
  const result=person==='A'?db.observe(a,notes.A,258,unified):db.observe(b,notes.B,325,unified)
  responses.push(result)
  if(result==='duplicate')duplicates++
  if(person==='A'&&db.reserveOnce(a.ref,true)){dispatches++;db.close();db=new Ledger(dir+'/test.sqlite')}
 }
 const claim=db.db.prepare('SELECT * FROM obligation').all()
 const admitted=db.db.prepare('SELECT * FROM admitted').all()
 const expectation={txid:tx(),pool:'sapling',index:0,address:a.address,units:a.units,memo:String(claim[0].returnRef)}
 const note={...incoming(a),...expectation}
 const check=verifyOutput(expectation,note),short=verifyOutput(expectation,{...note,units:String(BigInt(a.units)-1n)})
 const adapter=await adapterCheck(unified,'sapling',a.ref,a.address,BigInt(a.units))
 return {sequence,responses,duplicates,obligations:claim.length,admissions:admitted.length,bOnly:admitted[0].ref===b.ref,dispatches,extra:dispatches-1,state:claim[0].state,check,short,adapter}
 }finally{db.close();rmSync(dir,{recursive:true,force:true})}
}
