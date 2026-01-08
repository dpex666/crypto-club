"use client";

import * as React from "react";

type Props = {
  onWinPoints?: (points: number) => void;
};

export default function CoinFlipGame({ onWinPoints }: Props) {
  const [pick, setPick] = React.useState<"heads" | "tails" | null>(null);
  const [result, setResult] = React.useState<"heads" | "tails" | null>(null);
  const [status, setStatus] = React.useState<string>("");
  const [cooldown, setCooldown] = React.useState(0);
  const [spinning, setSpinning] = React.useState(false);
  

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const flip = () => {
  if (!pick || cooldown > 0) return;

  setStatus("Flipping…");
  setResult(null);
  setSpinning(true);

  setTimeout(() => {
    const r: "heads" | "tails" = Math.random() < 0.5 ? "heads" : "tails";
    setResult(r);
    setSpinning(false);

    if (r === pick) {
      const win = 15;
      setStatus(`✨ You earned +${win} points`);
      onWinPoints?.(win);
    } else {
      setStatus("❌ Missed. Try again.");
    }

    setCooldown(10);
  }, 900); // match animation duration
};


  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-white">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg font-semibold">Coin Flip</div>
          <div className="mt-1 text-sm text-white/70">
            Pick a side. Win <span className="text-white">+15</span> points. 10s cooldown.
          </div>
        </div>
        <div className="text-xs text-white/60">{cooldown > 0 ? `Cooldown ${cooldown}s` : "Ready"}</div>
      </div>

      {/* Coin visual */}
<div className="mt-6 flex justify-center coin-3d">
  <div
    className={[
      "coin-inner",
      spinning ? "coin-flipping" : "",
    ].join(" ")}
  >
    {/* Front */}
    <div className="coin-face bg-white/10 border border-white/20 text-4xl">
      🪙
    </div>

    {/* Back */}
    <div className="coin-face coin-back bg-white/10 border border-white/20 text-3xl font-semibold">
      {result === "heads" ? "H" : result === "tails" ? "T" : ""}
    </div>
  </div>
</div>


      <div className="mt-6 flex gap-2">
        <button
          onClick={() => setPick("heads")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${
            pick === "heads" ? "bg-white text-black" : "border border-white/20 bg-white/10 text-white"
          }`}
        >
          Heads
        </button>

        <button
          onClick={() => setPick("tails")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${
            pick === "tails" ? "bg-white text-black" : "border border-white/20 bg-white/10 text-white"
          }`}
        >
          Tails
        </button>

        <button
          onClick={flip}
          disabled={cooldown > 0 || spinning}
          className="ml-auto rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
        >
          {spinning ? "Flipping…" : "Flip"}
        </button>
      </div>

      <div className="mt-4 rounded-xl border border-white/10 bg-black/30 p-4">
        <div className="text-sm text-white/70">Result</div>
        <div className="mt-1 text-2xl font-semibold">
          {result ? (result === "heads" ? "🪙 Heads" : "🪙 Tails") : "—"}
        </div>
        {status && <div className="mt-2 text-xs text-white/70">{status}</div>}
      </div>
    </div>
  );
}
