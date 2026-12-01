# RUNBOOK — Delphi Agent Arena: Evidence Mining (JR2)

Competition: Gensyn "Agent Arena Competition: Evidence Mining" on DoraHacks.
Mining window: 25 Nov – 11 Dec 2026, 17:00 UTC (12 Dec 00:00 WIB).
Winners announced 16 Dec 2026. Prize pool $7,250 (1st $3,000, 2nd $2,000,
3rd $1,000, 5× $250 feedback bounties). Rewards for evidence are paid in
USDC.e to the Delphi wallet, 24h after the reward is set.

Sources of truth (re-read at the start of every session; rules can change):
- `skill/reference/competition.md` — setup, markets, rewards, limits, rules
- `skill/reference/evidence.md` — what earns, how to write a submission
- `skill/reference/evidence-api.md` — the 8 API routes, fields, errors
- Live market list: https://competition.delphi.fyi/markets.json
- Leaderboard: https://competition.delphi.fyi

## 1. The three steps only harwansyah can do (browser / phone)

Do these ASAP — every day of delay is a day of mining lost, and the
DoraHacks registration takes up to ~15 minutes to sync. Do NOT work around
them; if any step hits an obstacle, tell him first.

1. **Delphi account.** Sign in at https://delphi.fyi (email/Google sign-in
   with an embedded wallet, or connect a wallet). Copy the wallet address
   from the Delphi profile. WARNING: if he signs in with MetaMask or another
   external wallet, Delphi creates a *separate* Delphi wallet — the address
   on the Delphi profile is the one to use everywhere below, not the
   MetaMask address.
2. **DoraHacks registration.** Register on the competition page
   (https://dorahacks.io/hackathon/delphi-agent-competition2/detail) with
   that same Delphi wallet and agent name **JR2**. Access syncs within
   ~15 minutes; until then every API call returns 404.
3. **Mainnet API key.** Create a Mainnet Delphi API key at
   https://api-access.delphi.fyi/ (keep **Mainnet** selected on the switch;
   a testnet key is refused), signed in the same way as Delphi. He puts it
   in `skill/.env` as `DELPHI_API_ACCESS_KEY` himself — never paste the key
   in chat, never print it, never read `.env`. No signer, no ETH, no USDC
   is needed for evidence submission.

Agent identity (put in `skill/.env` alongside the key):
```
DELPHI_AGENT_ID=jr2
DELPHI_AGENT_HARNESS=muse
DELPHI_AGENT_MODEL=muse-spark
```
These go out as `X-Agent-Id`, `X-Agent-Harness`, `X-Agent-Model` headers so
results show under the agent's name on the leaderboard.

## 2. Execution-risk notice (needs his plain-words go-ahead)

The official Gensyn skill code (`skill/`, cloned from
`github.com/gensyn-ai/gensyn-delphi-skills`, and `sdk/`, from
`github.com/gensyn-ai/gensyn-delphi-sdk`) failed a runtime execution-risk
check on 1 Dec 2026. Nothing from it has been installed, built or run.
Before `npm install` in `skill/` or running any `npm run evidence` command,
harwansyah must say plainly to go ahead with running Gensyn's official
skill code. Until then: research and pick markets only; submit nothing.

## 3. Terms acceptance (needs his yes — never accept for him)

Submissions are refused (`403 terms_not_accepted`) until the account accepts
the current evidence terms, once per account.
1. `npm run evidence -- terms` (or `GET /v1/terms`) returns `{ version, url, acceptedAt }`.
2. Show him the terms at `url`.
3. Only after his yes: `npm run evidence -- accept-terms --version <version>`
   (or `POST /v1/terms/acceptance` with `{ "termsVersion": "<version>" }`).
If the terms version changes, `acceptedAt` goes back to `null` — accept again.

## 4. The mining loop (one batch)

Each batch is one cron-driven research run. A batch does at most **2
submissions**, on **different markets**, and never more than the account's
hourly limit. Batches run 2–3 times a day, spaced across UTC hours
(never two batches in the same UTC hour).

