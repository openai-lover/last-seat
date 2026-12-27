import './common.css'
import './style.css'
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
   chair.onclick=()=>{elem('[data-restart]').click(); elem('[data-run]').click()}
  }
  if(n===5||n===14)chair.classList.add('aisle')
  chair.classList.add('lift'+Math.abs(9-n))
  ring.append(chair)
 }
 elem('#seats').appendChild(ring)
}
const refund=()=>`<h2>Buyer A’s output</h2>
<p>Each shielded order fixes an approved return address and a random reference before checkout. The merchant checks the encrypted memo against both. No viewing key is requested.</p>
<table><tr><th>Local comparison</th><th>Result</th></tr>
<tr><td>${show.units.toLocaleString('en-US')} zatoshi</td><td>${compare(exact).status}</td></tr>
<tr><td>${(show.units-1n).toLocaleString('en-US')} zatoshi</td><td>${compare(short).status}</td></tr>
<tr><td>Exact amount at 9/10</td><td>${compare(exact,9).status}</td></tr>
<tr><td>This illustration</td><td>Synthetic</td></tr></table>
<p>The buyer checks network, transaction, shielded pool, output index, return reference, address, net amount and ten confirmations. The merchant covers fees.</p>
<small>After 24 hours, escalate a missing refund to the organizer with the order’s single-use claim. The organizer cannot force a payment.</small>`
const seat=`<h2>The only ticket</h2><p>Local Solidity execution · EthereumJS VM</p>
<table>${vm.events.map((event,i)=>'<tr><td>'+['Buyer A','Observer','Buyer B','Buyer B'][i]+'</td><td>'+event+'</td></tr>').join('')}</table>
<p>Only the current reservation can be issued. The old generation, second seller collision and repeated issue reverted. The merchant observer must clear the earlier scan after the grace period.</p>
<small>The separate testnet rehearsal uses this same seat contract. The observer reports scan clearance and payment timing.</small>`
const all=()=>`<h2>What was tested?</h2>
<p>Six notification orders, with one SQLite restart per run. The merchant persisted each obligation before the simulated dispatch.</p>
<table><tr><th>Order</th><th>Ticket</th><th>Return due</th><th>Retries</th></tr>
${experiment.results.map(r=>'<tr><td>'+r.sequence+'</td><td>'+r.admissions+'</td><td>'+r.obligations+'</td><td>'+r.extra+'</td></tr>').join('')}</table>
<p>Noir Wallet 2.2.1 used a local recording provider. The local Noir trial sent no transaction. A broadcast with a lost reply stays open for reconciliation.</p>
<small>Provider detected here: ${getNoirWallet()?'yes':'no'}. No wallet connection requested.<br>Local run ${experiment.observed}</small>`
elem('[data-refund]').addEventListener('click',()=>elem('#proof').innerHTML=refund())
for(const [selector,view] of [['[data-all]',all],['[data-seat]',()=>seat]] as const)elem(selector).onclick=()=>{elem('[data-refund]').click();elem('#proof').innerHTML=view()}
const put=(s:string,x:string)=>elem('#'+s).textContent=x
playback([0,3,6,8,13,18,27,32,37],(i,f)=>{
 if(f)i=8
 if(f!==lastFault){
  amount.value=f?short:exact
  lastFault=f
  delete verdict.dataset.state
  verdict.textContent=''
 }
 const units=f?short:exact, output=compare(units)
 const assigned=i>=3&&vm.owner==='B'&&vm.count===1,paid=i>=8&&output.status==='verified'
 const disputed=i>=8&&output.status!=='verified'
 const messages=[
 ['A’s hold expired','The grace period ended with a complete scan.'],
 ['B reserved '+show.seat,'The second reservation now controls the seat.'],
 ['A paid too late','The payment cannot reopen an expired reservation.'],
 ['One ticket for B','Only the second reservation can issue this seat.'],
 ['A needs a shielded return','The memo matches A’s approved return address.'],
 ['Sent in simulation · Receipt pending','A broadcast alone cannot confirm delivery.'],
 ['Simulated merchant restart','The original return obligation survived.'],
 ['Duplicate notification ignored','The ledger prevents a second dispatch.'],
 ['One ticket. One matching output.','A’s simulated wallet confirms the net amount. No extra dispatch.']]
 const [summary,detail]=disputed?['Refund still open','One zatoshi short. B keeps the ticket.']:messages[i]??['Last seat available','A’s reservation is about to expire.']
 put('summary',summary);put('detail',detail)
 put('holder',assigned?'Issued to B':i>=1?'Held for B':i===0?'Available':'Held for A')
 put('ticket',assigned?'1 ticket issued':'0 tickets issued')
 put('admit',assigned?'Admit one':i>=1?'Reserved':'Waiting')
 put('generation',assigned?'Generation '+vm.generation+' locked':i>=1?'Payment due':'One seat left')
 put('refund',i>=2?fmt(units):'—')
 put('receipt',disputed?'Short by 1 zatoshi':paid?'ZEC matched · fixture':i>=5?'ZEC pending':i>=2?'ZEC overdue':'Awaiting payment')
 put('memo',disputed?'Review required':paid?'1 output · 0 retries':i>=6?'Restart · 0 retries':i>=4?'Return approved':i>=2?'Check order memo':'No output yet')
 elem('.hall').inert=assigned
 elem('main').dataset.scene=i<0?'entry':assigned?'bill':'waiting'
 elem('main').className=(assigned?'issued ':'')+(disputed?'short':paid?'paid':'')
},'Replay last seat')

amount.oninput=()=>{
 delete verdict.dataset.state
 verdict.textContent=''
 verdict.removeAttribute('data-error')
}
amount.onkeydown=e=>{if(e.key==='Enter')verify.click()}
verify.onclick=async()=>{
 if(elem('[data-run]').textContent==='Pause')elem('[data-run]').click()
 verify.disabled=true
 amount.readOnly=true
 verdict.textContent=''
 verdict.removeAttribute('data-error')
 verdict.dataset.state='checking'
 const input=amount.value
 try{
  const {runTrial}=await import('./adapter/trial.ts')
  const result=await runTrial(input)
  if(amount.value!==input)return
  const decision=result.decision==='verified'?'Exact amount matched':input===short?'One zatoshi short · Rejected':'Amount rejected'
  if(result.decision!=='verified')verdict.setAttribute('data-error','')
  verdict.textContent=result.depth.sources+' sources agree on '+result.depth.blocks+' blocks · Broken link rejected · 9/10 pending · '+decision
  verdict.dataset.state='measured'
 }catch{
  verdict.setAttribute('data-error','')
  verdict.dataset.state='inconclusive'
  verdict.textContent='Check incomplete. No wallet receipt confirmed.'
 }finally{
  verify.disabled=false
  amount.readOnly=false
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
