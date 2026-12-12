// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {LostSlot} from "../LostSlot.sol";

/**
 * @title LostSlotHarness
 * @notice Test-only harness allowing deterministic grid injection to verify
 *         all payline, Wild, Scatter, Free Spin, and Progressive Jackpot paths.
 */
contract LostSlotHarness is LostSlot {
    bool private _useFixedGrid;
    uint8[15] private _fixedGrid;

    constructor(uint256 initialMinBet, uint256 initialMaxBet)
        payable
        LostSlot(initialMinBet, initialMaxBet)
    {}

    function setFixedGrid(uint8[15] calldata grid) external onlyOwner {
        _fixedGrid = grid;
        _useFixedGrid = true;
    }

    function clearFixedGrid() external onlyOwner {
        _useFixedGrid = false;
    }

    function _generateGrid(uint256 seed) internal view override returns (uint8[15] memory) {
        if (_useFixedGrid) {
            return _fixedGrid;
        }
        return super._generateGrid(seed);
    }
}
