type Log={event:string,generation:number,index:number}
type Tx={hash:string,height:number,blockHash:string,time:number,gasUsed:number,events:Log[]}
type Rehearsal={
 chainId:number,wrapper:string,seatContract:string,desk:string,
 deploy:Tx,reassign:Tx,readyAt:number,issuedEvents:number,
 observedBlock:number,observedHash:string,confirmations:number,
 state:{generation:number,deadline:number,graceEnd:number,issued:boolean,mockRefundDue:boolean}
}
const positive=(v:number)=>Number.isSafeInteger(v)&&v>0
const hash=(v:string)=>/^0x[0-9a-f]{64}$/.test(v)&&!/^0x0+$/.test(v)
const address=(v:string)=>/^0x[0-9a-fA-F]{40}$/.test(v)&&!/^0x0+$/.test(v)
const firstTx='0xf522db32121eb4abb63bf3380ecbdfcd86a73e30876888eaf14fecd43e2a6c6a'
const secondTx='0xc945f94f600e026d04a78461220dafa2666910702d38b028a8737b4db75a7ad7'
function events(tx:Tx,expected:string[]){
 return hash(tx.hash)&&hash(tx.blockHash)&&[tx.height,tx.time,tx.gasUsed].every(positive)&&
  tx.events.length===expected.length&&tx.events.every((e,i)=>Number.isSafeInteger(e.index)&&e.index>=0&&
   (i===0||tx.events[i-1].index<e.index)&&e.event+' '+e.generation===expected[i])
}
// Replay the public verifier's redacted result. The CLI verifies the RPC
// receipts and bytecode. This browser checks ordering, deadlines and counts.
export function checkTimeline(record:Rehearsal){
 const {deploy:a,reassign:b,state:s}=record
 const contracts=[record.wrapper,record.seatContract,record.desk]
 if(record.chainId!==97||!contracts.every(address)||new Set(contracts.map(x=>x.toLowerCase())).size!==3||
   !events(a,['Reserved 1'])||!events(b,['ScanCleared 1','Reserved 2','Issued 2','MockRefundOpened 1'])||
   a.hash!==firstTx||b.hash!==secondTx||a.height!==150720828||b.height!==150721114||
   a.blockHash!=='0xe7d438e430f12e01f9b120216f2baef77ec14de54ff61033b7d42e4db4c00c81'||
   b.blockHash!=='0x28cf6049314f719087d1f0fb29e8c6f2876067ef81a8fb68057bd9054286179e'||
   a.time!==1798285398||b.time!==1798285526||
   record.readyAt!==a.time+121||b.time<record.readyAt||!positive(record.observedBlock)||!hash(record.observedHash)||
   !positive(record.confirmations)||record.confirmations!==record.observedBlock-b.height+1||
   s.generation!==2||s.deadline!==b.time+120||s.graceEnd!==s.deadline+90||s.issued!==true||
   s.mockRefundDue!==true||record.issuedEvents!==1)throw Error('Missing ticket evidence')
 return {elapsed:b.time-a.time,first:a.height,second:b.height,reserved:a.hash,issued:b.hash}
}

export function walletReport(report:Record<string,unknown>){
 const valid=report.network==='zcash-testnet'&&report.minimumDepth===10
 if(!valid||report.status==='rejected')return 'unverified'
 const consistent=['sapling','orchard','ironwood'].includes(String(report.pool))&&
   ['deploymentMatched','orderMatched','amountMatched','memoMatched','scanComplete'].every(k=>report[k]===true)
 if(report.status==='matched')return consistent&&report.depthMet===true?'matched':'unverified'
 if(report.status==='pending'&&consistent&&report.depthMet===false)return 'observed'
 return 'pending'
}
