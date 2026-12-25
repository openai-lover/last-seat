import './common.css'
import './style.css'
import {getNoirWallet} from '@noir-wallet/sdk'
import {elem,playback} from './replay/player.ts'
import vm from '../evidence/seat.json'
import experiment from '../evidence/refund-redacted.json'
const source=experiment.results[0]
const fmt=(s:string)=>BigInt(s)/100000000n+'.'+(BigInt(s)%100000000n).toString().padStart(8,'0')
for(let row=0;row<7;row++){
 const ring=document.createElement('div')
 ring.className='row'
 for(let n=1;n<=17;n++){
  const chair=document.createElement('span')
  if(n===12&&row===5){chair.id='f12';chair.textContent='12'}
  if(n===5||n===14)chair.classList.add('aisle')
  chair.classList.add('lift'+Math.abs(9-n))
  ring.append(chair)
 }
 elem('#seats').appendChild(ring)
}
const refund=`<h2>Buyer A’s output</h2>
<p>Each shielded order fixes an approved return address and a random reference before checkout. The merchant checks the encrypted memo against both. No viewing key is requested.</p>
<table><tr><th>Local comparison</th><th>Result</th></tr>
<tr><td>1,250,000 zatoshi</td><td>Match in fixture</td></tr>
<tr><td>1,249,999 zatoshi</td><td>Rejected</td></tr>
<tr><td>Broadcast without output</td><td>Pending</td></tr>
<tr><td>Live wallet receipt</td><td>Unverified</td></tr></table>
<p>The buyer checks network, transaction, shielded pool, output index, return reference, address, net amount and ten confirmations. The merchant covers fees.</p>
<small>After 24 hours, escalate a missing refund to the organizer with the order’s single-use claim. The organizer cannot force a payment.</small>`
const seat=`<h2>The only ticket</h2><p>Local Solidity execution · EthereumJS VM</p>
<table>${vm.events.map((event,i)=>'<tr><td>'+['Buyer A','Observer','Buyer B','Buyer B'][i]+'</td><td>'+event+'</td></tr>').join('')}</table>
<p>Only the current reservation can be issued. The old generation, second seller collision and repeated issue reverted. The merchant observer must clear the earlier scan after the grace period.</p>
<small>No BSC testnet deployment. This contract records seat rights, and relies on an observer for the Zcash side.</small>`
const all=()=>`<h2>What was tested?</h2>
<p>Six notification orders, with one SQLite restart per run. The merchant persisted each obligation before the simulated dispatch.</p>
<table><tr><th>Order</th><th>Ticket</th><th>Return due</th><th>Retries</th></tr>
${experiment.results.map(r=>'<tr><td>'+r.sequence+'</td><td>'+r.admissions+'</td><td>'+r.obligations+'</td><td>'+r.extra+'</td></tr>').join('')}</table>
<p>Noir Wallet 2.2.1 used a local recording provider. No transaction left this device. A broadcast with a lost reply stays open for reconciliation.</p>
<small>Provider detected here: ${getNoirWallet()?'yes':'no'}. No wallet connection requested.<br>Local run ${experiment.observed}</small>`
elem('[data-refund]').addEventListener('click',()=>elem('#proof').innerHTML=refund)
for(const [selector,view] of [['[data-all]',all],['[data-seat]',()=>seat]] as const)elem(selector).onclick=()=>{elem('[data-refund]').click();elem('#proof').innerHTML=view()}
const put=(s:string,x:string)=>elem('#'+s).textContent=x
playback([0,3,6,8,13,18,27,32,37],(i,f)=>{
 if(f)i=8
 const assigned=i>=3&&vm.owner==='B'&&vm.count===1, paid=i>=8&&!f&&source.check.status==='verified'
 const messages=[
 ['A’s hold expired','The grace period ended with a complete scan.'],
 ['B reserved F12','The second reservation now controls the seat.'],
 ['A paid too late','The payment cannot reopen an expired reservation.'],
 ['One ticket for B','Only the second reservation can issue this seat.'],
 ['A needs a shielded return','The memo matches A’s approved return address.'],
 ['Sent in simulation · Receipt pending','A broadcast alone cannot confirm delivery.'],
 ['Simulated merchant restart','The original return obligation survived.'],
 ['Duplicate notification ignored','The ledger prevents a second dispatch.'],
 ['One ticket. One matching output.','A’s simulated wallet confirms the net amount. No extra dispatch.']]
 const [summary,detail]=f?['Refund still open','One zatoshi short. B keeps the ticket.']:messages[i]??['Last seat available','A’s reservation is about to expire.']
 put('summary',summary);put('detail',detail)
 put('holder',assigned?'Issued to B':i>=1?'Held for B':i===0?'Available':'Held for A')
 put('ticket',assigned?'1 ticket issued':'0 tickets issued')
 put('admit',assigned?'Admit one':i>=1?'Reserved':'Waiting')
 put('generation',assigned?'Generation 2 locked':i>=1?'Payment due':'One seat left')
 put('refund',f?fmt('1249999'):paid?fmt('1250000'):i>=2?'0.01250000':'—')
 put('receipt',f?'Short by 1 zatoshi':paid?'ZEC matched · fixture':i>=5?'ZEC pending':i>=2?'ZEC overdue':'Awaiting payment')
 put('memo',f?'Review required':paid?'1 output · 0 retries':i>=6?'Restart · 0 retries':i>=4?'Return approved':i>=2?'Check order memo':'No output yet')
 elem('main').className=(assigned?'issued ':'')+(f?'short':paid?'paid':'')
},'Replay last seat')
