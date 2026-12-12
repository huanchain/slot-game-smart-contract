import React from "react";
import { X, Trophy, Sparkles, Shield } from "lucide-react";
import SlotSymbol from "./SlotSymbols";
import { PAYLINES, SYMBOLS } from "../constants/gameConfig";

export default function PaytableModal({ isOpen, onClose, betEth, unitLabel }) {
  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="temple-modal paytable-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>TEMPLE PAYTABLE &amp; RULES</h2>
            <p>
              Payouts scale dynamically with your current wager (
              <strong>
                {Number(betEth).toFixed(3)} {unitLabel}
              </strong>
              )
            </p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close paytable"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Special Mechanics Summary */}
          <div className="rules-highlights">
            <div className="rule-highlight-card gold">
              <Trophy size={20} />
              <div>
                <h4>Progressive Temple Jackpot</h4>
                <p>
                  5% of every paid spin feeds the on-chain Jackpot Pool. Land{" "}
                  <strong>5× Golden Idol WILD on Center Line (Line 1)</strong>{" "}
                  to claim the entire pool on top of the 50× line prize!
                </p>
              </div>
            </div>
            <div className="rule-highlight-card emerald">
              <Sparkles size={20} />
              <div>
                <h4>Lost Temple Free Spins (2× Multiplier)</h4>
                <p>
                  Land <strong>3, 4, or 5 Lost Temple SCATTERs</strong> anywhere
                  on the 5×3 grid to win instant payouts plus{" "}
                  <strong>5, 10, or 15 Free Spins</strong> with{" "}
                  <strong>2× all payline wins</strong>.
                </p>
              </div>
            </div>
            <div className="rule-highlight-card slate">
              <Shield size={20} />
              <div>
                <h4>Smart Contract Solvency &amp; Rules</h4>
                <p>
                  All 9 paylines pay left-to-right on 3, 4, or 5 matching
                  symbols. WILD automatically chooses the highest-paying
                  substitution on every payline.
                </p>
              </div>
            </div>
          </div>

          {/* 8 Symbol Cards */}
          <h3 className="modal-section-title">RELIC PAYOUTS</h3>
          <div className="paytable-symbols-grid">
            {[...SYMBOLS].reverse().map((sym) => (
              <div
                key={sym.id}
                className={`paytable-symbol-card tier-${sym.tier.toLowerCase()}`}
              >
                <div className="pt-sym-art">
                  <SlotSymbol symbolId={sym.id} size={74} />
                </div>
                <div className="pt-sym-info">
                  <div className="pt-sym-title-row">
                    <h4>{sym.name}</h4>
                    <span className={`tier-badge ${sym.tier.toLowerCase()}`}>
                      {sym.tier}
                    </span>
                  </div>
                  <p className="pt-sym-desc">{sym.description}</p>
                  <div className="pt-payout-rows">
                    {[5, 4, 3].map((cnt) => (
                      <div key={cnt} className="pt-payout-line">
                        <span className="pt-cnt">{cnt}×</span>
                        <span className="pt-mult">{sym.payouts[cnt]}×</span>
                        <span className="pt-eth">
                          {(betEth * sym.payouts[cnt]).toFixed(4)} {unitLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 9 Paylines Visual Map */}
          <h3 className="modal-section-title">9 ACTIVE PAYLINES</h3>
          <div className="paylines-grid-map">
            {PAYLINES.map((line) => (
              <div key={line.id} className="mini-payline-card">
                <div className="mini-payline-head">
                  <span
                    className="mini-line-dot"
                    style={{ background: line.color }}
                  />
                  <span>
                    Line {line.id + 1} — {line.name}
                  </span>
                </div>
                <div className="mini-matrix">
                  {[0, 1, 2].map((r) =>
                    [0, 1, 2, 3, 4].map((c) => {
                      const active = line.rows[c] === r;
                      return (
                        <span
                          key={`${r}-${c}`}
                          className={`mini-cell ${active ? "is-lit" : ""}`}
                          style={active ? { background: line.color } : undefined}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
