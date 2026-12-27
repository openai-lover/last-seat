import './common.css'
import './style.css'
import './materials.css'
import './trace.css'
import {getNoirWallet} from '@noir-wallet/sdk'
import {elem,playback} from './replay/player.ts'
import vm from '../evidence/seat.json'
import experiment from '../evidence/refund-redacted.json'
import {show} from '../fixtures/scenario.ts'
import {sample} from './buyer/trial.ts'
const amount=document.querySelector<HTMLInputElement>('#trial-amount')!
const verify=document.querySelector<HTMLButtonElement>('[data-verify-now]')!
const verdict=elem('[data-verify-result]')
const compare=sample()
let lastFault=false
const exact=String(show.units),short=String(show.units-1n)
amount.value=exact
elem('#seat-name').textContent=show.seat
const fmt=(s:string)=>BigInt(s)/100000000n+'.'+(BigInt(s)%100000000n).toString().padStart(8,'0')
for(let row=0;row<7;row++){
 const ring=document.createElement('div')
 ring.className='row'
 for(let n=1;n<=17;n++){
  const focusSeat=String.fromCharCode(65+row)+n===show.seat
  const chair=document.createElement(focusSeat?'button':'span')
  if(focusSeat){
   chair.id='selected-seat'
   chair.textContent=String(n)
   chair.setAttribute('aria-label','Select F12 and play the ticket replay')
   chair.onclick=()=>elem(document.body.dataset.mode==='ready'?'[data-run]':'[data-next]').click()
  }
  if(n===5||n===14)chair.classList.add('aisle')
  chair.classList.add('lift'+Math.abs(9-n))
  ring.append(chair)
 }
 elem('#seats').appendChild(ring)
}
// Aim both beams at the physical seat on every responsive layout.
const stage=elem('.beams')
const focus=elem('#selected-seat')
const aim=()=>{
 const box=stage.getBoundingClientRect(), chair=focus.getBoundingClientRect()
 if(!box.width||!box.height)return
 stage.style.setProperty('--x',100*((chair.left+chair.width/2-box.left)/box.width)+'%')
 stage.style.setProperty('--y',100*((chair.top+chair.height/2-box.top)/box.height)+'%')
}
new ResizeObserver(aim).observe(stage)
aim()
const refund=()=>`<h2>Ava’s refund</h2>
<p>Each shielded order fixes an approved return address and a random reference before checkout. The merchant checks the encrypted memo against both. No viewing key is requested.</p>
<table><tr><th>Local comparison</th><th>Result</th></tr>
<tr><td>${show.units.toLocaleString('en-US')} zatoshi</td><td>${compare(exact).status}</td></tr>
<tr><td>${(show.units-1n).toLocaleString('en-US')} zatoshi</td><td>${compare(short).status}</td></tr>
<tr><td>Exact amount at 9/10</td><td>${compare(exact,9).status}</td></tr>
<tr><td>This illustration</td><td>Synthetic</td></tr></table>
<details><summary>How the wallet checks a payment</summary><p>The buyer checks network, transaction, shielded pool, output index, return reference, address, net amount and ten confirmations. The merchant covers fees.</p>
<small>After 24 hours, escalate a missing refund to the organizer with the order’s single-use claim. The organizer cannot force a payment.</small></details>`
const seat=`<h2>The only ticket</h2><p>Local Solidity execution · EthereumJS VM</p>
<table>${vm.events.map((event,i)=>'<tr><td>'+['Ava','Observer','Ben','Ben'][i]+'</td><td>'+event+'</td></tr>').join('')}</table>
<p>Only the current reservation can be issued. The old generation, second seller collision and repeated issue reverted. The merchant observer must clear the earlier scan after the grace period.</p>
<small>The separate testnet rehearsal uses this same seat contract. The observer reports scan clearance and payment timing.</small>`
const all=()=>`<h2>What was tested?</h2>
<p>Six notification orders, with one SQLite restart per run. The merchant persisted each obligation before the simulated dispatch.</p>
<details><summary>Six notification orders</summary><table><tr><th>Order</th><th>Ticket</th><th>Return due</th><th>Retries</th></tr>
${experiment.results.map(r=>'<tr><td>'+r.sequence+'</td><td>'+r.admissions+'</td><td>'+r.obligations+'</td><td>'+r.extra+'</td></tr>').join('')}</table>
</details><p>Noir Wallet 2.2.1 used a local recording provider. The local Noir trial sent no transaction. A broadcast with a lost reply stays open for reconciliation.</p>
<small>Provider detected here: ${getNoirWallet()?'yes':'no'}. No wallet connection requested.<br>Local run ${experiment.observed}</small>`
elem('[data-refund]').addEventListener('click',()=>elem('#proof').innerHTML=refund())
for(const [selector,view] of [['[data-all]',all],['[data-seat]',()=>seat]] as const)elem(selector).onclick=()=>{elem('[data-refund]').click();elem('#proof').innerHTML=view()}
const put=(s:string,x:string)=>elem('#'+s).textContent=x
playback([0,5,12,20,28],(i,f)=>{
 if(f)i=4
 if(f!==lastFault||i===-1){
  amount.value=f?short:exact
  lastFault=f
  delete verdict.dataset.state
  verdict.textContent=''
 }
 const units=f?short:exact, output=compare(units)
 const assigned=i>=1&&vm.owner==='B'&&vm.count===1
 const paid=i===4&&output.status==='verified', disputed=i===4&&!paid
 const messages=[
  ['Ava paid too late.','Her hold expired. Ben now has the reservation.','Give Ben the ticket'],
  ['Ben has the ticket.','The shop checks Ava’s private return address before sending her money back.','Send test refund'],
  ['Refund sent.','The shop says it paid. Ava still needs to check her wallet.','Restart the shop'],
  ['The shop restarted.','A second notice came in, but the shop didn’t send the refund twice.','Check Ava’s wallet'],
  ['Ava got her refund.','Her wallet found one payment for the right order and amount. Ben keeps the seat.','']
 ]
 const [summary,detail,next]=disputed?
  ['The refund is still open.',f?'Ava is one zatoshi short. Ben still has the ticket.':'The wallet check did not match.','']:
  messages[i]??['','If Ava pays too late for the last seat, her Zcash wallet can show whether she got a refund.','']
 put('summary',summary);put('detail',detail)
 elem('[data-next]').textContent=next
 elem('[data-fault]').textContent=f?'Restore full refund':'Try one zatoshi short'
 elem('#selected-seat').textContent=i===0?'B':'12'
 elem('#selected-seat').setAttribute('aria-label',i===0?'Give Ben the ticket':'Follow the refund for seat F12')
 put('holder',assigned?'Issued to Ben':i===0?'Held for Ben':'Held for Ava')
 put('ticket',assigned?'1 ticket':'')
 put('admit',assigned?'Admit one':'Not issued')
 put('generation',assigned?'Seat locked':'')
 put('refund',i>=1?fmt(units).replace(/0+$/, ''):'—')
 put('receipt',disputed?'Short by 1 zatoshi':paid?'ZEC received':i>=2?'ZEC sent':'ZEC due')
 put('memo',disputed?'Claim still open':paid?'1 payment matched':i===3?'No second payment':i===2?'Awaiting wallet':'Address checked')
 elem('.hall').inert=assigned
 elem('.bill').inert=!assigned
 elem('main').dataset.scene=i<0?'entry':assigned?'bill':'waiting'
 elem('main').dataset.step=String(i)
 elem('main').className=(assigned?'issued ':'')+(disputed?'short':paid?'paid':'')
},'Replay last seat')

