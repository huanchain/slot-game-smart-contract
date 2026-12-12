// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {LostSlot} from "../LostSlot.sol";

/**
 * @title RejectingPlayer
 * @notice Test helper contract that rejects direct ETH payouts so we can verify
 *         LostSlot's pull-payment fallback (`pendingWithdrawals` / `claimPendingWinnings`).
 */
contract RejectingPlayer {
    bool public acceptEth;

    function setAcceptEth(bool accept) external {
        acceptEth = accept;
    }

    function playSpin(LostSlot slot) external payable {
        slot.spin{value: msg.value}();
    }

    function claim(LostSlot slot) external {
        slot.claimPendingWinnings();
    }

    receive() external payable {
        require(acceptEth, "ETH rejected");
    }
}
