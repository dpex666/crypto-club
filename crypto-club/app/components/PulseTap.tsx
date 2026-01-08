"use client";

import * as React from "react";

const PT_KEY = "cryptoClub_pulseTap_v1";

type PTState = {
  lastAccuracy: number;
  lastPoints: number;
  bestAccuracy: number;
};

function loadPT(): PTState {
  try {
    const raw = localStorage.getItem(PT_KEY);
    if (!raw) return { lastAccuracy: 0, lastPoints: 0, bestAccuracy: 0 };
    const parsed = JSON.parse(raw) as Partial<PTState>;
    return {
      lastAccuracy: typeof parsed.lastAccuracy === "number" ? parsed.lastAccuracy : 0,
      lastPoints: typeof parsed.lastPoints === "number" ? parsed.lastPoints : 0,
      bestAccuracy: typeof parsed.bestAccuracy === "number" ? parsed.bestAccuracy : 0,
    };
  } catch {
    return { lastAccuracy: 0, lastPoints: 0, bestAccuracy: 0 };
  }
}

function savePT(s: PTState) {
  localStorage.setItem(PT_KEY, JSON.stringify(s));
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

type Props = {
  onAddPoints: (points: number) => void;
  streak?: number;
};

export default function PulseTap({ onAddPoints, streak = 0 }: Props) {
  const IDLE_FREEZE_MS = 5000;

  // Game tuning
  const BAND_HALF = 0.085;
  const BASE_SPEED = 2.3;
  const SPEED_BONUS = Math.min(streak, 14) * 0.03;

  // Prevent accidental double triggers (keep low)
  const TAP_LOCK_MS = 90;

  // Optional soft diminishing returns (no cooldown)
  function fatigueMultiplier(successCount: number) {
    if (successCount === 0) return 1;
    if (successCount === 1) return 0.85;
    if (successCount === 2) return 0.7;
    return 0.5;
  }

  const [pt, setPt] = React.useState<PTState>({
    lastAccuracy: 0,
    lastPoints: 0,
    bestAccuracy: 0,
  });

  const [running, setRunning] = React.useState(false);
  const [autoFrozen, setAutoFrozen] = React.useState(false);
  const [pos, setPos] = React.useState(0.5);
  const [flash, setFlash] = React.useState<"none" | "hit" | "miss">("none");
  const [successCount, setSuccessCount] = React.useState(0);

  const rafRef = React.useRef<number | null>(null);
  const startRef = React.useRef<number>(0);
  const idleTimerRef = React.useRef<number | null>(null);
  const tapLockRef = React.useRef<number>(0);

  // Refs to avoid stale state inside event handlers
  const runningRef = React.useRef(false);
  const frozenRef = React.useRef(false);
  React.useEffect(() => {
    runningRef.current = running;
    frozenRef.current = autoFrozen;
  }, [running, autoFrozen]);

  React.useEffect(() => {
    setPt(loadPT());
  }, []);

  React.useEffect(() => {
    // auto-start on mount
    startLoop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    return () => {
      stopLoop();
      clearIdleTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearIdleTimer() {
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }

  function armIdleTimer() {
    clearIdleTimer();
    idleTimerRef.current = window.setTimeout(() => {
      freeze();
    }, IDLE_FREEZE_MS);
  }

  function markActivity() {
    if (runningRef.current && !frozenRef.current) armIdleTimer();
  }

  function stopLoop() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setRunning(false);
  }

  function freeze() {
    stopLoop();
    setAutoFrozen(true);
    clearIdleTimer();
  }

  function startLoop() {
    setAutoFrozen(false);
    setRunning(true);
    armIdleTimer();

    startRef.current = performance.now();
    const speed = BASE_SPEED + SPEED_BONUS;

    const tick = (t: number) => {
      const elapsed = (t - startRef.current) / 1000;
      const p = (Math.sin(elapsed * speed * 2.0) + 1) / 2;
      setPos(p);
      rafRef.current = requestAnimationFrame(tick);
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  }

  function computeAccuracyPercent(p: number) {
    const dist = Math.abs(p - 0.5);
    const score = 1 - dist / BAND_HALF;
    return clamp(score, 0, 1) * 100;
  }

  function pointsFromAccuracy(accPct: number) {
    if (accPct >= 92) return 12;
    if (accPct >= 78) return 8;
    if (accPct >= 62) return 5;
    if (accPct >= 45) return 2;
    return 0;
  }

  function triggerFlash(kind: "hit" | "miss") {
    setFlash(kind);
    window.setTimeout(() => setFlash("none"), 220);
  }

  function doTap() {
    if (!runningRef.current) return;
    if (frozenRef.current) return;

    // lock
    const now = Date.now();
    if (now - tapLockRef.current < TAP_LOCK_MS) return;
    tapLockRef.current = now;

    // interaction resets 5s freeze timer
    armIdleTimer();

    const acc = computeAccuracyPercent(pos);
    const raw = pointsFromAccuracy(acc);

    const multiplier = fatigueMultiplier(successCount);
    const finalPoints = Math.floor(raw * multiplier);

    const next: PTState = {
      lastAccuracy: Math.round(acc),
      lastPoints: finalPoints,
      bestAccuracy: Math.max(pt.bestAccuracy, Math.round(acc)),
    };

    setPt(next);
    savePT(next);

    if (finalPoints > 0) {
      onAddPoints(finalPoints);
      setSuccessCount((c) => c + 1);
      triggerFlash("hit");
    } else {
      triggerFlash("miss");
    }
  }

  const bandLeft = (0.5 - BAND_HALF) * 100;
  const bandWidth = BAND_HALF * 2 * 100;

  return (
    <div
      className="rounded-2xl border border-white/10 bg-black/40 p-6 text-white"
      onPointerDown={markActivity}
      onPointerMove={markActivity}
      onPointerUp={markActivity}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg font-semibold">Pulse Tap</div>
          <div className="mt-1 text-sm text-white/70">
            Tap when the marker is inside the band.
          </div>
        </div>

        <div className="text-xs text-white/60">
          {autoFrozen ? "Paused" : running ? "Live" : "Ready"}
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
        {/* Track is now tappable */}
        <div
          role="button"
          tabIndex={0}
          onPointerDown={(e) => {
            e.preventDefault();
            doTap();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") doTap();
          }}
          className={[
            "relative h-12 w-full rounded-xl bg-black/40 border border-white/10 overflow-hidden select-none",
            flash === "hit" ? "ring-2 ring-white/30" : "",
            flash === "miss" ? "ring-2 ring-white/10" : "",
            autoFrozen ? "opacity-90" : "",
          ].join(" ")}
        >
          <div
            className="absolute top-0 h-full bg-white/10"
            style={{ left: `${bandLeft}%`, width: `${bandWidth}%` }}
            aria-hidden="true"
          />

          <div
            className="absolute top-1/2 -translate-y-1/2 h-8 w-3 rounded-full bg-white shadow-[0_8px_28px_rgba(0,0,0,0.35)]"
            style={{ left: `calc(${pos * 100}% - 6px)` }}
            aria-hidden="true"
          />

          {autoFrozen && (
            <div className="absolute inset-0 grid place-items-center bg-black/35 backdrop-blur-[1px]">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setSuccessCount(0);
                  startLoop();
                }}
                className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-black hover:opacity-95 active:opacity-90"
              >
                Start
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-white/60">
          <span>
            Best accuracy: <span className="text-white">{pt.bestAccuracy}%</span>
          </span>
          <span>
            Last:{" "}
            <span className="text-white">
              {pt.lastAccuracy}%{pt.lastPoints > 0 ? ` (+${pt.lastPoints})` : " (0)"}
            </span>
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              doTap();
            }}
            disabled={!running || autoFrozen}
            className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-black disabled:opacity-50"
          >
            Tap
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setSuccessCount(0);
              startLoop();
            }}
            className="w-full rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-semibold text-white hover:bg-white/15"
          >
            Restart
          </button>
        </div>

        <div className="mt-3 text-xs text-white/50">
          If you stop interacting for ~5 seconds, it pauses.
        </div>
      </div>
    </div>
  );
}
