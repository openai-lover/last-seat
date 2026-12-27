import {checkTimeline,walletReport} from './trace-check.ts'
import scan from '../evidence/zcash-trial/evidence.json'
import seat from '../evidence/seat-public.json'
import receipt from '../evidence/refund-binding.json'

function line(url:string,height:number){
 return `<a href="https://testnet.bscscan.com/tx/${url}" target="_blank" rel="noreferrer">Block ${height} ↗</a>`
}
export function tracePanel(target:HTMLElement){
 const test=structuredClone(seat)
 const summary=checkTimeline(test)
 const r=scan.refund
 if(r.status!=='verified'||!r.oneIndependentRecipientOutput||!r.outputIndexMatched||!r.compactScanMatchesFullDecryption||
   !r.netAmountMatched||!r.receiverMatched||!r.blockAndTreeAgreement||!r.orderCommitmentInsideShieldedMemo||
   !r.signedBytesEqualMinedBytes||r.unrelatedWalletMatches!==0||scan.providers.length!==2||
   r.nineBlockReplay.status!=='pending'||r.nineBlockReplay.blocksScanned!==9||r.blocksChecked!==10||
   r.blocksChecked!==receipt.depth||scan.controls.results.oneZatoshiShort!=='rejected')throw Error('Incomplete wallet evidence')
 const wallet=walletReport(receipt)
 const pool=String((receipt as Record<string,unknown>).pool)
 const label=pool==='ironwood'?'Ironwood':pool==='sapling'?'Sapling':'Orchard'
 const note=wallet==='matched'?label+' output matched':wallet==='observed'?label+' output seen · Waiting for depth':wallet==='pending'?'Wallet receipt pending':'No verified wallet receipt'
 const scope=wallet==='matched'?
  'The private scan matched the order, memo and net amount once. The operator owns both test wallets.':
  wallet==='observed'?'The private wallet report matched the order, memo and amount. Fewer than ten confirmations leave the refund open.':
  'The buyer still needs a matching shielded note. A public issue event cannot confirm a private refund.'
 target.innerHTML=`<section class="trace" aria-labelledby="trace-title">
  <h2 id="trace-title">Ticket and refund</h2>
  <div class="roll">
   <div class="bsc">
    <p class="ledger-title"><span data-issue-title>BSC testnet · One ticket for Ben (B)</span></p>
    <details><summary>See the seat history</summary><ol>
     <li><strong>A reserved</strong>${line(summary.reserved,summary.first)}</li>
     <li><strong>Hold expired</strong><span>30 s + 90 s grace</span></li>
     <li><strong>B got one ticket</strong>${line(summary.issued,summary.second)}</li>
    </ol>
    <p class="timing">Reassigned after ${summary.elapsed} seconds. The late payment and scan clearance were simulated. BSC does not settle the refund.</p></details>
   </div>
   <div class="zec">
    <div class="ledger-title">Zcash testnet</div>
    <strong>${note}</strong>
    <p>${scope}</p>
    <small>Two servers · 9 confirmations pending → 10 matched. One zatoshi short failed a separate control.</small>
   </div>
  </div>
  <div class="proof-action"><div role="status" data-testnets-result data-state="measured">Saved records checked · One issue event</div>
    <button data-remove-issue aria-pressed="false">Remove issue event</button>
  </div>
  <p class="privacy">Saved BSC events and a redacted Zcash testnet scan. The late payment was simulated.</p>
 </section>`
 const result=target.querySelector<HTMLElement>('[data-testnets-result]')!
 const button=target.querySelector<HTMLButtonElement>('[data-remove-issue]')!
 button.onclick=()=>{
  const remove=button.getAttribute('aria-pressed')!=='true'
  const changed=structuredClone(seat)
  if(remove)changed.reassign.events=changed.reassign.events.filter(e=>e.event!=='Issued')
  let accepted=false
  try{checkTimeline(changed);accepted=true}catch{/* altered timeline is incomplete */}
  target.querySelector<HTMLElement>('[data-issue-title]')!.textContent=accepted?'BSC testnet · One ticket for Ben (B)':'Test copy · Missing ticket event'
  result.dataset.state=accepted?'measured':'rejected'
  result.textContent=accepted?'Saved records checked · One issue event':'Test copy rejected · No issue event'
  button.textContent=remove?'Restore issue event':'Remove issue event'
  button.setAttribute('aria-pressed',String(remove))
 }
}
