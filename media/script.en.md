# Last Seat

**00:00 · Who gets the last seat?**  
Ava paid too late. Ben gets the last seat. How can Ava check her refund?  
_Simulated booking_

**00:09 · One seat, two questions**  
Ben gets the ticket. The shop checks Ava’s private address for the refund.  
_Simulated booking_

**00:18 · Did it arrive?**  
The shop says it sent the money. Ava still needs to check her own wallet.  
_Simulated payment_

**00:27 · The shop restarts**  
A second notice reaches the shop after a restart. It finds the existing refund.  
_Simulated payment_

**00:36 · One matching payment**  
Ava’s wallet finds the right order and amount. Ben keeps the ticket.  
_Simulated booking_

**00:45 · One unit short**  
Subtract one zatoshi, the smallest unit of Zcash. The refund now falls short.  
_Fault injection_

**00:54 · The exact amount**  
Restore the full amount and the wallet matches one payment to Ava’s order.  
_Simulated refund_

**01:03 · Inside the wallet**  
In this Noir Wallet simulation, a local provider supplies the refund details.  
_Local Noir simulation_

**01:12 · Change the amount**  
The order still matches. A tiny difference in the amount stops the confirmation.  
_Local Noir simulation_

**01:21 · Restore the amount**  
The full amount passes again. This check sends nothing over the network.  
_Local Noir simulation_

**01:30 · Two public testnets**  
The ticket was issued on BSC testnet. A shielded refund moved on Zcash testnet.  
_Saved testnet records_

**01:39 · Remove the ticket event**  
Remove the ticket event from a copy. The wallet alone cannot prove issuance.  
_Copied event log_

**01:48 · One ticket returns**  
Restore the event. The ticket contract confirms one seat after two reservations.  
_Saved testnet records_

**01:57 · What the wallet checked**  
One operator ran both wallets. The order matched at ten confirmations.  
_Saved Zcash test_

**02:06 · Follow seat F12**  
Choose Check both testnets to compare the ticket record with the saved wallet check.  
_Interactive demo_

[Try the app](https://last-seat-kyuminkim.vercel.app/)
