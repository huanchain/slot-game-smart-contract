// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title LostSlot
 * @notice 5x3 Ancient Temple Web3 Slot Machine with 9 paylines, Wild substitution,
 *         Scatter Free Spins (2x multiplier), and a Progressive Temple Jackpot.
 * @dev Entropy uses block.prevrandao + nonce for local/testnet immediacy.
 *      For mainnet production with real value, override `_nextSeed()` using
 *      Chainlink VRF v2.5 (commit-reveal / callback pattern).
 */
contract LostSlot is Ownable, Pausable, ReentrancyGuard {
    // =========================================================================
    // Constants & Symbol Definitions
    // =========================================================================
    uint8 public constant REELS = 5;
    uint8 public constant ROWS = 3;
    uint8 public constant GRID_SIZE = 15;
    uint8 public constant NUM_PAYLINES = 9;
    uint8 public constant NUM_SYMBOLS = 8;

    uint8 public constant SYMBOL_RUNE = 0;      // Carved Stone Rune
    uint8 public constant SYMBOL_COIN = 1;      // Ancient Sun Coin
    uint8 public constant SYMBOL_SAPPHIRE = 2;  // Temple Sapphire
    uint8 public constant SYMBOL_CHALICE = 3;   // Ruby Chalice
    uint8 public constant SYMBOL_COMPASS = 4;   // Golden Compass
    uint8 public constant SYMBOL_SCARAB = 5;    // Emerald Scarab
    uint8 public constant SYMBOL_WILD = 6;      // Golden Idol (Wild)
    uint8 public constant SYMBOL_SCATTER = 7;   // Lost Temple (Scatter)

    /// @notice Multipliers in paytable are scaled by 100 (e.g., 125 = 1.25x bet)
    uint256 public constant PAYOUT_SCALE = 100;
    /// @notice 5% of every paid bet feeds the progressive jackpot pool
    uint256 public constant JACKPOT_FEE_BPS = 500;
    uint256 public constant BPS_BASE = 10_000;
    /// @notice Line wins during free spins receive a 2x bonus multiplier
    uint256 public constant FREE_SPIN_MULTIPLIER = 2;
    /// @notice House liquidity must be at least 50x the wagered bet
    uint256 public constant MIN_BANKROLL_MULTIPLE = 50;

    // =========================================================================
    // Storage
    // =========================================================================
    uint256 public minBet;
    uint256 public maxBet;
    uint256 public jackpotPool;
    uint256 public totalPendingWithdrawals;

    uint256 public totalSpins;
    uint256 public totalWagered;
    uint256 public totalPaidOut;
    uint256 private _entropyNonce;

    struct PlayerStats {
        uint256 freeSpins;
        uint256 freeSpinBet;
        uint256 spins;
        uint256 wagered;
        uint256 won;
    }

    mapping(address => PlayerStats) private _players;
    mapping(address => uint256) public pendingWithdrawals;

    // 9 Paylines: each entry holds the row index (0..2) for columns 0..4
    uint8[5][9] private _paylines;

    // Paytable: _paytable[symbolId][matchCountIndex] where index 0=3-of-a-kind, 1=4, 2=5
    // Values are scaled by PAYOUT_SCALE (100 = 1.00x bet)
    uint16[3][8] private _paytable;

    // =========================================================================
    // Events
    // =========================================================================
    event SpinResult(
        uint256 indexed spinId,
        address indexed player,
        uint256 bet,
        uint256 payout,
        uint256 jackpotWon,
        uint8[15] grid,
        uint16 winningLinesMask,
        uint8 freeSpinsAwarded,
        bool isFreeSpin
    );

    event TreasuryFunded(address indexed sender, uint256 amount);
    event JackpotSeeded(address indexed sender, uint256 amount, uint256 newJackpotPool);
    event HouseProfitWithdrawn(address indexed owner, uint256 amount);
    event BetLimitsUpdated(uint256 minBet, uint256 maxBet);
    event PayoutDeferred(address indexed player, uint256 amount);
    event PendingWinningsClaimed(address indexed player, uint256 amount);

    // =========================================================================
    // Custom Errors
    // =========================================================================
    error InvalidBetAmount(uint256 sent, uint256 minBet, uint256 maxBet);
    error InsufficientHouseLiquidity(uint256 available, uint256 required);
    error NoFreeSpinsAvailable();
    error InvalidBetLimits();
    error ZeroAmount();
    error ExceedsWithdrawableHouseFunds(uint256 requested, uint256 available);
    error NothingToClaim();
    error TransferFailed();

    // =========================================================================
    // Constructor
    // =========================================================================
    constructor(uint256 initialMinBet, uint256 initialMaxBet) Ownable(msg.sender) payable {
        if (initialMinBet == 0 || initialMinBet > initialMaxBet) {
            revert InvalidBetLimits();
        }
        minBet = initialMinBet;
        maxBet = initialMaxBet;

        // Define 9 classic 5x3 paylines
        _paylines[0] = [1, 1, 1, 1, 1]; // Center Row (Jackpot line)
        _paylines[1] = [0, 0, 0, 0, 0]; // Top Row
        _paylines[2] = [2, 2, 2, 2, 2]; // Bottom Row
        _paylines[3] = [0, 1, 2, 1, 0]; // V Shape
        _paylines[4] = [2, 1, 0, 1, 2]; // Inverted V
        _paylines[5] = [0, 0, 1, 2, 2]; // Temple Steps Down
        _paylines[6] = [2, 2, 1, 0, 0]; // Temple Steps Up
        _paylines[7] = [1, 0, 0, 0, 1]; // Golden Arch
        _paylines[8] = [1, 2, 2, 2, 1]; // Sunken Basin

        // Paytable (scaled by 100 => 100 = 1.00x bet)
        _paytable[SYMBOL_RUNE]     = [40,   120,  350];
        _paytable[SYMBOL_COIN]     = [55,   150,  500];
        _paytable[SYMBOL_SAPPHIRE] = [85,   230,  700];
        _paytable[SYMBOL_CHALICE]  = [125,  350,  1100];
        _paytable[SYMBOL_COMPASS]  = [200,  550,  1700];
        _paytable[SYMBOL_SCARAB]   = [300,  900,  2800];
        _paytable[SYMBOL_WILD]     = [450,  1400, 5000];
        _paytable[SYMBOL_SCATTER]  = [200,  800,  2500];

        if (msg.value > 0) {
            emit TreasuryFunded(msg.sender, msg.value);
        }
    }

    // =========================================================================
    // Gameplay Entrypoints
    // =========================================================================

    /**
     * @notice Play a paid spin on the 5x3 Lost Slot machine.
     */
    function spin() external payable whenNotPaused nonReentrant {
        uint256 bet = msg.value;
        if (bet < minBet || bet > maxBet) {
            revert InvalidBetAmount(bet, minBet, maxBet);
        }

        // Feed progressive jackpot pool (5% of wager)
        uint256 jackpotContribution = (bet * JACKPOT_FEE_BPS) / BPS_BASE;
        jackpotPool += jackpotContribution;

        // Check solvency excluding jackpot and pending player withdrawals
        uint256 availableLiquidity = houseLiquidity();
        uint256 requiredLiquidity = bet * MIN_BANKROLL_MULTIPLE;
        if (availableLiquidity < requiredLiquidity) {
            revert InsufficientHouseLiquidity(availableLiquidity, requiredLiquidity);
        }

        _players[msg.sender].wagered += bet;
        totalWagered += bet;

        _executeSpin(msg.sender, bet, false);
    }

    /**
     * @notice Play one accumulated Free Spin (with 2x line win multiplier).
     */
    function spinFree() external whenNotPaused nonReentrant {
        PlayerStats storage stats = _players[msg.sender];
        if (stats.freeSpins == 0) {
            revert NoFreeSpinsAvailable();
        }

        uint256 bet = stats.freeSpinBet;
        stats.freeSpins -= 1;

        uint256 availableLiquidity = houseLiquidity();
        uint256 requiredLiquidity = bet * MIN_BANKROLL_MULTIPLE;
        if (availableLiquidity < requiredLiquidity) {
            revert InsufficientHouseLiquidity(availableLiquidity, requiredLiquidity);
        }

        _executeSpin(msg.sender, bet, true);

        if (stats.freeSpins == 0) {
            stats.freeSpinBet = 0;
        }
    }

    /**
     * @notice Claim any deferred winnings if a direct transfer previously failed.
     */
    function claimPendingWinnings() external nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        if (amount == 0) {
            revert NothingToClaim();
        }

        pendingWithdrawals[msg.sender] = 0;
        totalPendingWithdrawals -= amount;

        (bool sent, ) = payable(msg.sender).call{value: amount}("");
        if (!sent) {
            revert TransferFailed();
        }

        emit PendingWinningsClaimed(msg.sender, amount);
    }

    // =========================================================================
    // Internal Spin & Evaluation Engine
    // =========================================================================

    struct SpinEval {
        uint256 baseMultiplier;
        uint16 winningLinesMask;
        uint8 freeSpinsAwarded;
        bool hitJackpot;
    }

    function _executeSpin(address player, uint256 bet, bool isFreeSpin) internal {
        uint256 spinId = ++totalSpins;
        _players[player].spins += 1;

        uint8[15] memory grid = _generateGrid(_nextSeed(player, spinId));
        SpinEval memory eval = _evaluateGrid(grid, isFreeSpin);

        (uint256 totalPayout, uint256 jackpotWon) = _settleSpin(
            player,
            bet,
            eval.baseMultiplier,
            eval.hitJackpot,
            eval.freeSpinsAwarded
        );

        emit SpinResult(
            spinId,
            player,
            bet,
            totalPayout,
            jackpotWon,
            grid,
            eval.winningLinesMask,
            eval.freeSpinsAwarded,
            isFreeSpin
        );
    }

    function _settleSpin(
        address player,
        uint256 bet,
        uint256 baseMultiplier,
        bool hitJackpot,
        uint8 freeSpinsAwarded
    ) internal returns (uint256 totalPayout, uint256 jackpotWon) {
        uint256 basePayout = (bet * baseMultiplier) / PAYOUT_SCALE;

        // Protect solvency: cap non-jackpot payout to available house liquidity
        uint256 availableHouse = houseLiquidity();
        if (basePayout > availableHouse) {
            basePayout = availableHouse;
        }

        if (hitJackpot && jackpotPool > 0) {
            jackpotWon = jackpotPool;
            jackpotPool = 0;
        }

        totalPayout = basePayout + jackpotWon;

        // Grant any scatter-earned free spins
        if (freeSpinsAwarded > 0) {
            PlayerStats storage stats = _players[player];
            if (stats.freeSpinBet == 0) {
                stats.freeSpinBet = bet;
            }
            stats.freeSpins += freeSpinsAwarded;
        }

        if (totalPayout > 0) {
            _players[player].won += totalPayout;
            totalPaidOut += totalPayout;

            (bool sent, ) = payable(player).call{value: totalPayout}("");
            if (!sent) {
                pendingWithdrawals[player] += totalPayout;
                totalPendingWithdrawals += totalPayout;
                emit PayoutDeferred(player, totalPayout);
            }
        }
    }

    /**
     * @dev Virtual hook so test harnesses or a future Chainlink VRF adapter can override entropy.
     */
    function _nextSeed(address player, uint256 spinId) internal virtual returns (uint256) {
        _entropyNonce += 1;
        return uint256(
            keccak256(
                abi.encodePacked(
                    block.prevrandao,
                    block.timestamp,
                    block.number,
                    player,
                    spinId,
                    _entropyNonce
                )
            )
        );
    }

    /**
     * @dev Generates 15 weighted symbols (row-major: row * 5 + col).
     *      Weights sum to 100: Rune 24, Coin 21, Sapphire 16, Chalice 13,
     *      Compass 10, Scarab 7, Wild 5, Scatter 4.
     */
    function _generateGrid(uint256 seed) internal view virtual returns (uint8[15] memory grid) {
        for (uint256 i = 0; i < GRID_SIZE; i++) {
            uint256 roll = uint256(keccak256(abi.encodePacked(seed, i))) % 100;
            grid[i] = _rollToSymbol(roll);
        }
    }

    function _rollToSymbol(uint256 roll) internal pure returns (uint8) {
        if (roll < 24) return SYMBOL_RUNE;
        if (roll < 45) return SYMBOL_COIN;
        if (roll < 61) return SYMBOL_SAPPHIRE;
        if (roll < 74) return SYMBOL_CHALICE;
        if (roll < 84) return SYMBOL_COMPASS;
        if (roll < 91) return SYMBOL_SCARAB;
        if (roll < 96) return SYMBOL_WILD;
        return SYMBOL_SCATTER;
    }

    /**
     * @dev Evaluates all 9 paylines (with Wild substitution), Scatter triggers,
     *      and Center-Line 5x Wild Progressive Jackpot.
     */
    function _evaluateGrid(
        uint8[15] memory grid,
        bool isFreeSpin
    ) internal view returns (SpinEval memory eval) {
        uint256 lineBonus = isFreeSpin ? FREE_SPIN_MULTIPLIER : 1;

        for (uint8 lineIdx = 0; lineIdx < NUM_PAYLINES; lineIdx++) {
            uint8[5] memory rows = _paylines[lineIdx];
            uint8[5] memory lineSymbols;
            for (uint8 col = 0; col < REELS; col++) {
                lineSymbols[col] = grid[uint256(rows[col]) * REELS + col];
            }

            (uint256 lineMult, bool isFiveWilds) = _evaluateSingleLine(lineSymbols);
            if (lineMult > 0) {
                eval.baseMultiplier += lineMult * lineBonus;
                eval.winningLinesMask |= uint16(1 << lineIdx);
            }
            if (lineIdx == 0 && isFiveWilds) {
                eval.hitJackpot = true;
            }
        }

        // Count Scatter symbols anywhere on the 5x3 grid
        uint8 scatterCount = 0;
        for (uint256 i = 0; i < GRID_SIZE; i++) {
            if (grid[i] == SYMBOL_SCATTER) {
                scatterCount += 1;
            }
        }

        if (scatterCount >= 3) {
            uint8 capped = scatterCount > 5 ? 5 : scatterCount;
            eval.baseMultiplier += _paytable[SYMBOL_SCATTER][capped - 3];
            if (capped == 3) {
                eval.freeSpinsAwarded = 5;
            } else if (capped == 4) {
                eval.freeSpinsAwarded = 10;
            } else {
                eval.freeSpinsAwarded = 15;
            }
        }
    }

    function _evaluateSingleLine(
        uint8[5] memory lineSymbols
    ) internal view returns (uint256 bestMultiplier, bool isFiveWilds) {
        // 1. Check leading pure-WILD streak
        uint8 wildStreak = 0;
        for (uint8 col = 0; col < REELS; col++) {
            if (lineSymbols[col] == SYMBOL_WILD) {
                wildStreak += 1;
            } else {
                break;
            }
        }

        uint256 wildPayout = 0;
        if (wildStreak >= 3) {
            wildPayout = _paytable[SYMBOL_WILD][wildStreak - 3];
        }
        isFiveWilds = (wildStreak == 5);

        // 2. Check regular symbol streak (with WILD substitution)
        uint8 targetSymbol = type(uint8).max;
        for (uint8 col = 0; col < REELS; col++) {
            if (lineSymbols[col] != SYMBOL_WILD) {
                targetSymbol = lineSymbols[col];
                break;
            }
        }

        uint256 regularPayout = 0;
        if (targetSymbol < SYMBOL_WILD) {
            uint8 matchCount = 0;
            for (uint8 col = 0; col < REELS; col++) {
                uint8 sym = lineSymbols[col];
                if (sym == targetSymbol || sym == SYMBOL_WILD) {
                    matchCount += 1;
                } else {
                    break;
                }
            }
            if (matchCount >= 3) {
                regularPayout = _paytable[targetSymbol][matchCount - 3];
            }
        }

        bestMultiplier = wildPayout >= regularPayout ? wildPayout : regularPayout;
    }

    // =========================================================================
    // View Functions (for Web3 Frontend)
    // =========================================================================

    function houseLiquidity() public view returns (uint256) {
        uint256 reserved = jackpotPool + totalPendingWithdrawals;
        if (address(this).balance <= reserved) {
            return 0;
        }
        return address(this).balance - reserved;
    }

    function getGameConfig()
        external
        view
        returns (
            uint256 _minBet,
            uint256 _maxBet,
            uint256 _jackpotPool,
            uint256 _houseLiquidity,
            uint256 _totalSpins,
            uint256 _totalWagered,
            uint256 _totalPaidOut,
            bool _isPaused
        )
    {
        return (
            minBet,
            maxBet,
            jackpotPool,
            houseLiquidity(),
            totalSpins,
            totalWagered,
            totalPaidOut,
            paused()
        );
    }

    function getPlayerState(address player)
        external
        view
        returns (
            uint256 freeSpinsLeft,
            uint256 lockedFreeSpinBet,
            uint256 spins,
            uint256 wagered,
            uint256 won,
            uint256 pendingPayout
        )
    {
        PlayerStats storage stats = _players[player];
        return (
            stats.freeSpins,
            stats.freeSpinBet,
            stats.spins,
            stats.wagered,
            stats.won,
            pendingWithdrawals[player]
        );
    }

    function getPaylines() external view returns (uint8[5][9] memory) {
        return _paylines;
    }

    function getPaytable() external view returns (uint16[3][8] memory) {
        return _paytable;
    }

    // =========================================================================
    // Owner Treasury & Configuration Controls
    // =========================================================================

    function fundTreasury() external payable {
        if (msg.value == 0) revert ZeroAmount();
        emit TreasuryFunded(msg.sender, msg.value);
    }

    function seedJackpot() external payable onlyOwner {
        if (msg.value == 0) revert ZeroAmount();
        jackpotPool += msg.value;
        emit JackpotSeeded(msg.sender, msg.value, jackpotPool);
    }

    function withdrawHouseProfit(uint256 amount) external onlyOwner nonReentrant {
        if (amount == 0) revert ZeroAmount();
        uint256 available = houseLiquidity();
        if (amount > available) {
            revert ExceedsWithdrawableHouseFunds(amount, available);
        }

        (bool sent, ) = payable(owner()).call{value: amount}("");
        if (!sent) revert TransferFailed();

        emit HouseProfitWithdrawn(owner(), amount);
    }

    function setBetLimits(uint256 newMinBet, uint256 newMaxBet) external onlyOwner {
        if (newMinBet == 0 || newMinBet > newMaxBet) {
            revert InvalidBetLimits();
        }
        minBet = newMinBet;
        maxBet = newMaxBet;
        emit BetLimitsUpdated(newMinBet, newMaxBet);
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    receive() external payable {
        emit TreasuryFunded(msg.sender, msg.value);
    }
}
