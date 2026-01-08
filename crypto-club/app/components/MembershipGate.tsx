"use client";

import * as React from "react";
import { useAccount, useChainId, useSwitchChain } from "wagmi";
import {
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { formatUnits } from "viem";
import { CONTRACTS, MONTHLY_FEE_USDC } from "@/lib/constants";
import { clubMembershipAbi, erc20Abi } from "@/lib/abis";
import { sepolia } from "wagmi/chains";
import MemberDashboard from "./MemberDashboard";
import { ConnectButton } from "@rainbow-me/rainbowkit";

// utils
function short(addr?: string) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

const TARGET_CHAIN_ID = sepolia.id;

export default function MembershipGate() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const wrongNetwork = isConnected && chainId !== TARGET_CHAIN_ID;
const ALLOW_BYPASS_WITHOUT_WALLET = false;


  // IMPORTANT: turn this off for real membership testing
  const DEV_BYPASS = true;

  const { switchChain, isPending: isSwitching } = useSwitchChain();

  // ─── READS ──────────────────────────────────────

  const { data: paused } = useReadContract({
    abi: clubMembershipAbi,
    address: CONTRACTS.clubMembership as `0x${string}`,
    functionName: "paused",
    query: { enabled: !!address },
  });

  const {
    data: isMember,
    refetch: refetchIsMember,
    isLoading: isMemberLoading,
  } = useReadContract({
    abi: clubMembershipAbi,
    address: CONTRACTS.clubMembership as `0x${string}`,
    functionName: "isMember",
    args: [address as `0x${string}`],
    query: { enabled: !!address && !wrongNetwork },
  });

  const { data: poolUSDC } = useReadContract({
  abi: clubMembershipAbi,
  address: CONTRACTS.clubMembership as `0x${string}`,
  functionName: "contractBalance",
  query: { enabled: !!address && !wrongNetwork },
});


  const { data: usdcDecimals } = useReadContract({
    abi: erc20Abi,
    address: CONTRACTS.usdc as `0x${string}`,
    functionName: "decimals",
    query: { enabled: !!address && !wrongNetwork },
  });

  const decimals = usdcDecimals ?? 6;

  const { data: usdcBal, refetch: refetchBal } = useReadContract({
    abi: erc20Abi,
    address: CONTRACTS.usdc as `0x${string}`,
    functionName: "balanceOf",
    args: [address as `0x${string}`],
    query: { enabled: !!address && !wrongNetwork },
  });

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    abi: erc20Abi,
    address: CONTRACTS.usdc as `0x${string}`,
    functionName: "allowance",
    args: [address as `0x${string}`, CONTRACTS.clubMembership as `0x${string}`],
    query: { enabled: !!address && !wrongNetwork },
  });

  const needsApproval = (allowance ?? 0n) < MONTHLY_FEE_USDC;
  const hasEnoughUSDC = (usdcBal ?? 0n) >= MONTHLY_FEE_USDC;

  // ─── WRITE ──────────────────────────────────────

  const {
    writeContract,
    data: txHash,
    isPending: isWriting,
    error: writeError,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } =
    useWaitForTransactionReceipt({ hash: txHash });

  const [status, setStatus] = React.useState("");

  React.useEffect(() => {
    if (isSuccess) {
      refetchIsMember();
      refetchBal();
      refetchAllowance();
      setStatus("✅ Transaction confirmed");
    }
  }, [isSuccess, refetchIsMember, refetchBal, refetchAllowance]);

  const onApprove = () => {
    setStatus("Approving USDC…");
    writeContract({
      abi: erc20Abi,
      address: CONTRACTS.usdc as `0x${string}`,
      functionName: "approve",
      args: [CONTRACTS.clubMembership as `0x${string}`, MONTHLY_FEE_USDC],
    });
  };

  const onJoin = () => {
    setStatus("Joining club…");
    writeContract({
      abi: clubMembershipAbi,
      address: CONTRACTS.clubMembership as `0x${string}`,
      functionName: "join",
    });
  };

  // ─── UI STATES ──────────────────────────────────

if (!isConnected && !DEV_BYPASS) {
  return (
    <div className="mt-10 max-w-xl mx-auto rounded-2xl border border-white/10 bg-gradient-to-b from-white/10 to-white/5 p-8 text-white text-center">
      <div className="text-2xl font-semibold">
        Join the Crypto Club
      </div>

      <div className="mt-3 text-sm text-white/70">
        Fully on-chain. Transparent pool. Skill-based points.
        Connect your wallet to get started.
      </div>

      <div className="mt-6 flex justify-center">
        <ConnectButton />
      </div>

      <div className="mt-4 text-xs text-white/50">
        No email. No accounts. Wallet = identity.
      </div>
    </div>
  );
}


  if (wrongNetwork) {
    return (
      <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-6 text-white">
        <div className="text-lg font-semibold">Wrong network</div>
        <div className="mt-2 text-sm text-white/70">
          Switch to Sepolia to continue.
        </div>

        <button
          onClick={() => switchChain({ chainId: TARGET_CHAIN_ID })}
          disabled={isSwitching}
          className="mt-4 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
        >
          {isSwitching ? "Switching…" : "Switch Network"}
        </button>
      </div>
    );
  }

  if (paused) {
    return (
      <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-6 text-white">
        <div className="text-lg font-semibold">Membership paused</div>
        <div className="mt-2 text-sm text-white/70">Try again later.</div>
      </div>
    );
  }

  // ─── MEMBER DASHBOARD ───────────────────────────

if (isMember || (DEV_BYPASS && isConnected && !ALLOW_BYPASS_WITHOUT_WALLET)) {
  return (
    <MemberDashboard
      address={address}
      poolUSDC={poolUSDC ?? 0n}
    />
  );
}

  // ─── JOIN FLOW ──────────────────────────────────

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-6 text-white">
      <div className="flex items-center justify-between">
        <div className="text-lg font-semibold">Join the club</div>
        <div className="text-xs text-white/60">
          Wallet: {short(address)}
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-4">
        <div className="flex items-center justify-between text-sm text-white/70">
          <span>Your USDC</span>
          <span className="text-white">
            {formatUnits(usdcBal ?? 0n, decimals)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between text-sm text-white/70">
          <span>Fee</span>
          <span className="text-white">
            {formatUnits(MONTHLY_FEE_USDC, decimals)} USDC
          </span>
        </div>
      </div>

      {!hasEnoughUSDC && (
        <div className="mt-3 text-sm text-rose-300">
          Not enough USDC on this network.
        </div>
      )}

      <div className="mt-4 flex gap-3">
        <button
          onClick={onApprove}
          disabled={!hasEnoughUSDC || !needsApproval || isWriting || isConfirming}
          className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
        >
          {needsApproval ? "Approve USDC" : "Approved ✅"}
        </button>

        <button
          onClick={onJoin}
          disabled={!hasEnoughUSDC || needsApproval || isWriting || isConfirming}
          className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          Join
        </button>
      </div>

      {(status || writeError) && (
        <div className="mt-4 text-xs text-white/70">
          {status}
          {writeError && (
            <div className="mt-2 text-rose-300">{writeError.message}</div>
          )}
        </div>
      )}
    </div>
  );
}
