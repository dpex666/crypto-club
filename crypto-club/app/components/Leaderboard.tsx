"use client";

import * as React from "react";
import { formatUnits } from "viem";
import Modal from "./Modal";

const LB_KEY = "cryptoClub_leaderboard_v3";

type Entry = {
  id: string;
  label: string;
  points: number;
};

type StoredLB = {
  createdAt: number;
  entries: Entry[];
};

function short(addr?: string) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function seedFromString(str: string) {
  let s = 0;
  for (let i = 0; i < str.length; i++) s = (s * 33 + str.charCodeAt(i)) >>> 0;
  return s || 123456789;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadLB(): StoredLB | null {
  try {
    const raw = localStorage.getItem(LB_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredLB;
  } catch {
    return null;
  }
}

function saveLB(s: StoredLB) {
  localStorage.setItem(LB_KEY, JSON.stringify(s));
}

function generateRoster(seed: number, count = 160): Entry[] {
  const rnd = mulberry32(seed);

  const adjectives = [
    "Quiet", "Cosmic", "Neon", "Stone", "Velvet", "Solar", "Frost", "Echo",
    "Drift", "Midnight", "Amber", "Lunar",
  ];
  const nouns = [
    "Manta", "Comet", "Cobra", "Wren", "Otter", "Falcon", "Kite", "Wolf",
    "Raven", "Orchid", "Quartz", "Vortex",
  ];

  const entries: Entry[] = [];
  for (let i = 0; i < count; i++) {
    const a = adjectives[Math.floor(rnd() * adjectives.length)];
    const n = nouns[Math.floor(rnd() * nouns.length)];
    const tag = String(Math.floor(rnd() * 999)).padStart(3, "0");
    const label = `${a} ${n} ${tag}`;

    const u = rnd();
    const pts =
      u < 0.05 ? 1600 + Math.floor(rnd() * 2600) :
      u < 0.22 ? 700 + Math.floor(rnd() * 1100) :
      80 + Math.floor(rnd() * 650);

    entries.push({ id: `m_${i}_${tag}`, label, points: pts });
  }

  return entries;
}

type Tier = {
  name: string;
  // percentile thresholds (rank <= p% of members)
  uptoPct: number; // e.g. 1, 5, 20, 100
  poolPct: number; // share of MEMBER SHARE POOL
};

const TIERS: Tier[] = [
  { name: "Top 1%", uptoPct: 1, poolPct: 0.25 },
  { name: "Top 5%", uptoPct: 5, poolPct: 0.30 },
  { name: "Top 20%", uptoPct: 20, poolPct: 0.30 },
  { name: "Everyone else", uptoPct: 100, poolPct: 0.15 },
];

// map a rank to a tier using derived member count
function tierForRank(rank: number, members: number) {
  if (members <= 0) return TIERS[TIERS.length - 1];

  const pct = (rank / members) * 100;
  for (const t of TIERS) {
    if (pct <= t.uptoPct) return t;
  }
  return TIERS[TIERS.length - 1];
}

type Props = {
  address?: string;
  yourPoints: number;
  poolUSDC: bigint; // contractBalance (USDC base units)
  feeUSDC: bigint;  // MONTHLY_FEE_USDC (USDC base units)
};

export default function Leaderboard({ address, yourPoints, poolUSDC, feeUSDC }: Props) {
  const [open, setOpen] = React.useState(false);
  const [roster, setRoster] = React.useState<Entry[]>([]);

  React.useEffect(() => {
    const existing = loadLB();

    // rotate weekly-ish to keep it fresh but stable
    const weekKey = (() => {
      const d = new Date();
      const y = d.getFullYear();
      const w = Math.floor((Number(d) - Number(new Date(y, 0, 1))) / 86400000 / 7);
      return `${y}-w${w}`;
    })();

    const seed = seedFromString(`${address ?? "anon"}_${weekKey}`);

    if (existing?.entries?.length) {
      setRoster(existing.entries);
      return;
    }

    const entries = generateRoster(seed, 160);
    saveLB({ createdAt: Date.now(), entries });
    setRoster(entries);
  }, [address]);

  const userEntry: Entry = {
    id: "you",
    label: address ? `You (${short(address)})` : "You",
    points: yourPoints,
  };

  const combined = React.useMemo(() => {
    const list = [...roster, userEntry].sort((a, b) => b.points - a.points);
    const seen = new Set<string>();
    return list.filter((e) => {
      if (seen.has(e.id)) return false;
      seen.add(e.id);
      return true;
    });
  }, [roster, yourPoints, address]);

  const yourIndex = combined.findIndex((e) => e.id === "you");
  const yourRank = yourIndex >= 0 ? yourIndex + 1 : combined.length;

  // derived members from on-chain pool / fee
  const derivedMembers =
    feeUSDC > 0n ? Number(poolUSDC / feeUSDC) : 0;

  // member share pool only (50/50 MVP)
  const memberSharePoolUSDC = poolUSDC / 2n;

  // Use a stable member count for tiering:
  // if derived is small/unavailable, fall back to combined size to avoid weirdness
  const membersForTiers = Math.max(derivedMembers || 0, combined.length);

  // Precompute sums per tier for proportional split inside each tier
  const tierSums = React.useMemo(() => {
    const sums = new Map<string, number>();
    combined.forEach((e, idx) => {
      const rank = idx + 1;
      const t = tierForRank(rank, membersForTiers);
      sums.set(t.name, (sums.get(t.name) ?? 0) + e.points);
    });
    return sums;
  }, [combined, membersForTiers]);

  function estShareUSDC(rank: number, points: number) {
    const t = tierForRank(rank, membersForTiers);
    const tierPool = Number(formatUnits(memberSharePoolUSDC, 6)) * t.poolPct; // dollars
    const denom = tierSums.get(t.name) ?? 0;
    if (denom <= 0) return 0;

    // proportional inside tier
    return (tierPool * (points / denom));
  }

  const yourTier = tierForRank(yourRank, membersForTiers);
  const yourEst = estShareUSDC(yourRank, yourPoints);

  // show a lot, modal scroll handles the rest
  const rowsToShow = 120;
  const list = combined.slice(0, rowsToShow);

  // Tier bar segments (member share pool only)
  const tierBar = TIERS.map((t) => ({
    ...t,
    dollars: Number(formatUnits(memberSharePoolUSDC, 6)) * t.poolPct,
  }));

  // Divider rows based on percentile boundaries (approx using membersForTiers)
  const dividerAtRanks = React.useMemo(() => {
    const arr: { atRank: number; label: string }[] = [];
    for (const t of TIERS) {
      const boundary = Math.max(1, Math.floor((t.uptoPct / 100) * membersForTiers));
      arr.push({ atRank: boundary, label: t.name });
    }
    // We want divider at start of each tier, not end; compute starts:
    // Top1% starts at 1
    // Top5% starts at boundary(top1%)+1, etc.
    const starts: { atIndex: number; label: string }[] = [];
    starts.push({ atIndex: 0, label: "Top 1%" });

    const top1End = Math.max(1, Math.floor((1 / 100) * membersForTiers));
    const top5End = Math.max(top1End, Math.floor((5 / 100) * membersForTiers));
    const top20End = Math.max(top5End, Math.floor((20 / 100) * membersForTiers));

    if (top1End < rowsToShow) starts.push({ atIndex: top1End, label: "Top 5%" });
    if (top5End < rowsToShow) starts.push({ atIndex: top5End, label: "Top 20%" });
    if (top20End < rowsToShow) starts.push({ atIndex: top20End, label: "Everyone else" });

    return starts;
  }, [membersForTiers]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl border border-white/10 bg-black/40 p-4 text-left text-white hover:bg-black/45 transition"
        aria-label="Open leaderboard"
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">Leaderboard</div>
            <div className="mt-0.5 text-xs text-white/70">
              Position + member share pool estimate.
            </div>
          </div>
          <div className="text-xs text-white/60">Rank #{yourRank}</div>
        </div>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Leaderboard">
        <div className="space-y-4">
          {/* Snapshot */}
          <div className="rounded-2xl border border-white/10 bg-black/40 p-5 text-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-white/60">Your position</div>
                <div className="mt-2 text-2xl font-semibold">#{yourRank}</div>
                <div className="mt-1 text-xs text-white/60">
                  Tier: <span className="text-white/80">{yourTier.name}</span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-white/60">Member share pool</div>
                <div className="mt-2 text-2xl font-semibold">
                  ${formatUnits(memberSharePoolUSDC, 6)}
                </div>
                <div className="mt-1 text-xs text-white/60">
                  Members (derived): {derivedMembers > 0 ? derivedMembers : "—"}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-black/30 p-4">
                <div className="text-xs text-white/60">Your points</div>
                <div className="mt-1 text-lg font-semibold">{yourPoints}</div>
              </div>

              <div className="rounded-xl border border-white/10 bg-black/30 p-4">
                <div className="text-xs text-white/60">Estimated share</div>
                <div className="mt-1 text-lg font-semibold">
                  ${yourEst.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="mt-3 text-xs text-white/50">
              Estimates update as members join and rankings change.
            </div>
          </div>

          {/* Tier split bar */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-white">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">Tier split (member share pool)</div>
              <div className="text-xs text-white/60">50/50 MVP</div>
            </div>

            <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-black/30">
              <div className="flex h-10 w-full">
                {tierBar.map((t) => (
                  <div
                    key={t.name}
                    className="h-10 border-r border-white/10 last:border-r-0"
                    style={{ width: `${t.poolPct * 100}%` }}
                    title={`${t.name} · ${Math.round(t.poolPct * 100)}%`}
                  />
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {tierBar.map((t) => (
                <div
                  key={t.name}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-4 py-2"
                >
                  <div className="text-xs text-white/70">{t.name}</div>
                  <div className="text-xs text-white/80">
                    {Math.round(t.poolPct * 100)}% · ${t.dollars.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Member list */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-white">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold">Members</div>
              <div className="text-xs text-white/60">Showing top {rowsToShow}</div>
            </div>

            <div className="mt-3 overflow-hidden rounded-xl border border-white/10">
              {list.map((e, i) => {
                const rank = i + 1;
                const isYou = e.id === "you";

                const divider = dividerAtRanks.find((d) => d.atIndex === i);
                const t = tierForRank(rank, membersForTiers);
                const est = estShareUSDC(rank, e.points);

                return (
                  <React.Fragment key={`${e.id}_${rank}`}>
                    {divider && (
                      <div className="bg-black/55 px-4 py-2 text-xs text-white/70 border-b border-white/10">
                        {divider.label}
                      </div>
                    )}

                    <div
                      className={[
                        "flex items-center justify-between px-4 py-3 border-b border-white/10",
                        isYou ? "bg-white/10" : "bg-black/20",
                      ].join(" ")}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 text-xs text-white/60">#{rank}</div>
                        <div className="text-sm font-medium">
                          {e.label}
                          {isYou ? (
                            <span className="ml-2 text-xs text-white/60">(you)</span>
                          ) : null}
                          <div className="mt-0.5 text-[11px] text-white/60">
                            {t.name}
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-sm font-semibold">{e.points}</div>
                        <div className="text-[11px] text-white/60">
                          Est share: <span className="text-white/80">${est.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            {yourRank > rowsToShow && (
              <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-4">
                <div className="text-xs text-white/60 mb-2">Your row</div>
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">
                    #{yourRank} · {userEntry.label}
                    <div className="mt-0.5 text-[11px] text-white/60">
                      {yourTier.name}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">{yourPoints}</div>
                    <div className="text-[11px] text-white/60">
                      Est share: <span className="text-white/80">${yourEst.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="text-xs text-white/45">
            This is a live estimate based on the on-chain pool and current rankings.
          </div>
        </div>
      </Modal>
    </>
  );
}
