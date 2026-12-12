import { Web3 } from "web3";
import contractArtifact from "../contracts/LostSlot.json";

const CUSTOM_ADDR_STORAGE_KEY = "lost_slot_custom_contract_address";

export function getSavedCustomAddress() {
  try {
    return localStorage.getItem(CUSTOM_ADDR_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function saveCustomAddress(address) {
  try {
    if (!address) {
      localStorage.removeItem(CUSTOM_ADDR_STORAGE_KEY);
    } else {
      localStorage.setItem(CUSTOM_ADDR_STORAGE_KEY, address.trim());
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function resolveContractAddress(chainId) {
  const custom = getSavedCustomAddress();
  if (custom && Web3.utils.isAddress(custom)) {
    return custom;
  }
  const byChain = contractArtifact?.addresses?.[String(chainId)];
  if (byChain && Web3.utils.isAddress(byChain)) {
    return byChain;
  }
  if (
    contractArtifact?.defaultAddress &&
    Web3.utils.isAddress(contractArtifact.defaultAddress)
  ) {
    return contractArtifact.defaultAddress;
  }
  return "";
}

export function hasInjectedWallet() {
  return typeof window !== "undefined" && Boolean(window.ethereum);
}

export function createWeb3Instance() {
  if (!hasInjectedWallet()) {
    throw new Error(
      "No Web3 wallet detected. Install MetaMask or switch to Demo Mode."
    );
  }
  return new Web3(window.ethereum);
}

export async function connectWallet() {
  const web3 = createWeb3Instance();
  const accounts = await window.ethereum.request({
    method: "eth_requestAccounts",
  });
  if (!accounts || accounts.length === 0) {
    throw new Error("Wallet connection rejected or no accounts available.");
  }
  const account = accounts[0];
  const chainId = Number(await web3.eth.getChainId());
  const balanceWei = await web3.eth.getBalance(account);
  const balanceEth = Number(web3.utils.fromWei(balanceWei, "ether"));

  return {
    web3,
    account,
    chainId,
    balanceEth,
  };
}

export async function switchToHardhatLocal() {
  if (!hasInjectedWallet()) {
    throw new Error("MetaMask is not installed.");
  }
  const chainIdHex = "0x7a69"; // 31337
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chainIdHex }],
    });
  } catch (err) {
    if (err.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: chainIdHex,
            chainName: "Hardhat Localhost (Lost Slot)",
            nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
            rpcUrls: ["http://127.0.0.1:8545"],
          },
        ],
      });
    } else {
      throw err;
    }
  }
}

export function getSlotContract(web3, address) {
  if (!address || !Web3.utils.isAddress(address)) {
    throw new Error(
      "Invalid LostSlot contract address. Deploy the contract or paste its address."
    );
  }
  return new web3.eth.Contract(contractArtifact.abi, address);
}

export async function checkContractDeployed(web3, address) {
  if (!address || !Web3.utils.isAddress(address)) return false;
  try {
    const code = await web3.eth.getCode(address);
    return Boolean(code && code !== "0x" && code !== "0x0");
  } catch {
    return false;
  }
}

