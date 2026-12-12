import React, { useState, useEffect, useRef, useCallback } from "react";
import TempleBackdrop from "./components/TempleBackdrop";
import HeaderHUD from "./components/HeaderHUD";
import SlotMachine from "./components/SlotMachine";
import ControlDeck from "./components/ControlDeck";
import WinOverlay from "./components/WinOverlay";
import PaytableModal from "./components/PaytableModal";
import HistoryDrawer from "./components/HistoryDrawer";
import SettingsModal from "./components/SettingsModal";
import {
  INITIAL_DEMO_GRID,
  REELS,
  ROWS,
} from "./constants/gameConfig";
import { evaluateGridDetails, runDemoSpin } from "./utils/demoEngine";
import { soundEngine } from "./utils/soundEngine";
import {
  connectWallet,
  createWeb3Instance,
  hasInjectedWallet,
  resolveContractAddress,
  saveCustomAddress,
  fetchOnChainState,
  executeOnChainSpin,
  claimOnChainPendingWinnings,
  switchToHardhatLocal,
} from "./utils/web3Client";

const DEFAULT_DEMO_BALANCE = 5.0;
const DEFAULT_DEMO_JACKPOT = 1.25;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function App() {
  // Mode: "demo" (instant playable mirror) or "web3" (real LostSlot.sol via web3.js)
  const [mode, setMode] = useState("demo");

  // Shared slot visual state
  const [grid, setGrid] = useState(INITIAL_DEMO_GRID);
  const [spinningReels, setSpinningReels] = useState([false, false, false, false, false]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [txPending, setTxPending] = useState(false);
  const [winningCells, setWinningCells] = useState([]);
  const [winningLines, setWinningLines] = useState([]);
  const [hoveredPayline, setHoveredPayline] = useState(null);
  const [lastWinEth, setLastWinEth] = useState(0);
  const [lastMultiplier, setLastMultiplier] = useState(0);
  const [statusText, setStatusText] = useState(
    "AWAITING OFFERING · PRESS SPIN OR SPACEBAR"
  );
  const [toastError, setToastError] = useState("");
  const [celebration, setCelebration] = useState(null);

  // Controls
  const [betEth, setBetEth] = useState(0.01);
  const [turboMode, setTurboMode] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Modals / Drawers
  const [paytableOpen, setPaytableOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Demo state
  const [demoBalance, setDemoBalance] = useState(DEFAULT_DEMO_BALANCE);
  const [demoJackpot, setDemoJackpot] = useState(DEFAULT_DEMO_JACKPOT);
  const [demoFreeSpins, setDemoFreeSpins] = useState(0);
  const [demoLockedBet, setDemoLockedBet] = useState(0);
  const [demoStats, setDemoStats] = useState({ spins: 0, wagered: 0, won: 0 });

  // Web3 state (web3.js v4)
  const web3Ref = useRef(null);
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState(null);
  const [contractAddress, setContractAddress] = useState(() =>
    resolveContractAddress(31337)
  );
  const [contractDeployed, setContractDeployed] = useState(false);
  const [web3Balance, setWeb3Balance] = useState(0);
  const [onChainConfig, setOnChainConfig] = useState(null);
  const [onChainPlayer, setOnChainPlayer] = useState(null);
  const [claimingPending, setClaimingPending] = useState(false);

  // Spin ledger history
  const [history, setHistory] = useState([]);

  // Reel animation interval ref
  const reelTickerRef = useRef(null);
  const spinningReelsRef = useRef([false, false, false, false, false]);
  const isDemo = mode === "demo";

  const activeBalance = isDemo ? demoBalance : web3Balance;
  const activeJackpot = isDemo
    ? demoJackpot
    : onChainConfig?.jackpotPool ?? 0.5;
  const activeFreeSpins = isDemo
    ? demoFreeSpins
    : onChainPlayer?.freeSpinsLeft ?? 0;
  const activeLockedBet = isDemo
    ? demoLockedBet
    : onChainPlayer?.lockedFreeSpinBet ?? 0;
  const activeMinBet = isDemo ? 0.001 : onChainConfig?.minBet ?? 0.001;
  const activeMaxBet = isDemo ? 0.1 : onChainConfig?.maxBet ?? 0.1;
  const unitLabel = isDemo ? "tETH" : "ETH";

  // Clear error toast after 5s
  useEffect(() => {
    if (!toastError) return;
    const t = setTimeout(() => setToastError(""), 5500);
    return () => clearTimeout(t);
  }, [toastError]);

  const syncOnChain = useCallback(
    async (web3Instance, addr, userAccount) => {
      if (!web3Instance || !addr) {
        setContractDeployed(false);
        return;
      }
      try {
        const res = await fetchOnChainState(web3Instance, addr, userAccount);
        setContractDeployed(res.deployed);
        if (res.deployed) {
          setWeb3Balance(res.balanceEth);
          setOnChainConfig(res.config);
          setOnChainPlayer(res.player);
        }
      } catch (err) {
        setContractDeployed(false);
        console.warn("syncOnChain warning:", err);
      }
    },
    []
  );

  // Listen for MetaMask account / network changes
  useEffect(() => {
    if (!hasInjectedWallet()) return;

    const handleAccountsChanged = async (accounts) => {
      if (!accounts || accounts.length === 0) {
        setAccount("");
        setWeb3Balance(0);
        setOnChainPlayer(null);
        return;
      }
      const nextAccount = accounts[0];
      setAccount(nextAccount);
      const web3 = web3Ref.current || createWeb3Instance();
      web3Ref.current = web3;
      const cid = Number(await web3.eth.getChainId());
      setChainId(cid);
      const resolved = resolveContractAddress(cid);
      setContractAddress(resolved);
      await syncOnChain(web3, resolved, nextAccount);
    };

    const handleChainChanged = async () => {
      if (!web3Ref.current) return;
      const cid = Number(await web3Ref.current.eth.getChainId());
      setChainId(cid);
      const resolved = resolveContractAddress(cid);
      setContractAddress(resolved);
      await syncOnChain(web3Ref.current, resolved, account);
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);
    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [account, syncOnChain]);

  const handleConnectWallet = useCallback(async () => {
    soundEngine.playClick();
    try {
      const { web3, account: acc, chainId: cid, balanceEth } =
        await connectWallet();
      web3Ref.current = web3;
      setAccount(acc);
      setChainId(cid);
      setWeb3Balance(balanceEth);
      const resolved = resolveContractAddress(cid);
      setContractAddress(resolved);
      await syncOnChain(web3, resolved, acc);
      setMode("web3");
      setToastError("");
    } catch (err) {
      setToastError(err?.message || "Failed to connect Web3 wallet.");
    }
  }, [syncOnChain]);

  const handleSwitchMode = (nextMode) => {
    soundEngine.playClick();
    setAutoSpin(false);
    setWinningCells([]);
    setWinningLines([]);
    setMode(nextMode);
    if (nextMode === "web3" && !account) {
      handleConnectWallet();
    }
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEngine.setEnabled(next);
    if (next) soundEngine.playClick();
  };

  const handleSaveContractAddress = async (addr) => {
    saveCustomAddress(addr);
    const resolved = addr || resolveContractAddress(chainId || 31337);
    setContractAddress(resolved);
    if (web3Ref.current && account) {
      await syncOnChain(web3Ref.current, resolved, account);
    }
  };

  const handleSwitchHardhat = async () => {
    try {
      await switchToHardhatLocal();
      if (web3Ref.current && account) {
        const cid = Number(await web3Ref.current.eth.getChainId());
        setChainId(cid);
        const resolved = resolveContractAddress(cid);
        setContractAddress(resolved);
        await syncOnChain(web3Ref.current, resolved, account);
      }
    } catch (err) {
      setToastError(err?.message || "Unable to switch MetaMask network.");
    }
  };

  const handleClaimPending = async () => {
    if (!web3Ref.current || !account || !contractAddress) return;
    setClaimingPending(true);
    try {
      await claimOnChainPendingWinnings({
        web3: web3Ref.current,
        contractAddress,
        account,
      });
      await syncOnChain(web3Ref.current, contractAddress, account);
      setStatusText("DEFERRED WINNINGS CLAIMED TO WALLET!");
    } catch (err) {
      setToastError(err?.message || "Claim transaction failed.");
    } finally {
      setClaimingPending(false);
    }
  };

  // Start spinning visual ticker across active columns
  const startReelShuffle = useCallback(() => {
    const allTrue = [true, true, true, true, true];
    spinningReelsRef.current = allTrue;
    setSpinningReels(allTrue);

    if (reelTickerRef.current) clearInterval(reelTickerRef.current);
    reelTickerRef.current = setInterval(() => {
      setGrid((prev) => {
        const next = [...prev];
        for (let col = 0; col < REELS; col++) {
          if (spinningReelsRef.current[col]) {
            for (let row = 0; row < ROWS; row++) {
              next[row * REELS + col] = Math.floor(Math.random() * 8);
            }
          }
        }
        return next;
      });
    }, 68);
  }, []);

  const stopReelsSequentially = useCallback(
    async (finalGrid) => {
      const stepDelay = turboMode ? 105 : 220;
      const initialRoll = turboMode ? 220 : 540;
      await sleep(initialRoll);

      for (let col = 0; col < REELS; col++) {
        spinningReelsRef.current = spinningReelsRef.current.map((s, idx) =>
          idx === col ? false : s
        );
        setSpinningReels([...spinningReelsRef.current]);
        setGrid((prev) => {
          const next = [...prev];
          for (let row = 0; row < ROWS; row++) {
            next[row * REELS + col] = finalGrid[row * REELS + col];
          }
          return next;
        });
        soundEngine.playReelStop(col);
        await sleep(stepDelay);
      }

      if (reelTickerRef.current) {
        clearInterval(reelTickerRef.current);
        reelTickerRef.current = null;
      }
    },
    [turboMode]
  );

  useEffect(() => {
    return () => {
      if (reelTickerRef.current) clearInterval(reelTickerRef.current);
    };
  }, []);

  const triggerOutcomeEffects = useCallback(
    (outcome, betUsed) => {
      setWinningCells(outcome.winningCells);
      setWinningLines(outcome.winningLines);
      setLastWinEth(outcome.payout);
      setLastMultiplier(outcome.totalMultiplier);

      if (outcome.jackpotWon > 0) {
        soundEngine.playJackpot();
        setAutoSpin(false);
        setStatusText("★ PROGRESSIVE TEMPLE JACKPOT CLAIMED! ★");
        setCelebration({
          tier: "jackpot",
          title: "TEMPLE JACKPOT",
          subtitle: "5× Golden Idol WILD on the Sacred Center Line!",
          amountEth: outcome.payout,
          multiplier: outcome.totalMultiplier,
          freeSpinsAwarded: outcome.freeSpinsAwarded,
          isJackpot: true,
        });
      } else if (outcome.freeSpinsAwarded > 0) {
        soundEngine.playScatterTrigger();
        setAutoSpin(false);
        setStatusText(
          `✦ ${outcome.scatterCount}× SCATTERS! +${outcome.freeSpinsAwarded} FREE SPINS UNLOCKED ✦`
        );
        setCelebration({
          tier: "freespins",
          title: "SANCTUARY UNLOCKED",
          subtitle: `${outcome.scatterCount} Lost Temple Scatters awarded Free Spins with 2× line wins!`,
          amountEth: outcome.payout,
          multiplier: outcome.totalMultiplier,
          freeSpinsAwarded: outcome.freeSpinsAwarded,
          isJackpot: false,
        });
      } else if (outcome.totalMultiplier >= 10) {
        soundEngine.playWin(outcome.totalMultiplier);
        setAutoSpin(false);
        setStatusText(
          `MEGA RELIC WIN · +${outcome.payout.toFixed(4)} ${unitLabel}!`
        );
        setCelebration({
          tier: "mega",
          title: "MEGA TREASURE",
          subtitle: "The ancient vault overflows with temple gold!",
          amountEth: outcome.payout,
          multiplier: outcome.totalMultiplier,
          freeSpinsAwarded: 0,
          isJackpot: false,
        });
      } else if (outcome.totalMultiplier >= 4) {
        soundEngine.playWin(outcome.totalMultiplier);
        setStatusText(
          `BIG TEMPLE WIN · +${outcome.payout.toFixed(4)} ${unitLabel} (${outcome.totalMultiplier.toFixed(2)}×)`
        );
        setCelebration({
          tier: "big",
          title: "BIG WIN",
          subtitle: "Ancient relics aligned across the sanctuary!",
          amountEth: outcome.payout,
          multiplier: outcome.totalMultiplier,
          freeSpinsAwarded: 0,
          isJackpot: false,
        });
      } else if (outcome.payout > 0) {
        soundEngine.playWin(outcome.totalMultiplier);
        setStatusText(
          `TREASURE FOUND · +${outcome.payout.toFixed(4)} ${unitLabel} (${outcome.totalMultiplier.toFixed(2)}×)`
        );
      } else {
        setStatusText(
          betUsed > 0
            ? "THE REELS REST SILENT · SPIN AGAIN"
            : "AWAITING OFFERING"
        );
      }
    },
    [unitLabel]
  );

  const handleSpin = useCallback(async () => {
    if (isSpinning || txPending) return;
    setToastError("");
    setCelebration(null);
    setWinningCells([]);
    setWinningLines([]);
    setHoveredPayline(null);

    const usingFreeSpin = activeFreeSpins > 0;
    const wager = usingFreeSpin && activeLockedBet > 0 ? activeLockedBet : betEth;

    if (isDemo) {
      if (!usingFreeSpin && demoBalance < wager) {
        setAutoSpin(false);
        setToastError("Insufficient Demo tETH balance. Click +5 tETH to refill!");
        return;
      }

      setIsSpinning(true);
      soundEngine.playSpinStart();
      setStatusText(
        usingFreeSpin
          ? "SPINNING FREE SANCTUARY REELS (2× BONUS)..."
          : "TURNING THE ANCIENT REELS..."
      );

      if (!usingFreeSpin) {
        setDemoBalance((b) => Number((b - wager).toFixed(6)));
      } else {
        setDemoFreeSpins((fs) => Math.max(0, fs - 1));
      }

      startReelShuffle();

      const result = runDemoSpin({
        bet: wager,
        isFreeSpin: usingFreeSpin,
        currentJackpot: demoJackpot,
      });

      await stopReelsSequentially(result.grid);

      setDemoJackpot(result.nextJackpot);
      if (result.payout > 0) {
        setDemoBalance((b) => Number((b + result.payout).toFixed(6)));
      }
      if (result.freeSpinsAwarded > 0) {
        setDemoFreeSpins((fs) => fs + result.freeSpinsAwarded);
        setDemoLockedBet((prev) => (prev > 0 ? prev : wager));
      } else if (usingFreeSpin && demoFreeSpins - 1 <= 0) {
        setDemoLockedBet(0);
      }

      setDemoStats((s) => ({
        spins: s.spins + 1,
        wagered: s.wagered + (usingFreeSpin ? 0 : wager),
        won: s.won + result.payout,
      }));

      setHistory((prev) => [
        {
          id: `demo-${Date.now()}-${Math.random()}`,
          mode: "demo",
          bet: wager,
          payout: result.payout,
          jackpotWon: result.jackpotWon,
          linesCount: result.winningLines.length,
          freeSpinsAwarded: result.freeSpinsAwarded,
          isFreeSpin: usingFreeSpin,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        },
        ...prev.slice(0, 29),
      ]);

      triggerOutcomeEffects(result, wager);
      setIsSpinning(false);
      return;
    }

    // WEB3 ON-CHAIN MODE
    if (!account || !web3Ref.current) {
      setAutoSpin(false);
      setToastError("Connect your MetaMask wallet first to play on-chain.");
      return;
    }
    if (!contractDeployed || !contractAddress) {
      setAutoSpin(false);
      setSettingsOpen(true);
      setToastError(
        "LostSlot contract is not deployed on this network. Deploy locally or switch to Demo Play."
      );
      return;
    }
    if (onChainConfig?.isPaused) {
      setAutoSpin(false);
      setToastError("Contract is currently paused by owner.");
      return;
    }
    if (!usingFreeSpin && web3Balance < wager) {
      setAutoSpin(false);
      setToastError("Insufficient ETH wallet balance for this wager.");
      return;
    }

    setTxPending(true);
    setIsSpinning(true);
    soundEngine.playSpinStart();
    setStatusText("CONFIRM TRANSACTION IN METAMASK...");
    startReelShuffle();

    try {
      const chainResult = await executeOnChainSpin({
        web3: web3Ref.current,
        contractAddress,
        account,
        betEth: wager,
        isFreeSpin: usingFreeSpin,
      });

      setTxPending(false);
      setStatusText("BLOCK CONFIRMED · DECODING TEMPLE REELS...");

      const evalDetails = evaluateGridDetails(
        chainResult.grid,
        chainResult.isFreeSpin
      );

      await stopReelsSequentially(chainResult.grid);

      const mergedOutcome = {
        ...evalDetails,
        payout: chainResult.payout,
        jackpotWon: chainResult.jackpotWon,
        freeSpinsAwarded: chainResult.freeSpinsAwarded,
      };

      triggerOutcomeEffects(mergedOutcome, chainResult.bet);

      setHistory((prev) => [
        {
          id: `tx-${chainResult.spinId}-${chainResult.txHash}`,
          mode: "web3",
          bet: chainResult.bet,
          payout: chainResult.payout,
          jackpotWon: chainResult.jackpotWon,
          linesCount: evalDetails.winningLines.length,
          freeSpinsAwarded: chainResult.freeSpinsAwarded,
          isFreeSpin: chainResult.isFreeSpin,
          txHash: chainResult.txHash,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        },
        ...prev.slice(0, 29),
      ]);

      await syncOnChain(web3Ref.current, contractAddress, account);
    } catch (err) {
      if (reelTickerRef.current) {
        clearInterval(reelTickerRef.current);
        reelTickerRef.current = null;
      }
      spinningReelsRef.current = [false, false, false, false, false];
      setSpinningReels([false, false, false, false, false]);
      setAutoSpin(false);
      const rawMsg =
        err?.data?.message ||
        err?.cause?.message ||
        err?.message ||
        "On-chain spin transaction reverted or rejected.";
      setToastError(rawMsg.slice(0, 160));
      setStatusText("TRANSACTION CANCELLED · READY TO SPIN");
    } finally {
      setTxPending(false);
      setIsSpinning(false);
    }
  }, [
    isSpinning,
    txPending,
    activeFreeSpins,
    activeLockedBet,
    betEth,
    isDemo,
    demoBalance,
    demoJackpot,
    demoFreeSpins,
    account,
    contractDeployed,
    contractAddress,
    onChainConfig,
    web3Balance,
    startReelShuffle,
    stopReelsSequentially,
    triggerOutcomeEffects,
    syncOnChain,
  ]);

  // Spacebar spin shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.code === "Space" &&
        !paytableOpen &&
        !settingsOpen &&
        !historyOpen &&
        document.activeElement?.tagName !== "INPUT"
      ) {
        e.preventDefault();
        if (celebration) {
          setCelebration(null);
        } else {
          handleSpin();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSpin, paytableOpen, settingsOpen, historyOpen, celebration]);

  // Auto-spin scheduler
  useEffect(() => {
    if (!autoSpin || isSpinning || txPending || celebration) return;
    const delay = turboMode ? 550 : 1200;
    const timer = setTimeout(() => {
      handleSpin();
    }, delay);
    return () => clearTimeout(timer);
  }, [autoSpin, isSpinning, txPending, celebration, turboMode, handleSpin]);

  return (
    <div className="lost-slot-app">
      <TempleBackdrop
        celebrationMode={Boolean(celebration)}
        freeSpinMode={activeFreeSpins > 0}
      />

      <div className="app-shell">
        <HeaderHUD
          mode={mode}
          onSwitchMode={handleSwitchMode}
          jackpotEth={activeJackpot}
          account={account}
          chainId={chainId}
          contractDeployed={contractDeployed}
          onConnectWallet={handleConnectWallet}
          onOpenPaytable={() => {
            soundEngine.playClick();
            setPaytableOpen(true);
          }}
          onToggleHistory={() => {
            soundEngine.playClick();
            setHistoryOpen((v) => !v);
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setSettingsOpen(true);
          }}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          freeSpinsLeft={activeFreeSpins}
          isDemo={isDemo}
        />

        {/* Contextual Notice Bar for Web3 Mode */}
        {!isDemo && (!account || !contractDeployed) && (
          <div className="web3-notice-bar">
            <span>
              {!account
                ? "Connect MetaMask to spin directly against the LostSlot smart contract, or play instantly in Demo Mode."
                : "No LostSlot contract bytecode detected on your active MetaMask network."}
            </span>
            <div className="notice-actions">
              {!account ? (
                <button type="button" onClick={handleConnectWallet}>
                  Connect Wallet
                </button>
              ) : (
                <button type="button" onClick={() => setSettingsOpen(true)}>
                  Configure Contract
                </button>
              )}
              <button
                type="button"
                className="ghost"
                onClick={() => handleSwitchMode("demo")}
              >
                Use Demo Play
              </button>
            </div>
          </div>
        )}

        {toastError && (
          <div className="error-toast" role="alert">
            <span>{toastError}</span>
            <button type="button" onClick={() => setToastError("")}>
              ×
            </button>
          </div>
        )}

        <main className="stage-main">
          <SlotMachine
            grid={grid}
            spinningReels={spinningReels}
            winningCells={winningCells}
            winningLines={winningLines}
            hoveredPayline={hoveredPayline}
            onHoverPayline={setHoveredPayline}
            statusText={statusText}
            freeSpinsLeft={activeFreeSpins}
            isFreeSpinActive={activeFreeSpins > 0}
            lastMultiplier={lastMultiplier}
          />

          <ControlDeck
            balanceEth={activeBalance}
            betEth={betEth}
            minBet={activeMinBet}
            maxBet={activeMaxBet}
            onChangeBet={(val) => {
              soundEngine.playClick();
              setBetEth(val);
            }}
            lastWinEth={lastWinEth}
            freeSpinsLeft={activeFreeSpins}
            lockedFreeSpinBet={activeLockedBet}
            isSpinning={isSpinning}
            txPending={txPending}
            turboMode={turboMode}
            onToggleTurbo={() => {
              soundEngine.playClick();
              setTurboMode((v) => !v);
            }}
            autoSpin={autoSpin}
            onToggleAutoSpin={() => {
              soundEngine.playClick();
              setAutoSpin((v) => !v);
            }}
            onSpin={handleSpin}
            onRefillDemo={() => {
              soundEngine.playWin(2);
              setDemoBalance((b) => Number((b + 5).toFixed(4)));
            }}
            isDemo={isDemo}
            unitLabel={unitLabel}
          />
        </main>

        <footer className="app-footer">
          <span>
            LOST SLOT · Solidity 0.8.24 + ReactJS + web3.js v4 · 5×3 Reels · 9 Paylines
          </span>
          <span>
            {isDemo
              ? "Demo Engine mirrors LostSlot.sol payouts & weights 1:1"
              : `Contract: ${contractAddress || "Not Configured"}`}
          </span>
        </footer>
      </div>

      <WinOverlay
        celebration={celebration}
        unitLabel={unitLabel}
        onClose={() => setCelebration(null)}
      />

      <PaytableModal
        isOpen={paytableOpen}
        onClose={() => setPaytableOpen(false)}
        betEth={betEth}
        unitLabel={unitLabel}
      />

      <HistoryDrawer
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        history={history}
        isDemo={isDemo}
        unitLabel={unitLabel}
        onChainStats={onChainConfig}
        playerStats={isDemo ? demoStats : onChainPlayer}
        contractAddress={isDemo ? "" : contractAddress}
        onClaimPending={handleClaimPending}
        claimingPending={claimingPending}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        account={account}
        chainId={chainId}
        contractAddress={contractAddress}
        contractDeployed={contractDeployed}
        onSaveContractAddress={handleSaveContractAddress}
        onSwitchHardhat={handleSwitchHardhat}
        onRefreshChain={() =>
          syncOnChain(web3Ref.current, contractAddress, account)
        }
        onConnectWallet={handleConnectWallet}
      />
    </div>
  );
}