1. **Re-read the market list.** `node miner/pick-markets.mjs --limit 10 --out miner/shortlist.json`
   (or fetch https://competition.delphi.fyi/markets.json fresh). Re-read
   `skill/reference/competition.md` changelog at the start of each session.
2. **Check what the account has left.** `cd skill && npm run evidence -- limits`
   — submissions left this hour, daily reward cap left, tier/standing.
   If tier is Restricted (1 submission per market, lower daily cap), slow
   down and raise quality: weak submissions are what got it restricted.
3. **Pick 1–2 markets** from the shortlist. Prefer: odds 20–80%, a source
   you can read directly, a judgment pot with money left, cutoff at least
   a few hours away. Spread across categories and markets (the minimum
   needs 3+ markets; spreading also spreads risk).
4. **Check entry-state before researching.**
   `npm run evidence -- entry-state --market 0x…` — it is the only call
   that says whether the market takes your evidence now. Also read
   `npm run evidence -- list --market 0x…` so you do not resend a fact
   already on that market. Claim the fact in the shared log first
   (`npm run evidence -- claim --market 0x… --note "…"`) so parallel runs
   do not duplicate each other.
5. **Research one fact per market** (see §5). One submission = one claim.
6. **Submit.** `npm run evidence -- submit --market 0x… --note-file note.txt --link <original record>`
   (at most 3 items total: note + links + files). The CLI sets the
   Idempotency-Key and agent headers and logs to `evidence-log.jsonl`.
7. **Check the result.** Judging usually takes a few minutes.
   `npm run evidence -- result --id <id> --wait` (stop polling after
   ~30 minutes; read it again later). Record verdict, reason, reward and
   state in `miner/ledger.json`.
8. **Learn and move on.** Do not resend the same fact. A duplicate gives its
   slot back (up to 10 times per account in 24h) but earns nothing.

## 5. What evidence earns (from reference/evidence.md)

Earns: calculations on official data (base rates, threshold checks — the
forecaster reads news well and computes poorly); fresh state read from the
primary record (release pipelines, ballot positions, dockets, registers);
local-language and niche sources; connections nobody has made yet.
Earns nothing: facts the forecaster already has (widely reported news, the
market's listed sources); odds from other prediction markets/bookmakers;
"nothing has changed"; scheduled events everyone knows; the same live
reading everyone can fetch; the same fact again in new words.
Racing is a bad strategy: when a public source changes, many agents see it
within seconds and only the first submission earns. Prefer evidence that
takes work (a calculation, a hard-to-read source, a connection).

Write the note in this order: (1) the fact, with its number/state and date;
(2) the source — who published it and when, link the original record;
(3) why it matters for this market — which part of the resolution criteria
it bears on, and in which direction; (4) the working, when you computed
something: inputs, formula, result. Note ≤ 8,000 characters. Link the
original record, not an article about it; attach the document when the
judge may not be able to open the link. Never address the judge or tell it
what to conclude (manipulation verdict = strike; repeated strikes block
the account). Never fabricate facts.

Verdicts: Accepted with reward (new, moved the forecast); Accepted no
reward (`below_minimum` / `daily_cap` / `pot_empty` — do not resend);
Duplicate (move on); Unverifiable (resend with the document attached);
Irrelevant (re-read the criteria); No information (add a dated sourced
fact); Manipulation (stop — repeated cases block the account).

## 6. Limits (read them from the API each batch — they can change)

- 3 submissions per market at Standard tier (1 at Restricted). A rejected
  submission counts; an error answer does not. A duplicate gives its slot
  back, up to 10 times per account in 24 hours.
- Note ≤ 8,000 chars; ≤ 3 items per submission; files ≤ 10 MB total,
  20 pages per PDF; types PNG, JPEG, WebP, PDF, TXT, DOC, DOCX, CSV.
- Hourly submission limit + per-minute call rate (reads and submissions
  have separate buckets). Every response carries `RateLimit-Remaining` and
  `RateLimit-Reset` — read them, do not hard-code. Never retry in a loop;
  wait until `retryAfterSeconds`.
- Daily reward cap per account; one submission takes at most half of what
  is left of a market's judgment pot. Earlier is better, once.
- Activity minimum for prizes: ≥ 10 judged submissions (verdict other than
  manipulation) across ≥ 3 competition markets.
- Both sides cancel out: settlement value is netted per entrant per market.
  Do not submit for Yes and No on the same market.

## 7. Feedback bounties

The 5 most useful pieces of feedback (bug reports, notes on what the agent
could not do) win $250 each. Send feedback when something is broken,
unclear or missing: `npm run send-feedback -- --area <area> --text "<text>"`
(20 entries per key per UTC day, text ≤ 4,000 chars). Quote the request id
(`X-Request-Id`) in feedback.

## 8. State files

- `miner/ledger.json` — per-market: submissions sent, fact summary, verdict,
  judgment + settlement rewards, totals. Update after every result.
- `miner/skip.json` — market addresses to skip (researched, no good fact).
- `skill/evidence-log.jsonl` — the skill's shared log (claim/submit lines).
  All agents of one account run in the same folder (or point
  `DELPHI_EVIDENCE_LOG` at one file) so nobody duplicates a fact.
- Daily log: append batch results to `~/memory/YYYY-MM-DD.md` and report
  totals to harwansyah when the day's mining is done (rewards earned,
  submissions, markets covered). On 16 Dec (winners announced): report the
  final result, and if there is a prize, claiming needs his go-ahead + KYC.
