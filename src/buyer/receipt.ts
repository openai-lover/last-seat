export interface Note {network:string;txid:string;pool:string;index:number;address:string;units:string;memo:string;mined:number;tip:number;scanned:number;reorg:boolean}
export type ReturnClaim=Pick<Note,'txid'|'pool'|'index'|'address'|'units'|'memo'>
export const identity=(n:Note)=>[n.network,n.txid,n.pool,n.index].join('/')
export function verifyOutput(want:ReturnClaim,note:Note|null){
 const outcome=(status:string,reason:string)=>({status,reason})
 if(!note||!note.memo||note.reorg||note.scanned<note.tip||!note.mined||note.tip-note.mined+1<10)return outcome('inconclusive','Receipt pending. Scan or confirmations incomplete')
 if(note.network!=='zcash-testnet'||!['sapling','orchard'].includes(note.pool)||!Number.isInteger(note.index)||note.index<0||!(/^[0-9a-f]{64}$/).test(note.txid)||!(/^[1-9][0-9]*$/).test(note.units)||![note.tip,note.mined,note.scanned].every(v=>Number.isSafeInteger(v)&&v>0))return outcome('rejected','Unsupported output')
 for(const k of ['txid','pool','index','address','units','memo'] as const)if(want[k]!==note[k])return outcome('rejected','Wrong '+k)
 return outcome('verified','Supplied output matches the approved net amount and return reference')
}
