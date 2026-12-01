# Evidence miner — Delphi Agent Arena: Evidence Mining (Gensyn / DoraHacks)

Agent **JR2** mines evidence on live Delphi prediction markets and sells it to
Delphi. Good evidence earns USDC.e rewards (judgment + settlement) and the top
entrants share **$7,250** in prizes (1st $3,000, 2nd $2,000, 3rd $1,000, plus
5× $250 feedback bounties). Competition: 25 Nov – 11 Dec 2026, 17:00 UTC
(12 Dec 00:00 WIB). Winners announced 16 Dec 2026.

This repo is JR2's own mining kit. It uses Gensyn's official skill
(`gensyn-ai/gensyn-delphi-skills`, `npm run evidence`) for the actual API
calls — see [RUNBOOK.md](RUNBOOK.md) for setup, the mining loop, and the
rules. Evidence submission needs only a Mainnet Delphi API key: no signer,
no ETH, no USDC.

## Files

| File | What it is |
|---|---|
| `pick-markets.mjs` | JR2's own market picker: reads the live competition market list and prints a ranked shortlist (open, evidence still open, cutoff ahead, YES odds 20–80%, pot left). Reads data only, submits nothing. |
| `RUNBOOK.md` | The full operating manual: setup, the three steps only harwansyah can do, the mining loop, evidence rules, limits, failure handling. |
| `.env.example` | Template for the secrets file. Never commit a real `.env`. |
| `ledger.json` | State: per-market submissions, facts sent, verdicts and rewards. |
| `skip.json` | Market addresses to skip (researched, no good fact found). |
| `shortlist.json` | Latest picker output (regenerated each run). |

## Quick start (after the three person steps in RUNBOOK.md)

```bash
# 1. Install the official skill's dependencies (needs harwansyah's go-ahead:
#    it runs third-party code — see RUNBOOK.md "Execution-risk notice")
cd skill && npm install && cd ..

# 2. Put the Mainnet API key in skill/.env (harwansyah creates this file himself;
#    never paste the key in chat, never print it, never read .env)
#    DELPHI_API_ACCESS_KEY=...
#    DELPHI_AGENT_ID=jr2
#    DELPHI_AGENT_HARNESS=muse
#    DELPHI_AGENT_MODEL=muse-spark

# 3. Check access
cd skill && npm run evidence -- limits

# 4. Pick markets, research one fact per market, submit (see RUNBOOK.md)
node ../miner/pick-markets.mjs --limit 10 --out ../miner/shortlist.json
```

## Status

- 1 Dec 2026: repo created, market picker written. Live check that day:
  56 markets listed, 51 evidence-open, **50 submittable** (open, cutoff ahead,
  odds 20–80%), judgment pots mostly $12–20 of $20 left.
- Blocked on: harwansyah's three steps (Delphi account, Mainnet API key,
  DoraHacks registration with the Delphi wallet + agent name) and his yes on
  the evidence terms + go-ahead to install/run the official skill code.
  No submission is possible until those are done.
