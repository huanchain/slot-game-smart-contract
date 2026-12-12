import React from "react";
import { Minus, Plus, Zap, Repeat, RotateCw, Coins } from "lucide-react";
import { BET_PRESETS } from "../constants/gameConfig";

export default function ControlDeck({
  balanceEth,
  betEth,
  minBet,
  maxBet,
  onChangeBet,
  lastWinEth,
  freeSpinsLeft,
  lockedFreeSpinBet,
  isSpinning,
  txPending,
  turboMode,
  onToggleTurbo,
  autoSpin,
  onToggleAutoSpin,
  onSpin,
  onRefillDemo,
  isDemo,
  unitLabel,
}) {
  const currentIdx = BET_PRESETS.findIndex(
    (p) => Math.abs(p - betEth) < 0.00001
  );

  const handleStep = (dir) => {
    if (isSpinning || freeSpinsLeft > 0) return;
    const validPresets = BET_PRESETS.filter(
      (b) => b >= minBet - 1e-9 && b <= maxBet + 1e-9
    );
    if (validPresets.length === 0) return;
    const idx = validPresets.findIndex((p) => Math.abs(p - betEth) < 0.00001);
    if (idx === -1) {
      onChangeBet(validPresets[0]);
      return;
    }
    const nextIdx = Math.min(
      validPresets.length - 1,
      Math.max(0, idx + dir)
    );
    onChangeBet(validPresets[nextIdx]);
  };

  const handleMaxBet = () => {
    if (isSpinning || freeSpinsLeft > 0) return;
    const validPresets = BET_PRESETS.filter(
      (b) => b >= minBet - 1e-9 && b <= maxBet + 1e-9
    );
    if (validPresets.length > 0) {
      onChangeBet(validPresets[validPresets.length - 1]);
    } else {
      onChangeBet(maxBet);
    }
  };

  const displayBet =
    freeSpinsLeft > 0 && lockedFreeSpinBet > 0 ? lockedFreeSpinBet : betEth;

  return (
    <section className="control-deck">
      {/* Left Stat Panel: Balance */}
      <div className="deck-stat-card">
        <div className="stat-header">
          <span>BALANCE</span>
          {isDemo && balanceEth < 0.2 && (
            <button
              type="button"
              className="refill-mini-btn"
              onClick={onRefillDemo}
            >
              <Coins size={12} /> +5 tETH
            </button>
          )}
        </div>
        <div className="stat-value">
          {Number(balanceEth).toFixed(4)} <small>{unitLabel}</small>
        </div>
      </div>

      {/* Bet Selector Console */}
      <div className="deck-bet-console">
        <div className="bet-label-row">
          <span>{freeSpinsLeft > 0 ? "LOCKED FREE BET" : "WAGER PER SPIN"}</span>
          <button
            type="button"
            className="max-bet-link"
            onClick={handleMaxBet}
            disabled={isSpinning || freeSpinsLeft > 0}
          >
            MAX
          </button>
        </div>

        <div className="bet-stepper">
          <button
            type="button"
            className="step-btn"
            onClick={() => handleStep(-1)}
            disabled={isSpinning || freeSpinsLeft > 0 || currentIdx === 0}
            aria-label="Decrease Bet"
          >
            <Minus size={16} />
          </button>

          <div className="bet-readout">
            <span>{Number(displayBet).toFixed(3)}</span>
            <small>{unitLabel}</small>
          </div>

          <button
            type="button"
            className="step-btn"
            onClick={() => handleStep(1)}
            disabled={
              isSpinning ||
              freeSpinsLeft > 0 ||
              currentIdx === BET_PRESETS.length - 1
            }
            aria-label="Increase Bet"
          >
            <Plus size={16} />
          </button>
        </div>

        <div className="bet-presets-row">
          {BET_PRESETS.map((preset) => {
            const disabled =
              isSpinning ||
              freeSpinsLeft > 0 ||
              preset < minBet - 1e-9 ||
              preset > maxBet + 1e-9;
            return (
              <button
                key={preset}
                type="button"
                className={`preset-chip ${
                  Math.abs(displayBet - preset) < 0.00001 ? "is-selected" : ""
                }`}
                disabled={disabled}
                onClick={() => onChangeBet(preset)}
              >
                {preset}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center Grand Spin Orb + Turbo & Auto */}
      <div className="deck-spin-cluster">
        <button
          type="button"
          className={`aux-toggle-btn ${turboMode ? "is-active" : ""}`}
          onClick={onToggleTurbo}
          title="Turbo Spin Speed"
        >
          <Zap size={16} />
          <span>TURBO</span>
        </button>

        <button
          type="button"
          className={`spin-orb-btn ${isSpinning ? "is-spinning" : ""} ${
            freeSpinsLeft > 0 ? "is-freespin" : ""
          }`}
          onClick={onSpin}
          disabled={isSpinning || txPending}
        >
          <span className="spin-orb-ring" />
          <span className="spin-orb-core">
            <RotateCw
              size={26}
              className={isSpinning || txPending ? "icon-spin" : ""}
            />
            <span className="spin-orb-text">
              {txPending
                ? "SIGN TX"
                : isSpinning
                ? "SPINNING"
                : freeSpinsLeft > 0
                ? `FREE (${freeSpinsLeft})`
                : "SPIN"}
            </span>
          </span>
        </button>

        <button
          type="button"
          className={`aux-toggle-btn ${autoSpin ? "is-active" : ""}`}
          onClick={onToggleAutoSpin}
          title="Toggle Auto-Spin"
        >
          <Repeat size={16} />
          <span>AUTO</span>
        </button>
      </div>

      {/* Right Stat Panel: Last Win */}
      <div className={`deck-stat-card win-card ${lastWinEth > 0 ? "has-win" : ""}`}>
        <div className="stat-header">
          <span>LAST WIN</span>
        </div>
        <div className="stat-value win-value">
          {lastWinEth > 0 ? `+${Number(lastWinEth).toFixed(4)}` : "0.0000"}{" "}
          <small>{unitLabel}</small>
        </div>
      </div>
    </section>
  );
}
