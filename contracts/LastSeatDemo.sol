// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.9.0;

import "./Seat.sol";

/// A second contract caller for Seat.reserve. Both desks are controlled by
/// the same rehearsal, not independent sellers or independent observers.
contract ReplacementDesk {
    address public immutable rehearsal = msg.sender;

    function hold(Seat book, bytes32 slot, bytes32 order) external {
        require(msg.sender == rehearsal);
        book.reserve(slot, 1, order, uint64(block.timestamp + 120));
    }
}

/// Testnet-only, non-custodial rehearsal. All scan and payment inputs are
/// simulated. No Zcash transaction ID, receiver, amount, memo or private
/// opening is accepted. No transition represents settlement of a refund.
contract LastSeatDemo {
    address public operator;
    Seat public book;
    ReplacementDesk public replacement;
    bytes32 public slot;
    bytes32 public originalOrder;
    bytes32 public nextOrder;
    bool public mockRefundDue;

    event MockRefundOpened(bytes32 indexed seat, uint64 indexed generation);

    constructor(bytes32 slot_, bytes32 first, bytes32 second) {
        require(block.chainid == 97);
        require(slot_ != 0 && first != 0 && second != 0);
        require(slot_ != first && slot_ != second && first != second);
        operator = msg.sender;
        slot = slot_;
        originalOrder = first;
        nextOrder = second;
        replacement = new ReplacementDesk();
        book = new Seat(address(this), address(replacement), address(this));
        book.reserve(slot, 0, first, uint64(block.timestamp + 30));
    }

    /// A single operator reports a synthetic scan clearance, timely payment
    /// from B and late payment from A. The original Seat enforces its own
    /// clock, generation, reservation and single-issue rules.
    function reassignMock() external returns (bool) {
        require(block.chainid == 97 && msg.sender == operator && !mockRefundDue);
        book.clearAfterScan(slot, 1);
        replacement.hold(book, slot, nextOrder);
        book.issue(slot, 2, nextOrder, uint64(block.timestamp));
        mockRefundDue = true;
        emit MockRefundOpened(slot, 1);
        return true;
    }
}
