"use client";

import * as React from "react";
import { formatUnits } from "viem";
import CoinFlipGame from "./CoinFlipGame";
import MysteryBox from "./MysteryBox";
import WeeklyChest from "./WeeklyChest";
import PulseTap from "./PulseTap";
import Leaderboard from "./Leaderboard";
import { MONTHLY_FEE_USDC } from "@/lib/constants";

function short(addr?: string) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

const LS_KEY = "cryptoClub_checkin_v1";

type CheckinState = {
  lastDayKey: string | null; // "YYYY-MM-DD"
  streak: number;
  points: number;
};

function dayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function yesterdayKey() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
}

function loadState(): CheckinState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return { lastDayKey: null, streak: 0, points: 120 };
    const parsed = JSON.parse(raw) as Partial<CheckinState>;
    return {
      lastDayKey: parsed.lastDayKey ?? null,
      streak: typeof parsed.streak === "number" ? parsed.streak : 0,
      points: typeof parsed.points === "number" ? parsed.points : 120,
    };
  } catch {
    return { lastDayKey: null, streak: 0, points: 120 };
  }
}

function saveState(s: CheckinState) {
  localStorage.setItem(LS_KEY, JSON.stringify(s));
}

export default function MemberDashboard({
  address,
  poolUSDC = 0n,
}: {
  address?: string;
  poolUSDC?: bigint;
}) {
  const [ready, setReady] = React.useState(false);
  const [state, setState] = React.useState<CheckinState>({
    lastDayKey: null,
    streak: 0,
    points: 120,
  });

  React.useEffect(() => {
    const s = loadState();
    setState(s);
    setReady(true);
  }, []);

  const today = dayKey();
  const checkedInToday = state.lastDayKey === today;

  const addPoints = (pts: number) => {
    const next = { ...state, points: state.points + pts };
    setState(next);
    saveState(next);
  };

  const onCheckIn = () => {
    if (checkedInToday) return;

    const yKey = yesterdayKey();
    const newStreak = state.lastDayKey === yKey ? state.streak + 1 : 1;

    const bonus = Math.min(newStreak, 10);
    const earned = 10 + bonus;

    const next: CheckinState = {
      lastDayKey: today,
      streak: newStreak,
      points: state.points + earned,
    };

    setState(next);
    saveState(next);
  };

  // 50/50 MVP: only show member share pool (50%)
  const memberSharePoolUSDC = poolUSDC / 2n;
  const memberCountDerived =
    MONTHLY_FEE_USDC > 0n ? Number(poolUSDC / MONTHLY_FEE_USDC) : 0;

  if (!ready) {
    return (
      <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-6 text-white">
        <div className="text-sm text-white/70">Loading dashboard…</div>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-lg font-semibold">Member Dashboard</div>
            <div className="text-xs text-white/60">Wallet: {short(address)}</div>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-xs rounded-full bg-emerald-500/10 px-3 py-1 text-emerald-300">
              Active Member
            </div>
          </div>
        </div>

        {/* Streak row */}
        <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-black/30 p-4">
          <div>
            <div className="text-sm text-white/60">Daily Streak</div>
            <div className="mt-1 text-2xl font-semibold">{state.streak}🔥</div>
          </div>

          <div className="text-right">
            <div className="text-sm text-white/60">Last check-in</div>
            <div className="mt-1 text-sm text-white">{state.lastDayKey ?? "—"}</div>
          </div>
        </div>
      </div>

      {/* Today’s Action */}
      <div className="rounded-2xl border border-white/10 bg-black/40 p-6 text-white">
        <div className="text-lg font-semibold">Today’s Action</div>
        <div className="mt-2 text-sm text-white/70">
          Check in once per day. Earn <span className="text-white">10</span> points + a streak bonus.
        </div>

        <button
          disabled={checkedInToday}
          onClick={onCheckIn}
          className="mt-4 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
        >
          {checkedInToday ? "Checked in ✅" : "Check in"}
        </button>

        {checkedInToday && (
          <div className="mt-3 text-xs text-white/60">Come back tomorrow to keep your streak alive.</div>
        )}
      </div>

      {/* Multi-play game */}
      <PulseTap onAddPoints={addPoints} streak={state.streak} />

      {/* Coin Flip Game */}
      <CoinFlipGame onWinPoints={addPoints} />

      {/* Mystery Box */}
      <MysteryBox onAwardPoints={addPoints} />

      {/* Weekly Chest */}
      <WeeklyChest streak={state.streak} onWinPoints={addPoints} />

      {/* Leaderboard */}
      <Leaderboard
        address={address}
        yourPoints={state.points}
        poolUSDC={poolUSDC}
        feeUSDC={MONTHLY_FEE_USDC}
      />

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-white">
          <div className="text-sm text-white/60">Your Points</div>
          <div className="mt-1 text-3xl font-semibold">{state.points}</div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-white">
          <div className="text-sm text-white/60">Member Share Pool</div>
          <div className="mt-1 text-3xl font-semibold">
            ${formatUnits(memberSharePoolUSDC, 6)}
          </div>
          <div className="mt-2 text-xs text-white/60">
            Members (derived): {memberCountDerived > 0 ? memberCountDerived : "—"}
          </div>
        </div>
      </div>
    </div>
  );
}