export async function fetchOnChainState(web3, contractAddress, account) {
  const deployed = await checkContractDeployed(web3, contractAddress);
  if (!deployed) {
    return { deployed: false };
  }

  const contract = getSlotContract(web3, contractAddress);
  const [cfg, playerState, balanceWei] = await Promise.all([
    contract.methods.getGameConfig().call(),
    account
      ? contract.methods.getPlayerState(account).call()
      : Promise.resolve(null),
    account ? web3.eth.getBalance(account) : Promise.resolve("0"),
  ]);

  const toEth = (wei) => Number(web3.utils.fromWei(wei.toString(), "ether"));

  return {
    deployed: true,
    balanceEth: account ? toEth(balanceWei) : 0,
    config: {
      minBet: toEth(cfg._minBet ?? cfg[0]),
      maxBet: toEth(cfg._maxBet ?? cfg[1]),
      jackpotPool: toEth(cfg._jackpotPool ?? cfg[2]),
      houseLiquidity: toEth(cfg._houseLiquidity ?? cfg[3]),
      totalSpins: Number(cfg._totalSpins ?? cfg[4]),
      totalWagered: toEth(cfg._totalWagered ?? cfg[5]),
      totalPaidOut: toEth(cfg._totalPaidOut ?? cfg[6]),
      isPaused: Boolean(cfg._isPaused ?? cfg[7]),
    },
    player: playerState
      ? {
          freeSpinsLeft: Number(playerState.freeSpinsLeft ?? playerState[0]),
          lockedFreeSpinBet: toEth(
            playerState.lockedFreeSpinBet ?? playerState[1]
          ),
          spins: Number(playerState.spins ?? playerState[2]),
          wagered: toEth(playerState.wagered ?? playerState[3]),
          won: toEth(playerState.won ?? playerState[4]),
          pendingPayout: toEth(playerState.pendingPayout ?? playerState[5]),
        }
      : null,
  };
}

function decodeSpinResultEvent(web3, receipt) {
  // Primary path: web3.js v4 automatically decodes named contract events
  const eventObj = receipt?.events?.SpinResult;
  if (eventObj?.returnValues) {
    const rv = eventObj.returnValues;
    return normalizeReturnValues(web3, rv, receipt.transactionHash);
  }

  // Fallback path: manually decode raw logs against ABI
  const abiItem = contractArtifact.abi.find(
    (item) => item.type === "event" && item.name === "SpinResult"
  );
  if (!abiItem || !Array.isArray(receipt?.logs)) {
    throw new Error("SpinResult event not found in transaction receipt.");
  }

  const eventSig = web3.eth.abi.encodeEventSignature(abiItem);
  for (const log of receipt.logs) {
    if (log.topics && log.topics[0] === eventSig) {
      const decoded = web3.eth.abi.decodeLog(
        abiItem.inputs,
        log.data,
        log.topics.slice(1)
      );
      return normalizeReturnValues(web3, decoded, receipt.transactionHash);
    }
  }

  throw new Error("Unable to decode SpinResult event from receipt logs.");
}

function normalizeReturnValues(web3, rv, txHash) {
  const toEth = (wei) => Number(web3.utils.fromWei(wei.toString(), "ether"));
  const rawGrid = rv.grid ?? rv[5];
  const grid = Array.from(rawGrid, (val) => Number(val));

  return {
    spinId: Number(rv.spinId ?? rv[0]),
    player: rv.player ?? rv[1],
    bet: toEth(rv.bet ?? rv[2]),
    payout: toEth(rv.payout ?? rv[3]),
    jackpotWon: toEth(rv.jackpotWon ?? rv[4]),
    grid,
    winningLinesMask: Number(rv.winningLinesMask ?? rv[6]),
    freeSpinsAwarded: Number(rv.freeSpinsAwarded ?? rv[7]),
    isFreeSpin: Boolean(rv.isFreeSpin ?? rv[8]),
    txHash,
  };
}

export async function executeOnChainSpin({
  web3,
  contractAddress,
  account,
  betEth,
  isFreeSpin,
}) {
  const contract = getSlotContract(web3, contractAddress);

  let receipt;
  if (isFreeSpin) {
    receipt = await contract.methods.spinFree().send({ from: account });
  } else {
    const valueWei = web3.utils.toWei(String(betEth), "ether");
    receipt = await contract.methods
      .spin()
      .send({ from: account, value: valueWei });
  }

  return decodeSpinResultEvent(web3, receipt);
}

export async function claimOnChainPendingWinnings({
  web3,
  contractAddress,
  account,
}) {
  const contract = getSlotContract(web3, contractAddress);
  return contract.methods.claimPendingWinnings().send({ from: account });
}

export function formatShortAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
