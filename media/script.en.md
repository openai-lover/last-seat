# Last Seat

00:00:00  You paid too late, and someone else got the last seat.

00:00:04  How can you tell if your refund actually arrived?

00:00:08  In this rehearsal, buyer B gets the only ticket.

00:00:13  Let’s check what happened on two public test networks.

00:00:18  The late payment and the merchant’s scan were simulated.

00:00:23  The shielded refund on the Zcash test network was real.

00:00:27  Back in the simulation, the merchant restarts during the refund.

00:00:32  A second notice finds the same record, so nothing goes out twice.

00:00:37  Now look at the receiving wallet’s test results.

00:00:41  One private output matched the order and the exact amount.

00:00:45  The order has a public commitment on BNB Smart Chain.

00:00:51  The sending wallet put the same commitment in an encrypted memo.

00:00:57  The buyer’s wallet checked it without showing the ticket site the note.

00:01:04  The seat contract issued one ticket after 128 seconds.

00:01:10  Remove that event from a copy, and the ticket check fails.

00:01:16  Restore it, and the two reservations lead to just one ticket again.

00:01:23  But a ticket contract can’t tell whether a private refund arrived.

00:01:29  Replaying nine confirmations left the wallet check pending.

00:01:35  At ten, the wallet matched the memo, the recipient and the amount.

00:01:42  This separate Noir Wallet simulation uses a local provider.

00:01:48  Subtract one zatoshi, and the simulated refund falls short.

00:01:54  Restoring the full amount passes the check without sending funds.

00:02:00  One operator controlled both wallets in the test transfer.

00:02:05  The public report alone can’t prove repayment.

00:02:09  Choose Check both testnets and try removing the issue event.

[Check both testnets](https://last-seat-kyuminkim.vercel.app/)
