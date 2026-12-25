import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import {verifyOutput,identity,type Note} from '../buyer/receipt.ts'
import {memo,assertReceiver,type Pool} from '../adapter/noir.ts'
const random=()=>randomBytes(16).toString('hex')
export function order(generation:number,deadline:number,address:string,pool:Pool){
 const token=random()
 assertReceiver(address,pool)
 return {generation,deadline,grace:deadline+90,address,pool,ref:random(),units:'1250000',token}
}
export type Order=ReturnType<typeof order>
const hash=(s:string)=>createHash('sha256').update(s).digest('hex')
export class Ledger {
 db:DatabaseSync
 constructor(file:string){
 this.db=new DatabaseSync(file)
 this.db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS incoming(ref TEXT PRIMARY KEY, output TEXT UNIQUE, kind TEXT NOT NULL, received TEXT NOT NULL, proof TEXT NOT NULL, expires INTEGER, spent INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS obligation(ref TEXT PRIMARY KEY, target TEXT NOT NULL, units TEXT NOT NULL, returnRef TEXT UNIQUE, state TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS admitted(seat TEXT PRIMARY KEY, ref TEXT UNIQUE);
 `)
 }
 close(){this.db.close()}
 observe(o:Order,n:Note,now:number,merchant:string){
  if(!n.memo||n.reorg||n.scanned<n.tip||n.tip-n.mined+1<10||!n.mined)return 'hold'
  assertReceiver(merchant,'sapling')
  const expected=memo(o.ref,o.address,o.pool)
  const check=verifyOutput({...n,address:merchant,units:o.units,memo:expected,pool:'sapling'},n)
  if(check.status!=='verified')return 'quarantine'
  const kind=o.generation===2&&now<=o.deadline?'admit':o.generation===1&&now>o.grace?'return':'hold'
  if(kind==='hold')return 'hold'
  const output=identity(n)
  this.db.exec('BEGIN IMMEDIATE')
  try {
   const prior=this.db.prepare('SELECT ref,output FROM incoming WHERE ref=? OR output=?').get(o.ref,output)
   if(prior){this.db.exec('ROLLBACK');return prior.ref===o.ref&&prior.output===output?'duplicate':'quarantine'}
   this.db.prepare('INSERT INTO incoming(ref,output,kind,received,proof,expires) VALUES (?,?,?,?,?,?)').run(o.ref,output,kind,n.units,hash(o.token),now+172800)
   if(kind==='return')this.db.prepare('INSERT INTO obligation VALUES(?,?,?,?,?)').run(o.ref,o.address,o.units,random(),'pending')
   else this.db.prepare("INSERT INTO admitted VALUES('F12',?)").run(o.ref)
   this.db.exec('COMMIT')
   return kind
  }catch(e){this.db.exec('ROLLBACK');throw e}
 }
 reserveOnce(ref:string,approved:boolean){
  if(!approved)return false
  return this.db.prepare("UPDATE obligation SET state='broadcast uncertain' WHERE ref=? AND state='pending'").run(ref).changes===1
 }
 appeal(ref:string,token:string,now:number){
  return this.db.prepare('UPDATE incoming SET spent=1 WHERE ref=? AND proof=? AND spent=0 AND expires>=?').run(ref,hash(token),now).changes===1
 }
}
