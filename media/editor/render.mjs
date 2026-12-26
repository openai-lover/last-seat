// Real rendered application states on an edited timeline. No accounts,
// wallet interactions, private receipt payloads or injected application state.
import {chromium} from 'playwright-core'
import {qc} from './qc.mjs'
import {readConfig,split,stamp,ffmpeg,inspect} from './shared.mjs'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,existsSync} from 'node:fs'
import {dirname,resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const [file,url,voice]=process.argv.slice(2)
const out=dirname(resolve(file)),plan=readConfig(file),{title,captions,duration,actions}=plan
const dir=process.env.TAKE_DIR?resolve(process.env.TAKE_DIR):mkdtempSync(join(tmpdir(),'last-seat-'))
mkdirSync(dir,{recursive:true})
const save=(p,d)=>writeFileSync(join(out,p),d)
const read=(p)=>JSON.parse(readFileSync(join(resolve(process.env.EVIDENCE_DIR||join(out,'..','evidence')),p),'utf8'))
const seat=read('seat-public.json'),wallet=read('refund-binding.json'),scan=read('zcash-trial/evidence.json')
const elapsed=seat.reassign.time-seat.deploy.time
assert.equal(seat.chainId,97);assert.equal(elapsed,128)
assert.equal(seat.issuedEvents,1);assert.equal(seat.state.mockRefundDue,true)
assert.equal(scan.providers.length,2);assert.equal(scan.refund.nineBlockReplay.status,'pending')
assert.equal(scan.refund.nineBlockReplay.blocksScanned,9);assert.equal(scan.refund.status,'verified')
assert.equal(scan.refund.oneIndependentRecipientOutput,true)
assert(scan.refund.compactScanMatchesFullDecryption&&scan.refund.orderCommitmentInsideShieldedMemo)
assert.equal(wallet.status,'matched');assert.equal(wallet.depth,10);assert.equal(wallet.pool,'ironwood')
assert(wallet.amountMatched&&wallet.orderMatched&&wallet.memoMatched&&wallet.deploymentMatched&&wallet.scanComplete)
assert.equal(scan.controls.results.oneZatoshiShort,'rejected')
const entries={
 both:['Testnet records','One seat','Two checks','BNB Smart Chain','Ticket issued','Zcash','Refund received'],
 scenario:['Seat rehearsal','Late payment','Simulated','Initial hold','30 seconds','Grace period','90 seconds'],
 transfer:['Zcash testnet','Shielded refund','Recorded','Sending account','Merchant','Receiving account','Buyer A'],
 buyer:['Buyer A · Wallet scan','One output','Ironwood','Receiving wallet','Match','Unrelated wallet','No match'],
 output:['Buyer A · Wallet scan','Exact refund','Matched','Order reference','Matched','Net amount','Matched'],
 commitment:['BNB Smart Chain','Order record','Public','Reservation block',String(seat.deploy.height),'Public field','Commitment'],
 memo:['Zcash testnet','Encrypted memo','Shielded','Order commitment','Matched','Net amount','Matched'],
 private:['Buyer A · Wallet scan','Private check','Local','Wallet scan','Complete','Receipt in browser','None'],
 issue:['BNB Smart Chain','One ticket',elapsed+' seconds','Reserved',String(seat.deploy.height),'Issued',String(seat.reassign.height)],
 reject:['Altered copy','Issue removed','Rejected','On-chain record','Unchanged','Copy','No issue event'],
 restore:['Saved records','Issue restored','Accepted','Reservations','2','Tickets issued','1'],
 obligation:['Separate checks','Public ticket','Private return','BSC obligation','Open in test','Refund check','Buyer wallet'],
 nine:['Zcash · Prefix replay','9 confirmations','Pending','Required depth','10','Wallet decision','Wait'],
 ten:['Zcash · Wallet scan','10 confirmations','Matched','Independent servers','2','Matching outputs','1'],
 operator:['Test conditions','One operator','Two wallets','Merchant','Test account','Buyer','Test account'],
 limit:['Privacy boundary','Public view','Redacted','Wallet memo','Private','Public receipt proof','None']
}
const run=args=>execFileSync(ffmpeg,['-nostdin','-hide_banner','-loglevel','error','-y',...args],{cwd:dir,stdio:'inherit'})
const digest=b=>createHash('sha256').update(b).digest('hex')
const captureFile=join(dir,'take.json')
let meta
if(!process.env.USE_TAKE){
 const browser=await chromium.launch({channel:'chrome'})
 const [width,height]=plan.viewport
 try{
  const ctx=await browser.newContext({viewport:{width,height},locale:'en-US',deviceScaleFactor:2,serviceWorkers:'block'})
  const host=new URL(url).origin
  const page=await ctx.newPage()
  const errors=[],requests=[],observations=[],performed=[],frames=[]
  await ctx.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin===host&&r.request().method()==='GET'){requests.push(u.pathname);return r.continue()}
   return r.abort()
  })
  page.on('pageerror',e=>errors.push(e.name))
  page.setDefaultTimeout(12000)
  const response=await page.goto(url,{waitUntil:'load',timeout:30000})
  assert(response?.ok()&&new URL(page.url()).origin===host)
  const indexHash=digest(await response.body())
  await page.evaluate(()=>document.fonts.ready)
  const board=await browser.newPage({viewport:{width:1920,height:960},deviceScaleFactor:1})
  const panel=page.locator('dialog[open]')
  const evidence=page.locator('[data-testnets-result]')
  const trial=page.locator('[data-verify-result]')
  async function picture(at,key){
    let buffer
    if(key){
     const raw=await panel.screenshot({type:'png'})
     const [label,headline,conclusion,row1,val1,row2,val2]=entries[key]
     const accent=key==='reject'?'#ffb295':key==='nine'?'#ffce77':'#9ee6c2'
     await board.setContent(`<!doctype html><html lang="en"><head><style>
     *{box-sizing:border-box}body{margin:0;background:#31111c;color:#fff3df;font-family:-apple-system,BlinkMacSystemFont,Arial,sans-serif;width:1920px;height:960px;display:grid;grid-template-columns:1160px auto;align-items:center;gap:68px;padding:0 73px}
     img{width:100%;border-radius:19px;box-shadow:0 12px 30px #15040d50}
     .label{font-size:31px;color:#ffdc9a;font-weight:500}h1,h2{font:normal 68px/1.08 Georgia;letter-spacing:-2px;margin:33px 0 8px}h2{margin:0 0 52px;color:${accent};font-size:63px}
     .metric{border-top:1px solid #915561;padding:20px 0 23px}span{display:block;color:#ecc6bb;font-size:27px}
     strong{font-size:40px;font-weight:550;display:block;margin-top:9px}
     .stamp{border-top:2px dashed #915561;padding-top:25px;color:#edc4af;font-size:24px}
     </style></head><body><img src="data:image/png;base64,${raw.toString('base64')}">
     <div><div class="label">${label}</div><h1>${headline}</h1><h2>${conclusion}</h2>
     <div class="metric"><span>${row1}</span><strong>${val1}</strong></div>
     <div class="metric"><span>${row2}</span><strong>${val2}</strong></div>
     <div class="stamp">Last Seat &nbsp; / &nbsp; 26 Dec 2026 UTC</div></div></body></html>`)
     await board.evaluate(()=>document.images[0].decode())
     assert(await board.evaluate(()=>document.body.scrollHeight===960&&document.images[0].height<=937))
     buffer=await board.screenshot({type:'jpeg',quality:98})
    }else buffer=await page.screenshot({type:'jpeg',quality:98})
    const file=String(Math.round(at*30))+'.jpg'
    writeFileSync(join(dir,file),buffer)
    frames.push({at,file,key:key||'application',sha256:digest(buffer)})
  }
  for(const [at,op,target,expected,focus] of actions){
   let key=focus
   if(op==='focus')key=target
   else{
    const trigger=page.locator(target).first()
    if(op==='hover')await trigger.hover()
    else{
     assert.equal(op,'click')
     const started=performance.now()
     await trigger.click()
     if(expected){
      const noir=target==='[data-verify-now]'
      const box=noir?trial:evidence
      if(noir)await box.filter({hasText:expected}).waitFor()
      else await page.locator('[data-testnets-result][data-state='+expected+']').waitFor()
      const measuredClickMs=Math.round(performance.now()-started)
      const text=await box.innerText()
      if(noir)assert(text.includes('9/10 pending')&&text.includes('Broken link rejected')&&text.includes(expected))
      else{
       const state=await panel.innerText()
       for(const s of ['Ironwood output matched','128 seconds','9 confirmations pending','10 matched','Both test wallets belong to the operator'])assert(state.includes(s),s)
       assert(text.includes(expected==='rejected'?'No issue event':'One issue event'))
       assert(await panel.evaluate(d=>d.scrollWidth===d.clientWidth&&d.scrollHeight===d.clientHeight))
      }
      observations.push({at,target,measuredClickMs,text,expected})
     }
    }
   }
   await picture(at,key)
   performed.push({at,op,target})
  }
  assert.equal(observations.length,8)
  assert.deepEqual(errors,[])
  meta={version:browser.version(),recordedAt:new Date().toISOString(),url,indexHash,viewport:[width,height],duration,sourceFrames:frames.length,
   mode:'Signed-out Chrome on the deployed app. Real button clicks, including manual replay steps. Editorial holds, close-ups and labels. No new wallet or chain actions.',
   verification:{...observations[0],scope:'Real-clock browser click to saved panel. Screen time is editorial. No network settlement latency measured.',observations},
   evidence:{chain:97,issued:seat.issuedEvents,elapsedBetweenBlocks:elapsed,scanPool:wallet.pool,nine:scan.refund.nineBlockReplay.status,ten:wallet.status,oneUnitShort:scan.controls.results.oneZatoshiShort},
   actions:performed,frames,scriptErrors:errors,requestedPaths:[...new Set(requests)]}
  writeFileSync(captureFile,JSON.stringify(meta,null,2))
  console.log('Captured',observations.map(x=>x.measuredClickMs))
 }finally{await browser.close()}
}else meta=readConfig(captureFile)
save('capture.json',JSON.stringify(meta,null,2)+'\n')
if(process.env.CAPTURE_ONLY)process.exit(0)

