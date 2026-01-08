"use client";

import * as React from "react";
import Modal from "./Modal";

const WC_KEY = "cryptoClub_weeklyChest_v1";

type WCState = {
  lastOpenedWeekKey: string | null;
  lastRewardText: string | null;
  lastRewardPoints: number;
};

function weekKey(d = new Date()) {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function loadWC(): WCState {
  try {
    const raw = localStorage.getItem(WC_KEY);
    if (!raw) return { lastOpenedWeekKey: null, lastRewardText: null, lastRewardPoints: 0 };
    const parsed = JSON.parse(raw) as Partial<WCState>;
    return {
      lastOpenedWeekKey: parsed.lastOpenedWeekKey ?? null,
      lastRewardText: parsed.lastRewardText ?? null,
      lastRewardPoints: typeof parsed.lastRewardPoints === "number" ? parsed.lastRewardPoints : 0,
    };
  } catch {
    return { lastOpenedWeekKey: null, lastRewardText: null, lastRewardPoints: 0 };
  }
}

function saveWC(s: WCState) {
  localStorage.setItem(WC_KEY, JSON.stringify(s));
}

type Props = {
  streak: number;
  onWinPoints?: (points: number) => void;
};

export default function WeeklyChest({ streak, onWinPoints }: Props) {
  const [ready, setReady] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [opening, setOpening] = React.useState(false);
  const [wc, setWc] = React.useState<WCState>({
    lastOpenedWeekKey: null,
    lastRewardText: null,
    lastRewardPoints: 0,
  });

  React.useEffect(() => {
    const s = loadWC();
    setWc(s);
    setReady(true);
  }, []);

  const thisWeek = weekKey();
  const openedThisWeek = wc.lastOpenedWeekKey === thisWeek;

  const unlocked = streak >= 7;
  const canOpen = ready && unlocked && !openedThisWeek && !opening;

  const rollReward = () => {
    const extra = Math.min(Math.max(streak - 7, 0), 7);
    const base = 50 + extra * 5;
    const variance = Math.floor(Math.random() * 16); // 0..15
    const pts = base + variance;

    const labels = ["🧰 Weekly drop", "📦 Weekly lift", "🌟 Momentum burst", "👑 Streak power-up"];
    const label = labels[Math.floor(Math.random() * labels.length)];

    return { pts, text: `${label} · +${pts} points` };
  };

  const onOpenChest = () => {
    if (!canOpen) return;

    setOpening(true);

    setTimeout(() => {
      const reward = rollReward();

      const next: WCState = {
        lastOpenedWeekKey: thisWeek,
        lastRewardText: reward.text,
        lastRewardPoints: reward.pts,
      };

      setWc(next);
      saveWC(next);
      onWinPoints?.(reward.pts);

      setOpening(false);
    }, 900);
  };

  return (
    <>
      {/* Floating trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={[
          "fixed right-5 top-5 z-50",
          "h-12 w-12 rounded-2xl",
          "border border-white/10 bg-white/5 backdrop-blur",
          "shadow-[0_10px_40px_rgba(0,0,0,0.35)]",
          "grid place-items-center",
          "transition-transform hover:scale-[1.03] active:scale-[0.98]",
          canOpen ? "weekly-pulse" : "",
        ].join(" ")}
        aria-label="Weekly chest"
      >
        <div className="grid place-items-center">
          <div className="text-xl">🧰</div>
          <div className="mt-0.5 text-[10px] text-white/70">Weekly</div>
        </div>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Weekly Chest">
        <div className="space-y-4">
          {/* Big outcome area */}
          <div className="rounded-2xl border border-white/10 bg-black/40 p-5 text-white">
            {!unlocked ? (
              <>
                <div className="text-sm text-white/70">Locked</div>
                <div className="mt-2 text-xl font-semibold">Build a 7-day streak</div>
                <div className="mt-2 text-sm text-white/60">Current streak: {streak}</div>
              </>
            ) : openedThisWeek ? (
              <>
                <div className="text-sm text-white/70">Already opened</div>
                <div className="mt-2 text-xl font-semibold">Come back next week</div>
                {wc.lastRewardText && (
                  <div className="mt-2 text-sm text-white/70">
                    Last drop: <span className="text-white">{wc.lastRewardText}</span>
                  </div>
                )}
              </>
            ) : opening ? (
              <>
                <div className="text-sm text-white/70">Opening…</div>
                <div className="mt-2 text-xl font-semibold">Charging up</div>
              </>
            ) : wc.lastRewardText && wc.lastOpenedWeekKey === thisWeek ? (
              <>
                <div className="text-sm text-white/70">Drop received</div>
                <div className="mt-2 text-2xl font-semibold">{wc.lastRewardText}</div>
              </>
            ) : (
              <>
                <div className="text-sm text-white/70">Available</div>
                <div className="mt-2 text-xl font-semibold">Tap to reveal this week’s drop</div>
              </>
            )}
          </div>

          {/* Action */}
          <button
            type="button"
            onClick={onOpenChest}
            disabled={!canOpen}
            className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black disabled:opacity-50"
          >
            {opening ? "Opening…" : openedThisWeek ? "Come back next week" : unlocked ? "Open" : "Locked"}
          </button>

          <div className="text-xs text-white/50">
            Weekly cadence. No odds. Just a scheduled drop.
          </div>
        </div>
      </Modal>
    </>
  );
}
