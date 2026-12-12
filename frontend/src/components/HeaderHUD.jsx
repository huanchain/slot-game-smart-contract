import React from "react";
import {
  Volume2,
  VolumeX,
  BookOpen,
  Wallet,
  Sparkles,
  ShieldCheck,
  History,
  Settings2,
} from "lucide-react";
import { NETWORK_NAMES } from "../constants/gameConfig";
import { formatShortAddress } from "../utils/web3Client";

export default function HeaderHUD({
  mode,
  onSwitchMode,
  jackpotEth,
  account,
  chainId,
  contractDeployed,
  onConnectWallet,
  onOpenPaytable,
  onToggleHistory,
  onOpenSettings,
  soundEnabled,
  onToggleSound,
  freeSpinsLeft,
  isDemo,
}) {
  const networkLabel = chainId
    ? NETWORK_NAMES[chainId] || `Chain #${chainId}`
    : "No Network";

  return (
    <header className="header-hud">
      {/* Left: Brand Logo & Mode Pill */}
      <div className="hud-brand-group">
        <div className="brand-emblem">
          <div className="brand-crown-gem" />
          <div className="brand-text">
            <h1 className="brand-title">LOST SLOT</h1>
            <span className="brand-subtitle">SANCTUARY OF THE SUNKEN IDOL</span>
          </div>
        </div>

        <div className="mode-toggle" role="tablist" aria-label="Game Mode">
          <button
            type="button"
            className={`mode-btn ${mode === "demo" ? "is-active" : ""}`}
            onClick={() => onSwitchMode("demo")}
          >
            <Sparkles size={14} />
            <span>Demo Play</span>
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === "web3" ? "is-active" : ""}`}
            onClick={() => onSwitchMode("web3")}
          >
            <ShieldCheck size={14} />
            <span>Web3 On-Chain</span>
          </button>
        </div>
      </div>

      {/* Center: Progressive Temple Jackpot Meter */}
      <div className={`jackpot-banner ${freeSpinsLeft > 0 ? "is-freespin" : ""}`}>
        <div className="jackpot-label">
          <span className="jackpot-dot" />
          <span>PROGRESSIVE TEMPLE JACKPOT</span>
          <span className="jackpot-dot" />
        </div>
        <div className="jackpot-value">
          <span className="jackpot-amount">{Number(jackpotEth).toFixed(4)}</span>
          <span className="jackpot-unit">{isDemo ? "tETH" : "ETH"}</span>
        </div>
        <div className="jackpot-hint">5× GOLDEN IDOL WILD ON CENTER LINE</div>
      </div>

      {/* Right: Wallet & Utility Actions */}
      <div className="hud-actions">
        <button
          type="button"
          className="icon-pill"
          onClick={onOpenPaytable}
          title="Paytable & Rules"
        >
          <BookOpen size={17} />
          <span className="hide-sm">Paytable</span>
        </button>

        <button
          type="button"
          className="icon-pill"
          onClick={onToggleHistory}
          title="Spin History & Contract Stats"
        >
          <History size={17} />
          <span className="hide-sm">Ledger</span>
        </button>

        <button
          type="button"
          className="icon-pill icon-only"
          onClick={onOpenSettings}
          title="Web3 Contract & Network Settings"
        >
          <Settings2 size={17} />
        </button>

        <button
          type="button"
          className="icon-pill icon-only"
          onClick={onToggleSound}
          title={soundEnabled ? "Mute Audio" : "Enable Audio"}
        >
          {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
        </button>

        {account ? (
          <button
            type="button"
            className={`wallet-pill ${contractDeployed ? "is-ready" : "is-warn"}`}
            onClick={onOpenSettings}
            title={`Connected: ${account} (${networkLabel})`}
          >
            <span className="wallet-status-dot" />
            <div className="wallet-pill-info">
              <span className="wallet-addr">{formatShortAddress(account)}</span>
              <span className="wallet-net">{networkLabel}</span>
            </div>
          </button>
        ) : (
          <button
            type="button"
            className="connect-wallet-btn"
            onClick={onConnectWallet}
          >
            <Wallet size={16} />
            <span>Connect Web3</span>
          </button>
        )}
      </div>
    </header>
  );
}