const srt=[],events=[]
const dialogue=(start,end,text)=>events.push('Dialogue: 0,'+stamp(start,2)+','+stamp(end,2)+',Default,,0,0,0,,'+text)
for(const [i,[start,end,text]] of captions.entries()){
 assert(start>=(captions[i-1]||[0,0])[1]&&start<end&&end<=duration)
 const lines=split(text)
 assert(lines.length<=2&&lines.every(s=>s.length<=42)&&text.length/(end-start)<20)
 srt.push(String(i+1)+'\n'+stamp(start)+' --> '+stamp(end)+'\n'+lines.join('\n'))
 const last=end>duration-6
 const caption=lines.join('\\N').replace(/(Zcash|BNB Smart Chain|128 seconds|test networks|nine confirmations|one zatoshi|Noir Wallet|Check both testnets)/gi,'{\\c&H9ADCFF&}$1{\\r}')
 const where=last?'{\\an5\\pos(960,998)\\fs35}':'{\\an5\\pos(960,1019)}'
 dialogue(start,end,where+caption.replaceAll('{\\r}',last?'{\\c&HF0F6FF&\\fs35}':'{\\c&HF0F6FF&}'))
}
dialogue(duration-6,duration,'{\\an5\\pos(960,1059)\\fs32\\c&HCDFFD2&}'+plan.website)
save('captions.en.srt',srt.join('\n\n')+'\n')
save('script.en.md','# Last Seat\n\n'+captions.map(([a,b,s])=>stamp(a).split(',')[0]+'  '+s).join('\n\n')+'\n\n[Check both testnets]('+plan.website+')\n')
writeFileSync(join(dir,'captions.ass'),`[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,48,&H00F0F6FF,&HFFFFFF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`+events.join('\n')+'\n')
const normalized=meta.frames.map(({at,file,sha256},i)=>{
  assert.equal(digest(readFileSync(join(dir,file))),sha256)
  const output='fit-'+file
  if(!existsSync(join(dir,output)))run(['-i',file,'-vf','scale=1920:960:flags=lanczos,setsar=1','-frames:v','1','-q:v','1',output])
  const next=meta.frames[i+1]?.at||duration
  const delta=Math.round(next*30)-Math.round(at*30)
  assert(delta>0)
  return {at,file:output,delta}
})
const frames=normalized.map(f=>'file '+f.file+'\nduration '+(f.delta/30).toFixed(8)).join('\n')
writeFileSync(join(dir,'frames.txt'),frames+'\nfile '+normalized.at(-1).file+'\n')
const thumb=normalized.filter(x=>x.at<=plan.thumb).at(-1)
run(['-i',thumb.file,'-vf','pad=1920:1080:0:60:color=0x31111c','-frames:v','1',join(out,'thumbnail.png')])
if(voice)assert(Number(inspect(resolve(voice)).format.duration)<=duration+.02)
const output=join(out,'pitch.mp4')
const res=execFileSync(ffmpeg,['-nostdin','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i','frames.txt','-an',
 '-vf','fps=30,setsar=1,pad=1920:1080:0:0:color=0x1a121a,ass=captions.ass,format=yuv420p','-t',String(duration),
 '-c:v','libx264','-threads','3','-crf','16','-bf','0','-preset','superfast','-f','h264','pipe:1'],{cwd:dir,maxBuffer:128*1024*1024})
console.log('Encoded',res.byteLength)
for(let attempt=0;attempt<25;attempt++){
 try{
  execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-r','30','-f','h264','-i','pipe:0',...(voice?['-i',resolve(voice),'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','160k','-af','volume=-1dB,apad']:['-an']),'-c:v','copy','-t',String(duration),'-movflags','+faststart','-metadata','title='+title,output],{cwd:dir,input:res})
  break
 }catch(e){
  if(attempt===24||!String(e.stderr).includes('No space left'))throw e
  await new Promise(done=>setTimeout(done,1500))
 }
}
qc(out,plan)
