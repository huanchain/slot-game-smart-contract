import React from "react";
import { X, ExternalLink, Coins, Activity, ShieldCheck } from "lucide-react";
import { formatShortAddress } from "../utils/web3Client";

export default function HistoryDrawer({
  isOpen,
  onClose,
  history,
  isDemo,
  unitLabel,
  onChainStats,
  playerStats,
  contractAddress,
  onClaimPending,
  claimingPending,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <aside className="history-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <h3>TEMPLE LEDGER</h3>
            <span>{isDemo ? "Demo Session Activity" : "On-Chain Verified Spins"}</span>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close ledger"
          >
            <X size={18} />
          </button>
        </div>

        {/* Treasury & Player Stats */}
        <div className="ledger-stats-box">
          <div className="ledger-stat-row">
            <span>
              <ShieldCheck size={14} /> Contract
            </span>
            <strong>
              {contractAddress ? formatShortAddress(contractAddress) : "Demo Engine"}
            </strong>
          </div>

          {!isDemo && onChainStats && (
            <>
              <div className="ledger-stat-row">
                <span>House Treasury</span>
                <strong>{onChainStats.houseLiquidity.toFixed(4)} ETH</strong>
              </div>
              <div className="ledger-stat-row">
                <span>Total Contract Spins</span>
                <strong>{onChainStats.totalSpins}</strong>
              </div>
              <div className="ledger-stat-row">
                <span>Total Paid Out</span>
                <strong>{onChainStats.totalPaidOut.toFixed(4)} ETH</strong>
              </div>
            </>
          )}

          {playerStats && (
            <>
              <div className="ledger-divider" />
              <div className="ledger-stat-row">
                <span>Your Spins</span>
                <strong>{playerStats.spins}</strong>
              </div>
              <div className="ledger-stat-row">
                <span>Your Total Wagered</span>
                <strong>
                  {Number(playerStats.wagered).toFixed(4)} {unitLabel}
                </strong>
              </div>
              <div className="ledger-stat-row">
                <span>Your Total Won</span>
                <strong className="text-gold">
                  {Number(playerStats.won).toFixed(4)} {unitLabel}
                </strong>
              </div>
            </>
          )}

          {!isDemo && playerStats?.pendingPayout > 0 && (
            <button
              type="button"
              className="claim-pending-btn"
              onClick={onClaimPending}
              disabled={claimingPending}
            >
              <Coins size={15} />
              <span>
                {claimingPending
                  ? "Claiming..."
                  : `Claim Deferred ${playerStats.pendingPayout.toFixed(4)} ETH`}
              </span>
            </button>
          )}
        </div>

        {/* Recent Spins Feed */}
        <div className="ledger-feed-header">
          <Activity size={14} />
          <span>RECENT SPINS ({history.length})</span>
        </div>

        <div className="ledger-feed">
          {history.length === 0 ? (
            <div className="ledger-empty">
              Spin the ancient reels to record your discoveries here.
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className={`ledger-item ${item.payout > 0 ? "is-win" : ""}`}
              >
                <div className="ledger-item-top">
                  <span className="ledger-tag">
                    {item.isFreeSpin ? "FREE SPIN" : item.mode === "web3" ? "ON-CHAIN" : "DEMO"}
                    {item.jackpotWon > 0 ? " · JACKPOT" : ""}
                  </span>
                  <span className="ledger-time">{item.timestamp}</span>
                </div>

                <div className="ledger-item-mid">
                  <span>
                    Bet: <strong>{Number(item.bet).toFixed(3)} {unitLabel}</strong>
                  </span>
                  <span className={item.payout > 0 ? "ledger-payout win" : "ledger-payout"}>
                    {item.payout > 0
                      ? `+${Number(item.payout).toFixed(4)} ${unitLabel}`
                      : "0.0000"}
                  </span>
                </div>

                <div className="ledger-item-bot">
                  <span>
                    {item.linesCount > 0
                      ? `${item.linesCount} payline${item.linesCount > 1 ? "s" : ""}`
                      : "No paylines"}
                    {item.freeSpinsAwarded > 0
                      ? ` · +${item.freeSpinsAwarded} Free Spins`
                      : ""}
                  </span>
                  {item.txHash && (
                    <span className="tx-hash-pill" title={item.txHash}>
                      {item.txHash.slice(0, 8)}… <ExternalLink size={11} />
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
