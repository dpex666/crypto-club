// lib/constants.ts

import { sepolia, baseSepolia, base } from "wagmi/chains";

/**
 * ─────────────────────────────────────────────
 * ACTIVE CHAIN SWITCH
 * Change this ONE value only
 * ─────────────────────────────────────────────
 *
 * "sepolia"      → local testing (NO real money)
 * "baseSepolia"  → realistic L2 test
 * "base"         → PRODUCTION (real money)
 */
export const CHAIN: "sepolia" | "baseSepolia" | "base" = "sepolia";

/**
 * ─────────────────────────────────────────────
 * CHAIN METADATA
 * ─────────────────────────────────────────────
 */
export const CHAIN_CONFIG = {
  sepolia: {
    chain: sepolia,
    label: "Sepolia Testnet",
    isTestnet: true,
  },
  baseSepolia: {
    chain: baseSepolia,
    label: "Base Sepolia",
    isTestnet: true,
  },
  base: {
    chain: base,
    label: "Base Mainnet",
    isTestnet: false,
  },
} as const;

export const ACTIVE_CHAIN = CHAIN_CONFIG[CHAIN];

/**
 * ─────────────────────────────────────────────
 * CONTRACT ADDRESSES (PER CHAIN)
 * ─────────────────────────────────────────────
 *
 * ⚠️ Be VERY explicit here.
 * Never reuse testnet addresses on mainnet.
 */
export const CONTRACTS_BY_CHAIN = {
  sepolia: {
    clubMembership: "0xAb67cB03175Ea4D00853E88Fabf94c4E6aB26f35",
    usdc: "0x036cbd53842c5426634e7929541ec2318c6f9e70", // Sepolia USDC
  },

  baseSepolia: {
    clubMembership: "0x0000000000000000000000000000000000000000", // TODO deploy
    usdc: "0x0000000000000000000000000000000000000000", // Base Sepolia USDC
  },

  base: {
    clubMembership: "0x0000000000000000000000000000000000000000", // TODO deploy
    usdc: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", // Base USDC (real)
  },
} as const;

/**
 * Export active contracts automatically
 */
export const CONTRACTS = CONTRACTS_BY_CHAIN[CHAIN];

/**
 * ─────────────────────────────────────────────
 * MEMBERSHIP FEE
 * ─────────────────────────────────────────────
 *
 * Always store USDC fees in base units (6 decimals)
 * This keeps pricing stable across ETH volatility.
 */
export const MONTHLY_FEE_USDC = BigInt(5_000_000); // 5.000000 USDC

