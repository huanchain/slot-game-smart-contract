import React, { useState, useEffect } from "react";
import { X, Link2, CheckCircle2, AlertTriangle, RefreshCw, Terminal } from "lucide-react";
import { NETWORK_NAMES } from "../constants/gameConfig";

export default function SettingsModal({
  isOpen,
  onClose,
  account,
  chainId,
  contractAddress,
  contractDeployed,
  onSaveContractAddress,
  onSwitchHardhat,
  onRefreshChain,
  onConnectWallet,
}) {
  const [addressInput, setAddressInput] = useState(contractAddress || "");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setAddressInput(contractAddress || "");
  }, [contractAddress, isOpen]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    onSaveContractAddress(addressInput.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="temple-modal settings-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>WEB3 CONTRACT &amp; NETWORK</h2>
            <p>Connect MetaMask to your local Hardhat node or EVM testnet</p>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* Wallet & Network Status */}
          <div className="settings-status-card">
            <div className="settings-row">
              <span>Wallet Status</span>
              {account ? (
                <strong className="text-emerald">{account}</strong>
              ) : (
                <button
                  type="button"
                  className="mini-action-btn"
                  onClick={onConnectWallet}
                >
                  Connect MetaMask
                </button>
              )}
            </div>
            <div className="settings-row">
              <span>Active Network</span>
              <strong>
                {chainId
                  ? `${NETWORK_NAMES[chainId] || "Custom"} (Chain ID ${chainId})`
                  : "Not Connected"}
              </strong>
            </div>
            <div className="settings-row">
              <span>Contract Status</span>
              {contractDeployed ? (
                <span className="status-badge ok">
                  <CheckCircle2 size={14} /> Verified Bytecode Found
                </span>
              ) : (
                <span className="status-badge warn">
                  <AlertTriangle size={14} /> Not Deployed on Current Chain
                </span>
              )}
            </div>
          </div>

          {/* Contract Address Override Form */}
          <form className="settings-form" onSubmit={handleSave}>
            <label htmlFor="contractAddressInput">
              <Link2 size={14} /> LostSlot Smart Contract Address
            </label>
            <div className="address-input-row">
              <input
                id="contractAddressInput"
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="0x5FbDB2315678afecb367f032d93F642f64180aa3"
                spellCheck={false}
              />
              <button type="submit" className="save-addr-btn">
                {savedNotice ? "Saved!" : "Apply"}
              </button>
            </div>
            <p className="field-hint">
              Leave default for Hardhat localhost, or paste a deployed Sepolia / EVM
              contract address.
            </p>
          </form>

          {/* Quick Actions */}
          <div className="settings-quick-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={onSwitchHardhat}
            >
              Switch MetaMask to Hardhat (31337)
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={onRefreshChain}
            >
              <RefreshCw size={14} /> Refresh On-Chain State
            </button>
          </div>

          {/* Local Quickstart Commands */}
          <div className="quickstart-box">
            <div className="quickstart-title">
              <Terminal size={14} /> Local Smart Contract Quickstart
            </div>
            <pre>{`# 1. Start local Hardhat EVM node
npm run node

# 2. Deploy LostSlot + fund 10 ETH treasury & 0.5 ETH jackpot
npm run deploy:local

# 3. Import a Hardhat test private key into MetaMask and spin!`}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
