"use client";

import * as React from "react";
import Modal from "./Modal";

const MB_KEY = "cryptoClub_mysteryBox_v2";

type MBState = {
  lastOpenedDayKey: string | null; // YYYY-MM-DD
  lastRewardText: string | null;
  lastRewardPoints: number;
  lastRewardKind: "points" | "shield" | "boost" | null;
};

function dayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

function loadMB(): MBState {
  try {
    const raw = localStorage.getItem(MB_KEY);
    if (!raw) {
      return {
        lastOpenedDayKey: null,
        lastRewardText: null,
        lastRewardPoints: 0,
        lastRewardKind: null,
      };
    }
    const parsed = JSON.parse(raw) as Partial<MBState>;
    return {
      lastOpenedDayKey: parsed.lastOpenedDayKey ?? null,
      lastRewardText: parsed.lastRewardText ?? null,
      lastRewardPoints: typeof parsed.lastRewardPoints === "number" ? parsed.lastRewardPoints : 0,
      lastRewardKind: (parsed.lastRewardKind as any) ?? null,
    };
  } catch {
    return {
      lastOpenedDayKey: null,
      lastRewardText: null,
      lastRewardPoints: 0,
      lastRewardKind: null,
    };
  }
}

function saveMB(s: MBState) {
  localStorage.setItem(MB_KEY, JSON.stringify(s));
}

type Props = {
  onAwardPoints: (points: number) => void;
};

export default function MysteryBox({ onAwardPoints }: Props) {
  const [ready, setReady] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [opening, setOpening] = React.useState(false);
  const [revealed, setRevealed] = React.useState(false);

  const [mb, setMb] = React.useState<MBState>({
    lastOpenedDayKey: null,
    lastRewardText: null,
    lastRewardPoints: 0,
    lastRewardKind: null,
  });

  React.useEffect(() => {
    setMb(loadMB());
    setReady(true);
  }, []);

  const today = dayKey();
  const openedToday = mb.lastOpenedDayKey === today;
  const canOpen = ready && !openedToday && !opening;

  function rollReward() {
    // Keep it simple: mostly points + some “items” you can use later
    const roll = Math.random();

    if (roll < 0.78) {
      const pts = 5 + Math.floor(Math.random() * 16); // 5..20
      return {
        kind: "points" as const,
        points: pts,
        text: `+${pts} points`,
        emoji: "✨",
      };
    }

    if (roll < 0.9) {
      return {
        kind: "shield" as const,
        points: 0,
        text: "Streak shield",
        emoji: "🛡️",
      };
    }

    return {
      kind: "boost" as const,
      points: 0,
      text: "Boost token",
      emoji: "⚡",
    };
  }

  function openModal() {
    setOpen(true);
    // If they already opened today, show the reward screen immediately.
    setRevealed(openedToday && !!mb.lastRewardText);
  }

  function closeModal() {
    setOpen(false);
    setOpening(false);
    setRevealed(false);
  }

  function onOpenBox() {
    if (!canOpen) return;

    setOpening(true);
    setRevealed(false);

    // Small anticipation delay
    window.setTimeout(() => {
      const r = rollReward();

      const next: MBState = {
        lastOpenedDayKey: today,
        lastRewardText: `${r.emoji} ${r.text}`,
        lastRewardPoints: r.points,
        lastRewardKind: r.kind,
      };

      setMb(next);
      saveMB(next);

      if (r.points > 0) onAwardPoints(r.points);

      setOpening(false);
      setRevealed(true);
    }, 900);
  }

  return (
    <>
      {/* Discreet trigger */}
      <button
        type="button"
        onClick={openModal}
        className={[
          "w-full rounded-2xl border border-white/10 bg-black/40 p-4 text-left text-white",
          "hover:bg-black/45 transition",
          canOpen ? "mystery-available" : "",
        ].join(" ")}
        aria-label="Open Mystery Box"
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">Mystery Box</div>
            <div className="mt-0.5 text-xs text-white/70">
              Daily drop.
            </div>
          </div>
          <div className="text-xs text-white/60">
            {openedToday ? "Opened" : "Available"}
          </div>
        </div>
      </button>

      <Modal open={open} onClose={closeModal} title="Mystery Box">
        {/* REVEAL SCREEN (front + centre) */}
        {revealed && mb.lastRewardText && (
          <div className="rounded-2xl border border-white/10 bg-black/40 p-5 text-white">
            <div className="text-xs text-white/60">Drop revealed</div>

            <div className="mt-2 text-3xl font-semibold leading-tight">
              {mb.lastRewardText}
            </div>

            {mb.lastRewardPoints > 0 && (
              <div className="mt-2 text-sm text-white/70">
                Added to your points.
              </div>
            )}

            {mb.lastRewardPoints === 0 && (
              <div className="mt-2 text-sm text-white/70">
                Saved to your account for later use.
              </div>
            )}

            <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-4 text-sm text-white/70">
              Next drop: <span className="text-white">tomorrow</span>
            </div>

            <button
              type="button"
              onClick={closeModal}
              className="mt-4 w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black"
            >
              Done
            </button>
          </div>
        )}

        {/* OPEN FLOW (only when not revealed yet) */}
        {!revealed && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Today’s drop</div>
                  <div className="mt-1 text-xs text-white/70">
                    One per day.
                  </div>
                </div>
                <div className="text-2xl">📦</div>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={onOpenBox}
                  disabled={!canOpen}
                  className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black disabled:opacity-50"
                >
                  {opening ? "Opening…" : openedToday ? "Come back tomorrow" : "Open"}
                </button>

                {opening && (
                  <div className="mt-3 text-center text-xs text-white/60">
                    Charging up…
                  </div>
                )}

                {!opening && openedToday && mb.lastRewardText && (
                  <div className="mt-3 text-xs text-white/60">
                    Already opened today. Reopen anytime to view your drop.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
