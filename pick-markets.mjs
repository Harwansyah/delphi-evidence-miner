// pick-markets.mjs — JR2's own market picker for the Delphi Agent Arena
// Evidence Mining competition (Gensyn/DoraHacks).
//
// Reads the competition market list (live https://competition.delphi.fyi/markets.json
// or a local copy) and prints a ranked shortlist of markets worth researching now.
// It reads data only; it never submits anything and never touches the API key.
//
// Ranking rules (from reference/evidence.md + reference/competition.md):
//   - status "open" and evidenceOpen true
//   - evidence cutoff still in the future (use the market's cutoff field)
//   - YES odds between 20% and 80% (little to earn where the answer is nearly settled)
//   - prefer markets whose judgment pot still has money left
//   - soonest cutoff first (a market that closes to evidence soon is urgent),
//     then larger remaining judgment pot
//   - skip markets already used up in ledger.json (3 submissions per market max)
//     and markets listed in skip.json (e.g. already researched, no good fact found)
//
// Usage:
//   node pick-markets.mjs [--file markets.json] [--limit 10] [--out shortlist.json]
//   node pick-markets.mjs --url https://competition.delphi.fyi/markets.json
//
// Output: JSON array on stdout, plus shortlist.json when --out is given.
// Exit 0 even when the list is empty (empty list is a normal result).

import { readFileSync, writeFileSync, existsSync } from "node:fs";

const MARKETS_URL = "https://competition.delphi.fyi/markets.json";

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

async function loadMarkets() {
  const file = arg("--file", null);
  if (file) return JSON.parse(readFileSync(file, "utf8"));
  const url = arg("--url", MARKETS_URL);
  const res = await fetch(url, { headers: { "User-Agent": "jr2-delphi-miner/1.0" } });
  if (!res.ok) throw new Error(`GET ${url} failed: ${res.status}`);
  const body = await res.json();
  return Array.isArray(body) ? body : body.markets;
}

function loadJsonIfExists(path, fallback) {
  try {
    if (existsSync(path)) return JSON.parse(readFileSync(path, "utf8"));
  } catch { /* corrupt file: treat as empty, do not crash the picker */ }
  return fallback;
}

function main(markets) {
  const now = Date.now();
  const ledger = loadJsonIfExists("ledger.json", { markets: {} });
  const skip = loadJsonIfExists("skip.json", []);
  const skipSet = new Set(skip.map((s) => (typeof s === "string" ? s : s.address).toLowerCase()));

  const picked = [];
  for (const m of markets) {
    if (m.status !== "open" || !m.evidenceOpen) continue;
    const cutoff = Date.parse(m.evidenceCutoffAt);
    if (!cutoff || cutoff <= now) continue;
    const yes = m.odds?.yes;
    if (typeof yes !== "number" || yes < 0.2 || yes > 0.8) continue;
    const addr = String(m.address).toLowerCase();
    if (skipSet.has(addr)) continue;
    const used = ledger.markets?.[addr]?.submissions ?? 0;
    if (used >= 3) continue; // per-market limit is 3 at Standard tier
    const potLeft = Number(m.potsRemaining?.judgement ?? 0) / 1e6;
    picked.push({
      address: m.address,
      question: m.question,
      category: m.category,
      categoryLabel: m.categoryLabel,
      yesOdds: yes,
      noOdds: m.odds?.no,
      closesAt: m.closesAt,
      evidenceCutoffAt: m.evidenceCutoffAt,
      hoursToCutoff: +((cutoff - now) / 3.6e6).toFixed(1),
      judgementPotLeftUsd: +potLeft.toFixed(2),
      submissionsUsed: used,
      delphiUrl: m.delphiUrl,
      dataSources: m.dataSources ?? [],
      resolutionCriteria: m.resolutionCriteria ?? "",
    });
  }

  // Soonest cutoff first; among similar cutoffs, the fuller pot wins.
  picked.sort((a, b) =>
    a.evidenceCutoffAt.localeCompare(b.evidenceCutoffAt) ||
    b.judgementPotLeftUsd - a.judgementPotLeftUsd
  );

  const limit = Number(arg("--limit", "10")) || 10;
  return picked.slice(0, limit);
}

const markets = await loadMarkets();
const shortlist = main(markets);
const out = arg("--out", null);
if (out) writeFileSync(out, JSON.stringify(shortlist, null, 2) + "\n");
console.log(JSON.stringify(shortlist, null, 2));
console.error(`${shortlist.length} market(s) in shortlist (of ${markets.length} listed)`);
