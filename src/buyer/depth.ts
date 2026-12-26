import captured from '../../evidence/depth.json' with {type:'json'}

const sources=['https://testnet.lwd.zfnd.org','https://testnet.zec.rocks']
const hash=(s:string)=>/^[0-9a-f]{64}$/.test(s)&&!/^0+$/.test(s)
const num=(n:number)=>Number.isSafeInteger(n)&&n>=0
type Sample=typeof captured
type Block=Sample['sources'][number]['blocks'][number]

function valid(block:Block,previous:Block|undefined,tip:number){
 if(!hash(block.hashInternal)||!hash(block.prevHashInternal)||block.hashInternal===block.prevHashInternal)return false
 const counts=[block.height,block.time,block.saplingOutputs,block.orchardActions,block.orchardCommitments,block.saplingCommitments]
 if(!counts.every(num)||block.height===0||block.height>tip||block.depth!==tip-block.height+1)return false
 if(!previous)return block.saplingOutputs>0&&block.saplingOutputs<=block.saplingCommitments
 return block.prevHashInternal===previous.hashInternal&&block.height===previous.height+1&&
  block.saplingCommitments-previous.saplingCommitments===block.saplingOutputs&&
  block.orchardCommitments-previous.orchardCommitments===block.orchardActions
}

// Inputs are compact-block summaries. They give two-source depth agreement,
// not transaction inclusion, a consensus proof, or any buyer scan.
export function windowOf(sample:Sample=captured){
 if(sample.sources.length!==2)throw Error('Two data sources required')
 for(const [i,s] of sample.sources.entries()){
  if(s.url!==sources[i]||s.chain!=='test'||!num(s.tip)||s.blocks.length!==10||
   new Set(s.blocks.map(b=>b.hashInternal)).size!==10)throw Error('Incomplete source')
  for(const [j,b] of s.blocks.entries())if(!valid(b,s.blocks[j-1],s.tip))throw Error('Broken block sequence')
 }
 const [a,b]=sample.sources
 for(const [i,block] of a.blocks.entries()){
  for(const k of Object.keys(block) as (keyof Block)[]){
   // Tips may differ by one or more blocks when the providers were queried.
   if(k!=='depth'&&block[k]!==b.blocks[i][k])throw Error('Providers disagree')
  }
 }
 const [first]=a.blocks
 return {mined:first.height,tip:a.blocks[9].height,previous:a.blocks[8].height,
  blocks:a.blocks.length,sources:sample.sources.length,outputs:first.saplingOutputs}
}
export function depthControl(sample:Sample=captured){
 const agreement=windowOf(sample)
 const broken=structuredClone(sample)
 // Both providers report the same bad link. Comparing providers alone would miss it.
 for(const s of broken.sources)s.blocks[5].prevHashInternal=s.blocks[3].hashInternal
 try{windowOf(broken)}catch(e){
  if(e instanceof Error&&e.message==='Broken block sequence')return {...agreement,brokenLinkRejected:true}
  throw e
 }
 throw Error('Link control failed')
}
