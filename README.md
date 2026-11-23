# Dexoryn Labs

Polymarket arbitrage bot + copy trading bot, sold as a SaaS: basic copy trading free, both bots free for 24 hours, monthly plans paid in crypto through NowPayments. Chinese first (English toggle).

## Run locally

```bash
npm install
npm run dev          # site + API on http://localhost:5173
```

Without a NowPayments key, checkout runs in **dev mode**: Billing shows a "simulate payment" button so the whole flow can be tested.

## Deploy

Needs **Node 22.13+** (uses Node's built-in SQLite, no native modules). Runs on any Node host or VPS (not serverless: the database is a file).

```bash
cp .env.example .env   # fill in SITE_URL, SESSION_SECRET, ENCRYPTION_KEY, NowPayments keys
npm install
npm run build
npm start              # serves the site + API on PORT
```

Or with Docker: `docker build -t dexoryn . && docker run -p 5173:5173 --env-file .env -v dexoryn-data:/app/data dexoryn`

Data lives in `data/` (SQLite). Back it up.

## NowPayments

1. In NowPayments, create an API key and an IPN secret.
2. Put them in `.env` (`NOWPAYMENTS_API_KEY`, `NOWPAYMENTS_IPN_SECRET`). Set `NOWPAYMENTS_SANDBOX=true` to test first.
3. `SITE_URL` must be the public https URL. Each invoice tells NowPayments to call `SITE_URL/api/billing/ipn`.

A plan turns on (30 days) only when a correctly signed IPN says `finished` for the right amount. Renewing the same plan extends it; a different plan replaces it from that day. Logic: `server/api.js` → `activate()`.

## Polymarket accounts

Users connect their own Polymarket account in the dashboard (header button, or Settings → Polymarket account):
account type (email/Google, browser wallet, or plain wallet), their Polymarket address, and the private key that signs their orders.
The server checks it with Polymarket (creates or recovers their CLOB API key, reads their USDC balance) before saving.

- Keys and API credentials are stored AES-256-GCM encrypted with `ENCRYPTION_KEY` and never sent back to the browser.
  Set it once (`openssl rand -hex 32`) and back it up: changing or losing it means every user must reconnect.
- Bots only start for users with a connected account. Bots get a signed-in client with `clientFor(user.id)` from `server/pmaccount.js`.
- The server must run in a region Polymarket allows; otherwise connecting fails with a "region" error.

## Plug in the bots

The website never trades. It stores each user's settings and calls two adapter files:

| Bot | File | Called with |
| --- | --- | --- |
| Arbitrage | `server/bots/arbitrage.js` | `start(user, config)`, `stop(user)`, `status(user)` |
| Copy trading | `server/bots/copytrade.js` | `start(user, follows)`, `stop(user, closePositions)`, `status(user)` |

- `user.wallet` is the user's connected Polygon address.
- Arbitrage `config`: `categories`, `minEdge` %, `maxPerMarket`, `dailyLoss`, `minLiquidity` (USDC).
- Copy `follows`: `wallet`, `budget`, `maxPerTrade`, `stopLoss` %. Already limited to the user's plan (free: 1 wallet, trial/paid: 10).
- The API checks plan/trial and wallet before calling `start`. Return `{ ok: true }` on success, then set `INTEGRATED = true` to remove the "engine integration pending" banner.

## Where things are

| What | Where |
| --- | --- |
| Prices, trial length, free limits | `shared/plans.js` (prices are placeholders) |
| All text (Chinese default / English) | `src/i18n/zh.js`, `src/i18n/en.js` |
| Colours (one block) | top of `src/styles.css` |
| Product video slot | `VideoSlot` in `src/sections/Closing.jsx` (swap the placeholder for a `<video>`) |
| Polymarket data for the free tools | `server/polymarket.js` (public APIs, cached server‑side) |

## Live vs simulated

- **Live (real Polymarket data):** free tools (gap scanner, multi‑outcome scanner, whale tracker, leaderboard, wallet lookup), the home ticker, live stats, the opportunity list in the arbitrage bot page and the leaderboard in copy trading.
- **Simulated and labelled as such:** the demo desks (paper trading) and the hero diagram.

No Google Fonts or blocked CDNs are used (fonts are self‑hosted), and Polymarket is fetched by the server, so the site works for users in mainland China.
