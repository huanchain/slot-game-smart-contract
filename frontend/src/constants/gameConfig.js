export const REELS = 5;
export const ROWS = 3;
export const GRID_SIZE = 15;

export const SYMBOL_WILD = 6;
export const SYMBOL_SCATTER = 7;

export const SYMBOLS = [
  {
    id: 0,
    key: "RUNE",
    name: "Stone Rune",
    tier: "COMMON",
    accent: "#94a3b8",
    glow: "rgba(148, 163, 184, 0.45)",
    weight: 24,
    payouts: { 3: 0.4, 4: 1.2, 5: 3.5 },
    description: "Ancient obsidian glyph carved by the lost civilization.",
  },
  {
    id: 1,
    key: "COIN",
    name: "Sun Coin",
    tier: "COMMON",
    accent: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.45)",
    weight: 21,
    payouts: { 3: 0.55, 4: 1.5, 5: 5.0 },
    description: "Forged gold medallion bearing the temple solar crest.",
  },
  {
    id: 2,
    key: "SAPPHIRE",
    name: "Temple Sapphire",
    tier: "RARE",
    accent: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.55)",
    weight: 16,
    payouts: { 3: 0.85, 4: 2.3, 5: 7.0 },
    description: "Luminous sky-stone harvested from the sunken vault.",
  },
  {
    id: 3,
    key: "CHALICE",
    name: "Ruby Chalice",
    tier: "RARE",
    accent: "#fb7185",
    glow: "rgba(251, 113, 133, 0.55)",
    weight: 13,
    payouts: { 3: 1.25, 4: 3.5, 5: 11.0 },
    description: "Ceremonial goblet encrusted with crimson fire rubies.",
  },
  {
    id: 4,
    key: "COMPASS",
    name: "Golden Compass",
    tier: "EPIC",
    accent: "#fbbf24",
    glow: "rgba(251, 191, 36, 0.65)",
    weight: 10,
    payouts: { 3: 2.0, 4: 5.5, 5: 17.0 },
    description: "Relic astrolabe pointing toward the buried sanctuary.",
  },
  {
    id: 5,
    key: "SCARAB",
    name: "Emerald Scarab",
    tier: "EPIC",
    accent: "#34d399",
    glow: "rgba(52, 211, 153, 0.7)",
    weight: 7,
    payouts: { 3: 3.0, 4: 9.0, 5: 28.0 },
    description: "Sacred jade guardian beetle radiating temple energy.",
  },
  {
    id: 6,
    key: "WILD",
    name: "Golden Idol",
    tier: "WILD",
    accent: "#fde047",
    glow: "rgba(253, 224, 71, 0.85)",
    weight: 5,
    payouts: { 3: 4.5, 4: 14.0, 5: 50.0 },
    description:
      "Substitutes for all symbols except Scatter. 5 on Center Line wins the Progressive Jackpot!",
  },
  {
    id: 7,
    key: "SCATTER",
    name: "Lost Temple",
    tier: "SCATTER",
    accent: "#2dd4bf",
    glow: "rgba(45, 212, 191, 0.85)",
    weight: 4,
    payouts: { 3: 2.0, 4: 8.0, 5: 25.0 },
    description:
      "Pays anywhere on the reels! 3, 4, or 5 Scatters trigger 5, 10, or 15 Free Spins with 2x Line Wins.",
  },
];

// Mirrors LostSlot.sol _paylines[0..8]
export const PAYLINES = [
  { id: 0, name: "Center Jackpot", rows: [1, 1, 1, 1, 1], color: "#fde047" },
  { id: 1, name: "Upper Crown", rows: [0, 0, 0, 0, 0], color: "#34d399" },
  { id: 2, name: "Lower Crypt", rows: [2, 2, 2, 2, 2], color: "#38bdf8" },
  { id: 3, name: "Temple V", rows: [0, 1, 2, 1, 0], color: "#fb7185" },
  { id: 4, name: "Pyramid Peak", rows: [2, 1, 0, 1, 2], color: "#c084fc" },
  { id: 5, name: "Steps Down", rows: [0, 0, 1, 2, 2], color: "#fb923c" },
  { id: 6, name: "Steps Up", rows: [2, 2, 1, 0, 0], color: "#2dd4bf" },
  { id: 7, name: "Golden Arch", rows: [1, 0, 0, 0, 1], color: "#facc15" },
  { id: 8, name: "Sunken Basin", rows: [1, 2, 2, 2, 1], color: "#f472b6" },
];

export const BET_PRESETS = [0.001, 0.005, 0.01, 0.025, 0.05, 0.1];

export const FREE_SPINS_BY_SCATTER = {
  3: 5,
  4: 10,
  5: 15,
};

export const INITIAL_DEMO_GRID = [
  4, 2, 6, 3, 5,
  5, 6, 7, 6, 4,
  1, 3, 2, 5, 0,
];

export const NETWORK_NAMES = {
  31337: "Hardhat Local",
  1337: "Localhost 8545",
  11155111: "Sepolia Testnet",
  1: "Ethereum Mainnet",
  137: "Polygon",
  80002: "Polygon Amoy",
  84532: "Base Sepolia",
};
