import React, { useMemo } from "react";
import SlotSymbol from "./SlotSymbols";
import { PAYLINES, REELS, ROWS, SYMBOLS } from "../constants/gameConfig";

/**
 * Ornate carved-stone & hammered-gold 5x3 slot machine cabinet with:
 * - Mechanical staggered reel spinning states
 * - Interactive SVG glowing payline paths
 * - Winning cell gold/emerald pulse frames & badges
 * - Free Spins temple overdrive frame glow
 */
export default function SlotMachine({
  grid,
  spinningReels,
  winningCells,
  winningLines,
  hoveredPayline,
  onHoverPayline,
  statusText,
  freeSpinsLeft,
  isFreeSpinActive,
  lastMultiplier,
}) {
  const winningCellSet = useMemo(() => new Set(winningCells || []), [winningCells]);

  // Compute SVG coordinates for the 9 paylines in a 500x300 logical viewBox
  // Column centers: 50, 150, 250, 350, 450; Row centers: 50, 150, 250
  const activePaylines = useMemo(() => {
    if (hoveredPayline !== null && hoveredPayline !== undefined) {
      return [PAYLINES[hoveredPayline]];
    }
    if (!winningLines || winningLines.length === 0) return [];
    return winningLines.map((wl) => PAYLINES[wl.lineId]);
  }, [hoveredPayline, winningLines]);

  const buildPolylinePoints = (rows) =>
    rows
      .map((row, col) => `${col * 100 + 50},${row * 100 + 50}`)
      .join(" ");

  return (
    <section
      className={`slot-cabinet-wrap ${
        isFreeSpinActive || freeSpinsLeft > 0 ? "is-freespin-mode" : ""
      }`}
    >
      {/* Top Carved Temple Arch Banner */}
      <div className="cabinet-arch">
        <div className="arch-ornament left" />
        <div className="arch-status-pill">
          {freeSpinsLeft > 0 ? (
            <span className="status-freespin">
              ✦ FREE SPINS SANCTUARY — {freeSpinsLeft} REMAINING (2× LINE WINS) ✦
            </span>
          ) : (
            <span>{statusText}</span>
          )}
        </div>
        <div className="arch-ornament right" />
      </div>

      {/* Main Carved Stone & Gold Frame */}
      <div className="cabinet-outer-frame">
        {/* Left Payline Gems (Lines 1-5) */}
        <div className="payline-rail left" aria-label="Paylines 1 to 5">
          {PAYLINES.slice(0, 5).map((line) => {
            const isWin = winningLines?.some((w) => w.lineId === line.id);
            const isHover = hoveredPayline === line.id;
            return (
              <button
                key={line.id}
                type="button"
                className={`payline-gem ${isWin ? "is-win" : ""} ${
                  isHover ? "is-hover" : ""
                }`}
                style={{ "--gem-color": line.color }}
                onMouseEnter={() => onHoverPayline(line.id)}
                onMouseLeave={() => onHoverPayline(null)}
                title={`Line ${line.id + 1}: ${line.name}`}
              >
                {line.id + 1}
              </button>
            );
          })}
        </div>

        {/* 5x3 Reels Viewport */}
        <div className="reels-viewport">
          {/* Corner hammered gold rivets */}
          <span className="corner-bolt tl" />
          <span className="corner-bolt tr" />
          <span className="corner-bolt bl" />
          <span className="corner-bolt br" />

          <div className="reels-grid">
            {Array.from({ length: REELS }, (_, col) => {
              const isReelSpinning = Boolean(spinningReels[col]);
              return (
                <div
                  key={col}
                  className={`reel-column ${
                    isReelSpinning ? "is-spinning" : "is-landed"
                  }`}
                >
                  {Array.from({ length: ROWS }, (_, row) => {
                    const cellIndex = row * REELS + col;
                    const symbolId = grid[cellIndex] ?? 0;
                    const symMeta = SYMBOLS[symbolId] || SYMBOLS[0];
                    const isWinner =
                      !isReelSpinning && winningCellSet.has(cellIndex);

                    return (
                      <div
                        key={cellIndex}
                        className={`reel-cell ${isWinner ? "is-winner" : ""} ${
                          symbolId === 6 ? "is-wild-cell" : ""
                        } ${symbolId === 7 ? "is-scatter-cell" : ""}`}
                        style={{ "--sym-glow": symMeta.glow }}
                      >
                        <div className="symbol-frame">
                          <SlotSymbol symbolId={symbolId} />
                        </div>
                        {isWinner && <span className="cell-win-ring" />}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Glowing SVG Paylines Overlay */}
          {activePaylines.length > 0 && (
            <svg
              className="paylines-svg-overlay"
              viewBox="0 0 500 300"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <filter id="paylineGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {activePaylines.map((line) => (
                <g key={line.id}>
                  <polyline
                    points={buildPolylinePoints(line.rows)}
                    fill="none"
                    stroke={line.color}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.92"
                    filter="url(#paylineGlow)"
                    className="payline-stroke"
                  />
                  {line.rows.map((row, col) => (
                    <circle
                      key={`${line.id}-${col}`}
                      cx={col * 100 + 50}
                      cy={row * 100 + 50}
                      r="7"
                      fill="#091313"
                      stroke={line.color}
                      strokeWidth="3.5"
                    />
                  ))}
                </g>
              ))}
            </svg>
          )}
        </div>

        {/* Right Payline Gems (Lines 6-9) */}
        <div className="payline-rail right" aria-label="Paylines 6 to 9">
          {PAYLINES.slice(5, 9).map((line) => {
            const isWin = winningLines?.some((w) => w.lineId === line.id);
            const isHover = hoveredPayline === line.id;
            return (
              <button
                key={line.id}
                type="button"
                className={`payline-gem ${isWin ? "is-win" : ""} ${
                  isHover ? "is-hover" : ""
                }`}
                style={{ "--gem-color": line.color }}
                onMouseEnter={() => onHoverPayline(line.id)}
                onMouseLeave={() => onHoverPayline(null)}
                title={`Line ${line.id + 1}: ${line.name}`}
              >
                {line.id + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Winning Breakdown Strip under Cabinet */}
      <div className="win-strip">
        {winningLines && winningLines.length > 0 ? (
          <div className="win-chips-row">
            {winningLines.map((wl) => (
              <span
                key={wl.lineId}
                className="win-chip"
                style={{ "--chip-color": wl.color }}
                onMouseEnter={() => onHoverPayline(wl.lineId)}
                onMouseLeave={() => onHoverPayline(null)}
              >
                <strong>Line {wl.lineId + 1}</strong> · {wl.matchCount}×{" "}
                {SYMBOLS[wl.symbolId]?.name} ({wl.multiplier}×)
              </span>
            ))}
            {lastMultiplier > 0 && (
              <span className="win-chip total">
                Total {lastMultiplier.toFixed(2)}×
              </span>
            )}
          </div>
        ) : (
          <span className="win-strip-hint">
            9 Active Paylines · 3+ Scatters trigger 5–15 Free Spins (2× Multiplier)
          </span>
        )}
      </div>
    </section>
  );
}