// Open the two pieces of evidence from the corresponding half of the ticket.
for(const card of document.querySelectorAll<HTMLElement>('.stub')){
 card.onclick=e=>{
  if((e.target as Element).closest('button')||window.getSelection()?.toString())return
  card.querySelector('button')!.click()
 }
}
const trialDialog=document.querySelector<HTMLDialogElement>('#trial')!
const toggle=document.querySelector<HTMLButtonElement>('[data-switch]')!
elem('[data-verify-close]').onclick=()=>trialDialog.close()
const form=trialDialog.querySelector('form')!
amount.oninput=()=>{
 delete verdict.dataset.state
 verdict.removeAttribute('data-error')
 verdict.textContent='Check the new amount to see the result.'
 put('checked-amount','')
 put('trial-depth','')
}
form.onsubmit=e=>{e.preventDefault();void verifyAmount()}
toggle.onclick=()=>{
 amount.value=amount.value===exact?short:exact
 void verifyAmount()
}
verify.onclick=()=>{
 if(elem('[data-run]').textContent==='Pause')elem('[data-run]').click()
 amount.value=lastFault?short:exact
 for(const detail of trialDialog.querySelectorAll('details'))detail.open=false
 trialDialog.showModal()
 void verifyAmount()
}
async function verifyAmount(){
 if(verify.disabled)return
 toggle.disabled=verify.disabled=amount.readOnly=true
 verdict.textContent='Checking the test refund…'
 verdict.removeAttribute('data-error')
 verdict.dataset.state='checking'
 const input=amount.value.trim()
 toggle.textContent=input===exact?'Try one zatoshi short':'Try the full amount'
 put('checked-amount','')
 put('trial-depth','')
 try{
  if(!/^[0-9]{1,16}$/.test(input)){
   verdict.dataset.state='invalid'
   verdict.setAttribute('data-error','')
   verdict.textContent='Enter a whole number in zatoshi.'
   return
  }
  const {runTrial}=await import('./adapter/trial.ts')
  const result=await runTrial(input)
  const decision=result.decision==='verified'?'Exact amount matched':input===short?'One zatoshi short · Rejected':'Amount rejected'
  if(result.decision!=='verified')verdict.setAttribute('data-error','')
  verdict.textContent=decision
  put('checked-amount',BigInt(input).toLocaleString('en-US')+' of 1,250,000 zatoshi')
  put('trial-depth',result.depth.sources+' sources agree on '+result.depth.blocks+' linked blocks. A broken link was rejected. Nine confirmations left the refund pending.')
  verdict.dataset.state='measured'
 }catch{
  verdict.setAttribute('data-error','')
  verdict.dataset.state='inconclusive'
  verdict.textContent='Check incomplete. No wallet receipt confirmed.'
 }finally{
  toggle.disabled=verify.disabled=amount.readOnly=false
 }
}
const proofDialog=document.querySelector('dialog')!
proofDialog.addEventListener('close',()=>proofDialog.removeAttribute('data-tracing'))
elem('[data-testnets]').onclick=async()=>{
 if(elem('[data-run]').textContent==='Pause')elem('[data-run]').click()
 const target=elem('#proof')
 proofDialog.setAttribute('data-tracing','')
 target.textContent='Checking the saved testnet records…'
 proofDialog.showModal()
 try{
  const {tracePanel}=await import('./trace.ts')
  if(proofDialog.open&&proofDialog.hasAttribute('data-tracing'))tracePanel(target)
 }catch{
  if(proofDialog.open&&proofDialog.hasAttribute('data-tracing')){
   target.innerHTML='<p role="status" data-testnets-result data-state="inconclusive">Testnet records incomplete. No ticket or refund confirmed by this check.</p>'
  }
 }
}
