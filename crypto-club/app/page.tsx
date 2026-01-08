"use client";

import * as React from "react";
import { useAccount, useReadContract } from "wagmi";
import { formatUnits } from "viem";
import { ConnectButton } from "@rainbow-me/rainbowkit";

import MembershipGate from "./components/MembershipGate";
import { CONTRACTS, MONTHLY_FEE_USDC } from "@/lib/constants";
import { clubMembershipAbi, erc20Abi } from "@/lib/abis";

function StatTile({
  label,
  value,
  sub,
  accent = "emerald",
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: "emerald" | "violet" | "cyan";
}) {
  const accentClass =
    accent === "emerald"
      ? "tile-emerald"
      : accent === "violet"
      ? "tile-violet"
      : "tile-cyan";

  return (
    <div className={`retro-tile ${accentClass}`}>
      <div className="text-[11px] uppercase tracking-wide text-white/60">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-white">{value}</div>
      {sub ? <div className="mt-1 text-[11px] text-white/45">{sub}</div> : null}
    </div>
  );
}

export default function Page() {
  const { isConnected } = useAccount();

  if (isConnected) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 pb-16">
        <MembershipGate />
      </div>
    );
  }

  const { data: poolUSDC } = useReadContract({
    abi: clubMembershipAbi,
    address: CONTRACTS.clubMembership as `0x${string}`,
    functionName: "contractBalance",
  });

  const { data: monthlyFeeOnChain } = useReadContract({
    abi: clubMembershipAbi,
    address: CONTRACTS.clubMembership as `0x${string}`,
    functionName: "monthlyFee",
  });

  const { data: usdcDecimals } = useReadContract({
    abi: erc20Abi,
    address: CONTRACTS.usdc as `0x${string}`,
    functionName: "decimals",
  });

  const decimals = Number(usdcDecimals ?? 6);
  const pool = poolUSDC ?? 0n;
  const fee = (monthlyFeeOnChain ?? MONTHLY_FEE_USDC) as bigint;

  const memberSharePool = pool / 2n; // MVP 50/50, show member side only
  const estimatedMembers = fee > 0n ? pool / fee : 0n;

  const poolTxt = `${formatUnits(pool, decimals)} USDC`;
  const memberPoolTxt = `${formatUnits(memberSharePool, decimals)} USDC`;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 text-white">
      {/* HERO */}
      <section className="mt-10 retro-hero">
        <div className="retro-hero-inner">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-1 text-xs text-white/70">
            <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
            Wallet-only participation club
          </div>

          <div className="mt-5 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">Crypto Club</h1>
              <p className="mt-3 text-sm text-white/70 leading-relaxed">
                Habit loops for crypto people. You earn <span className="text-white">points</span> through daily
                participation. No KYC. No leverage. No odds. No gambling framing.
              </p>
            </div>

            {/* Subtle badge */}
            <div className="hidden sm:block rounded-2xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white/60">
              Sepolia test
            </div>
          </div>

          {/* BIG STATS (make these pop) */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatTile
              label="Member Share Pool"
              value={memberPoolTxt}
              sub="MVP 50/50 split"
              accent="emerald"
            />
            <StatTile
              label="Total Pool"
              value={poolTxt}
              sub="On-chain balance"
              accent="cyan"
            />
            <StatTile
              label="Estimated Members"
              value={estimatedMembers.toString()}
              sub="Pool ÷ fee (estimate)"
              accent="violet"
            />
          </div>

          {/* ENTER CTA (this should stand out hard) */}
          <div className="mt-6 retro-cta">
            <div>
              <div className="text-sm font-semibold">Enter the club</div>
              <div className="mt-1 text-xs text-white/70">
                Connect your wallet to access membership + dashboard.
              </div>
            </div>
            <div className="shrink-0">
              <ConnectButton />
            </div>
          </div>

          {/* Quick value bullets (not boring cards) */}
          <div className="mt-6 grid grid-cols-2 gap-2 text-xs text-white/70 sm:grid-cols-4">
            <div className="retro-chip">Wallet = identity</div>
            <div className="retro-chip">On-chain fee</div>
            <div className="retro-chip">On-chain pool</div>
            <div className="retro-chip">Points only</div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS (retro timeline) */}
      <section className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-8 relative overflow-hidden">
        <div className="retro-section-bg" aria-hidden="true" />

        <div className="flex items-center justify-between">
          <div className="text-lg font-semibold">How it works</div>
          <div className="text-xs text-white/50">Simple loop. Clean dopamine.</div>
        </div>

        <div className="mt-6 space-y-4">
          <div className="retro-step">
            <div className="retro-step-icon">①</div>
            <div className="retro-step-body">
              <div className="font-semibold text-white">Connect wallet</div>
              <div className="mt-1 text-sm text-white/70">
                No accounts. No email. Wallet connection is your sign-in.
              </div>
            </div>
            <div className="retro-step-visual">
              <div className="pulse-dot" />
              <div className="scan-bar" />
            </div>
          </div>

          <div className="retro-step">
            <div className="retro-step-icon">②</div>
            <div className="retro-step-body">
              <div className="font-semibold text-white">Join membership</div>
              <div className="mt-1 text-sm text-white/70">
                Approve → join. On-chain membership gate.
              </div>
            </div>
            <div className="retro-step-visual">
              <div className="chipline" />
            </div>
          </div>

          <div className="retro-step">
            <div className="retro-step-icon">③</div>
            <div className="retro-step-body">
              <div className="font-semibold text-white">Participate daily</div>
              <div className="mt-1 text-sm text-white/70">
                Daily check-in + lightweight interactions. Streak builds momentum.
              </div>
            </div>
            <div className="retro-step-visual">
              <div className="wave" />
            </div>
          </div>

          <div className="retro-step">
            <div className="retro-step-icon">④</div>
            <div className="retro-step-body">
              <div className="font-semibold text-white">Track your position</div>
              <div className="mt-1 text-sm text-white/70">
                Leaderboard shows where you sit + member share pool estimate.
              </div>
            </div>
            <div className="retro-step-visual">
              <div className="bars" />
            </div>
          </div>
        </div>
      </section>

      {/* TRANSPARENCY (short + strong) */}
      <section className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-8">
        <div className="text-lg font-semibold">Transparency</div>
        <div className="mt-3 text-sm text-white/70 leading-relaxed">
          Pool and fee are readable on-chain. The landing page shows the member share side only (MVP 50/50).
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="retro-mini">
            <div className="text-xs text-white/60">Pool</div>
            <div className="mt-1 text-sm text-white">contractBalance()</div>
          </div>
          <div className="retro-mini">
            <div className="text-xs text-white/60">Fee</div>
            <div className="mt-1 text-sm text-white">monthlyFee()</div>
          </div>
          <div className="retro-mini">
            <div className="text-xs text-white/60">Members (estimate)</div>
            <div className="mt-1 text-sm text-white">pool ÷ fee</div>
          </div>
        </div>
      </section>

      <div className="mt-10 text-center text-xs text-white/40">
        Wallet-first MVP. Points stored client-side for now.
      </div>
    </div>
  );
}
