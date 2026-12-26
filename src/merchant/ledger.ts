import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import {verifyOutput,identity,type Note} from '../buyer/receipt.ts'
import {memo,assertReceiver,zec,type Pool} from '../adapter/noir.ts'
const random=()=>randomBytes(16).toString('hex')
export function order(generation:number,deadline:number,address:string,pool:Pool,seat:string,units:bigint){
 if(!Number.isSafeInteger(generation)||generation<1||!Number.isSafeInteger(deadline+90)||deadline<1||!Number.isInteger(deadline)||!/^[A-Z][A-Z0-9-]{0,31}$/.test(seat))throw Error('Invalid reservation')
 zec(units)
 const token=random()
 assertReceiver(address,pool)
 return {generation,deadline,grace:deadline+90,address,pool,ref:random(),seat,units:String(units),token}
}
export type Order=ReturnType<typeof order>
const hash=(s:string)=>createHash('sha256').update(s).digest('hex')
function terms(o:Order,merchant:string){
 return hash(JSON.stringify([o.seat,o.generation,o.deadline,o.grace,o.address,o.pool,o.ref,o.units,o.token,merchant]))
}
export class Ledger {
 db:DatabaseSync
 constructor(file:string){
 this.db=new DatabaseSync(file)
 this.db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS holds(seat TEXT NOT NULL,generation INTEGER NOT NULL,ref TEXT UNIQUE,
  binding TEXT NOT NULL,starts INTEGER NOT NULL,grace INTEGER NOT NULL,PRIMARY KEY(seat,generation));
 CREATE TABLE IF NOT EXISTS incoming(ref TEXT PRIMARY KEY, output TEXT UNIQUE, kind TEXT NOT NULL, received TEXT NOT NULL, proof TEXT NOT NULL, expires INTEGER, spent INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS obligation(ref TEXT PRIMARY KEY, target TEXT NOT NULL, units TEXT NOT NULL, returnRef TEXT UNIQUE, state TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS admitted(seat TEXT PRIMARY KEY, ref TEXT UNIQUE);
 `)
 }
 close(){this.db.close()}
 // The observer supplies scan clearance. The local model cannot attest that a wallet actually scanned.
 register(o:Order,merchant:string,now:number,previousScanCleared=false){
  assertReceiver(merchant,'sapling')
  if(!Number.isSafeInteger(now)||now<0||now>=o.deadline||o.grace!==o.deadline+90)return false
  this.db.exec('BEGIN IMMEDIATE')
  try{
   const prev=this.db.prepare('SELECT generation,grace FROM holds WHERE seat=? ORDER BY generation DESC LIMIT 1').get(o.seat)
   const issued=this.db.prepare('SELECT 1 FROM admitted WHERE seat=?').get(o.seat)
   if(issued||o.generation!==Number(prev?.generation??0)+1||prev&&(!previousScanCleared||now<=Number(prev.grace))){
    this.db.exec('ROLLBACK');return false
   }
   this.db.prepare('INSERT INTO holds VALUES (?,?,?,?,?,?)').run(o.seat,o.generation,o.ref,terms(o,merchant),now,o.grace)
   this.db.exec('COMMIT')
   return true
  }catch(e){this.db.exec('ROLLBACK');throw e}
 }
 observe(o:Order,n:Note,now:number,merchant:string,paidAt=now){
  if(!Number.isSafeInteger(now)||!Number.isSafeInteger(paidAt)||now<paidAt||paidAt<0)return 'hold'
  if(!n.memo||n.reorg||n.scanned<n.tip||n.tip-n.mined+1<10||!n.mined)return 'hold'
  assertReceiver(merchant,'sapling')
  const expected=memo(o.ref,o.address,o.pool)
  const check=verifyOutput({...n,address:merchant,units:o.units,memo:expected,pool:'sapling'},n)
  if(check.status!=='verified')return 'quarantine'
  const output=identity(n)
  this.db.exec('BEGIN IMMEDIATE')
  try {
   const held=this.db.prepare('SELECT binding,starts FROM holds WHERE ref=?').get(o.ref)
   if(!held||held.binding!==terms(o,merchant)||paidAt<Number(held.starts)){
    this.db.exec('ROLLBACK');return 'quarantine'
   }
   const prior=this.db.prepare('SELECT ref,output FROM incoming WHERE ref=? OR output=?').get(o.ref,output)
   if(prior){this.db.exec('ROLLBACK');return prior.ref===o.ref&&prior.output===output?'duplicate':'quarantine'}
   const latest=this.db.prepare('SELECT MAX(generation) AS active FROM holds WHERE seat=?').get(o.seat)
   const kind=latest?.active===o.generation&&paidAt<=o.deadline&&now<=o.grace?'admit':
    paidAt>o.deadline&&now>o.grace?'return':'hold'
   if(kind==='hold'){this.db.exec('ROLLBACK');return kind}
   this.db.prepare('INSERT INTO incoming(ref,output,kind,received,proof,expires) VALUES (?,?,?,?,?,?)').run(o.ref,output,kind,n.units,hash(o.token),now+172800)
   if(kind==='return')this.db.prepare('INSERT INTO obligation VALUES(?,?,?,?,?)').run(o.ref,o.address,o.units,random(),'pending')
   else this.db.prepare('INSERT INTO admitted VALUES(?,?)').run(o.seat,o.ref)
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
