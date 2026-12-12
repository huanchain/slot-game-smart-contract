import React from "react";
import { Trophy, Sparkles, X } from "lucide-react";

export default function WinOverlay({ celebration, unitLabel, onClose }) {
  if (!celebration) return null;

  const { tier, title, subtitle, amountEth, multiplier, freeSpinsAwarded, isJackpot } =
    celebration;

  return (
    <div
      className="modal-backdrop win-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className={`win-overlay-card tier-${tier} ${isJackpot ? "is-jackpot" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="win-close-btn"
          onClick={onClose}
          aria-label="Close win banner"
        >
          <X size={18} />
        </button>

        <div className="win-sunburst" aria-hidden="true" />

        <div className="win-badge-icon">
          {isJackpot ? <Trophy size={42} /> : <Sparkles size={40} />}
        </div>

        <h2 className="win-title">{title}</h2>
        {subtitle && <p className="win-subtitle">{subtitle}</p>}

        {amountEth > 0 && (
          <div className="win-amount-box">
            <span className="win-amount-number">+{Number(amountEth).toFixed(4)}</span>
            <span className="win-amount-unit">{unitLabel}</span>
          </div>
        )}

        <div className="win-meta-pills">
          {multiplier > 0 && (
            <span className="win-meta-pill">{Number(multiplier).toFixed(2)}× BET</span>
          )}
          {freeSpinsAwarded > 0 && (
            <span className="win-meta-pill freespin">
              +{freeSpinsAwarded} FREE SPINS (2× WINS)
            </span>
          )}
        </div>

        <button type="button" className="win-collect-btn" onClick={onClose}>
          COLLECT TREASURE
        </button>
      </div>
    </div>
  );
}
