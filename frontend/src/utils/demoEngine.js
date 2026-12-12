import {
  GRID_SIZE,
  PAYLINES,
  REELS,
  SYMBOL_SCATTER,
  SYMBOL_WILD,
  SYMBOLS,
  FREE_SPINS_BY_SCATTER,
} from "../constants/gameConfig";

/**
 * Mirrors LostSlot.sol weighted symbol distribution & payline evaluation
 * so players can enjoy instant Demo / Free-Play Mode without needing a wallet.
 */
function rollWeightedSymbol() {
  const roll = Math.floor(Math.random() * 100);
  if (roll < 24) return 0; // Rune
  if (roll < 45) return 1; // Coin
  if (roll < 61) return 2; // Sapphire
  if (roll < 74) return 3; // Chalice
  if (roll < 84) return 4; // Compass
  if (roll < 91) return 5; // Scarab
  if (roll < 96) return 6; // Wild
  return 7; // Scatter
}

export function evaluateSingleLine(lineSymbols) {
  let wildStreak = 0;
  for (let col = 0; col < REELS; col++) {
    if (lineSymbols[col] === SYMBOL_WILD) {
      wildStreak++;
    } else {
      break;
    }
  }

  const wildPayout =
    wildStreak >= 3 ? SYMBOLS[SYMBOL_WILD].payouts[wildStreak] : 0;
  const isFiveWilds = wildStreak === 5;

  let targetSymbol = null;
  for (let col = 0; col < REELS; col++) {
    if (lineSymbols[col] !== SYMBOL_WILD) {
      targetSymbol = lineSymbols[col];
      break;
    }
  }

  let regularPayout = 0;
  let regularCount = 0;
  if (targetSymbol !== null && targetSymbol < SYMBOL_WILD) {
    for (let col = 0; col < REELS; col++) {
      const sym = lineSymbols[col];
      if (sym === targetSymbol || sym === SYMBOL_WILD) {
        regularCount++;
      } else {
        break;
      }
    }
    if (regularCount >= 3) {
      regularPayout = SYMBOLS[targetSymbol].payouts[regularCount];
    }
  }

  const useWild = wildPayout >= regularPayout;
  const bestMultiplier = useWild ? wildPayout : regularPayout;
  const matchCount = useWild ? wildStreak : regularCount;
  const matchedSymbol = useWild ? SYMBOL_WILD : targetSymbol;

  return {
    multiplier: bestMultiplier,
    matchCount: bestMultiplier > 0 ? matchCount : 0,
    matchedSymbol: bestMultiplier > 0 ? matchedSymbol : null,
    isFiveWilds,
  };
}

export function evaluateGridDetails(grid, isFreeSpin = false) {
  const lineBonus = isFreeSpin ? 2 : 1;
  let totalMultiplier = 0;
  let winningLinesMask = 0;
  const winningLines = [];
  const winningCells = new Set();
  let hitJackpot = false;

  PAYLINES.forEach((payline, lineIdx) => {
    const lineSymbols = payline.rows.map((row, col) => grid[row * REELS + col]);
    const res = evaluateSingleLine(lineSymbols);

    if (res.multiplier > 0) {
      const effectiveMultiplier = Number((res.multiplier * lineBonus).toFixed(4));
      totalMultiplier += effectiveMultiplier;
      winningLinesMask |= 1 << lineIdx;

      const cells = [];
      for (let col = 0; col < res.matchCount; col++) {
        const cellIdx = payline.rows[col] * REELS + col;
        cells.push(cellIdx);
        winningCells.add(cellIdx);
      }

      winningLines.push({
        lineId: lineIdx,
        name: payline.name,
        color: payline.color,
        symbolId: res.matchedSymbol,
        matchCount: res.matchCount,
        multiplier: effectiveMultiplier,
        cells,
      });
    }

    if (lineIdx === 0 && res.isFiveWilds) {
      hitJackpot = true;
    }
  });

  // Scatter check anywhere on grid
  const scatterCells = [];
  for (let i = 0; i < GRID_SIZE; i++) {
    if (grid[i] === SYMBOL_SCATTER) {
      scatterCells.push(i);
    }
  }

  let freeSpinsAwarded = 0;
  let scatterMultiplier = 0;
  if (scatterCells.length >= 3) {
    const capped = Math.min(scatterCells.length, 5);
    scatterMultiplier = SYMBOLS[SYMBOL_SCATTER].payouts[capped];
    totalMultiplier += scatterMultiplier;
    freeSpinsAwarded = FREE_SPINS_BY_SCATTER[capped];
    scatterCells.forEach((idx) => winningCells.add(idx));
  }

  return {
    totalMultiplier: Number(totalMultiplier.toFixed(4)),
    winningLinesMask,
    winningLines,
    winningCells: Array.from(winningCells),
    scatterCount: scatterCells.length,
    scatterMultiplier,
    freeSpinsAwarded,
    hitJackpot,
  };
}

export function runDemoSpin({ bet, isFreeSpin, currentJackpot }) {
  const grid = Array.from({ length: GRID_SIZE }, () => rollWeightedSymbol());
  const evaluation = evaluateGridDetails(grid, isFreeSpin);

  const jackpotContribution = isFreeSpin ? 0 : bet * 0.05;
  let nextJackpot = currentJackpot + jackpotContribution;
  let jackpotWon = 0;

  if (evaluation.hitJackpot && nextJackpot > 0) {
    jackpotWon = nextJackpot;
    nextJackpot = 0.5; // Re-seed demo temple jackpot
  }

  const basePayout = Number((bet * evaluation.totalMultiplier).toFixed(6));
  const totalPayout = Number((basePayout + jackpotWon).toFixed(6));

  return {
    grid,
    bet,
    payout: totalPayout,
    jackpotWon: Number(jackpotWon.toFixed(6)),
    nextJackpot: Number(nextJackpot.toFixed(6)),
    isFreeSpin,
    ...evaluation,
  };
}
