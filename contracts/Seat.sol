// SPDX-License-Identifier: UNLICENSED
pragma solidity 0.9.0;

/// One performance and seat per key. Observers attest scans off chain.
contract Seat {
    struct State {
        uint64 generation;
        uint64 deadline;
        uint64 graceEnd;
        bytes32 reservation;
        bool issued;
        bool cleared;
    }
    mapping(bytes32 => State) public seats;
    mapping(address => bool) public sellers;
    address public immutable observer;
    event Reserved(bytes32 indexed seat, uint64 indexed generation);
    event ScanCleared(bytes32 indexed seat, uint64 indexed generation);
    event Issued(bytes32 indexed seat, uint64 indexed generation);
    constructor(address first, address second, address watcher) {
        require(first != address(0) && second != address(0) && watcher != address(0));
        sellers[first] = true;
        sellers[second] = true;
        observer = watcher;
    }
    function reserve(bytes32 seat, uint64 prior, bytes32 opaque, uint64 deadline) external {
        State storage s = seats[seat];
        require(sellers[msg.sender] && opaque != bytes32(0) && !s.issued && prior == s.generation);
        require(deadline > block.timestamp && (prior == 0 || s.cleared));
        seats[seat] = State(prior+1, deadline, deadline+90, opaque, false, false);
        emit Reserved(seat, prior+1);
    }
    function clearAfterScan(bytes32 seat, uint64 generation) external {
        State storage s = seats[seat];
        require(msg.sender == observer && !s.issued && !s.cleared && generation != 0);
        require(s.generation == generation && block.timestamp > s.graceEnd);
        s.cleared = true;
        emit ScanCleared(seat, generation);
    }
    function issue(bytes32 seat, uint64 generation, bytes32 opaque, uint64 paidAt) external {
        State storage s = seats[seat];
        require(msg.sender == observer && !s.issued && !s.cleared && generation != 0);
        require(s.generation == generation && s.reservation == opaque);
        require(paidAt > 0 && paidAt <= s.deadline && block.timestamp >= paidAt && block.timestamp <= s.graceEnd);
        s.issued = true;
        emit Issued(seat, generation);
    }
}
