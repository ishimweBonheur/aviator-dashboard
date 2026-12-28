# Phase 6A · AviCore Game Operations

The dashboard now has five read-only staff views. No backend files, deployment settings, game logic, balances, authentication contracts or infrastructure changed.

## Views and access

| Route | What staff can do |
|---|---|
| /game/live | Inspect current and upcoming rounds, event activity, countdown, multiplier, snapshot freshness and latest published settlement |
| /game/rounds | Search by exact ID, page through protected records, filter by status and creation interval, sort the visible page, select columns and inspect charts |
| /game/rounds/:id | Inspect the lifecycle, copy the ID, view authorized amounts and follow settled records to verification |
| /game/fairness | Look up a round, copy published fields and request a backend verdict |
| /game/service | Check liveness and readiness separately, with browser response times, manual refresh and activity-aware intervals |

All five routes require an active staff session and `rounds.view`. The same permission controls the sidebar. This is a frontend access policy for public reads. The backend checks administrative requests. Financial summaries require `reports.view` and returned totals. The UI never retries a denied protected snapshot against the public route. Legacy /rounds and /game/current redirect to their replacements. /game/status remains the separate engine report.

[Light mode](screenshots/game-light.png) · [Dark mode](screenshots/game-dark.png)

Playwright captures the screenshots with synthetic records. They show the AviCore lockup, original sidebar dimensions, semantic chart colors and Montserrat typography. Mobile navigation uses the existing sheet. On narrow screens the data table scrolls horizontally.

## Architecture and file inventory

The existing React Router permission guards, Axios gateway interceptors, TanStack Query client, session cache cleanup, native WebSocket manager and Zustand store remain in use. The frontend previously lacked the requested chart and table packages. package.json and package-lock.json now include @tanstack/react-table 8 and recharts 3. No additional providers or persistent credentials were introduced.

New files and folders

```text
src/
  components/game/{Common,GameRoundsTable,RoundCharts}.tsx
  hooks/game/{useGame,useStream}.ts
  layouts/GameLayout.tsx
  pages/game/{LiveGamePage,GameRoundsPage,RoundDetailsPage,GameFairnessPage,GameServicePage}.tsx
  routes/GameRoutes.tsx
  schemas/game.schema.ts
  utils/game.utils.ts
tests/game.spec.ts
docs/phase6a-frontend-report.md
docs/screenshots/game-{light,dark}.png
```

Updated frontend files include README.md, the two package files, src/index.css, src/config/navigation.config.ts, src/routes/DashboardRoutes.tsx, src/components/layout/{Content,Header,SidebarNav}.tsx, src/components/dashboard/RealtimeMonitor.tsx, src/pages/dashboard/DashboardPage.tsx, src/services/api/game.service.ts, src/services/websocket/realtime.service.ts and src/types/realtime.types.ts. Prior local branding and Phase 5 work remains in the workspace.

## Contract checks

Read-only references included the local Aviator feature/microservices branch, Game Service README, Swagger, Phase 6 and event documentation, session documentation, admin and frontend collections, handlers, repository projections, permission map and serializers. All URLs below are GETs through VITE_API_URL. VITE_WS_URL supplies the public socket. Local defaults use the gateway on 7100.

| Path | Contract and use |
|---|---|
| /api/admin/game/current | Session and rounds.view. Same snapshot serializer as the public read. Used on Live Game |
| /api/game/rounds/current | Public snapshot with running, upcoming, phase, seconds_remaining, optional decimal-string current_multiplier and server_time. Used for reconciliation outside Live Game |
| /api/game/rounds | Array of up to 50 settled records by descending round number. Used for latest publication. A 503 is a failed read |
| /api/admin/rounds | One-based page, page_size up to 100, status, inclusive from and exclusive to in RFC3339. Returns items, total, page, page_size with descending IDs |
| /api/admin/rounds/{id} | round and optional bets.total and totals.wagered, payouts, ggr. Individual bet rows are discarded |
| /api/game/rounds/{id} | Public round status gates evidence retrieval |
| /api/game/rounds/{id}/fairness | Settled record with server_seed_hash, published server_seed, client_seed, nonce and crash_point when available |
| /api/game/rounds/{id}/verify | Explicit user request. Boolean verified decides the result. A false result differs from unavailable evidence, 409, network failure or malformed data. No automatic retry |
| /game/health | HTTP 200 with status ok |
| /game/ready | HTTP 200 with status ready or HTTP 503 with status unavailable. A failed transport never counts as healthy |

Invalid IDs are rejected locally. Missing records, permission failures and service errors have separate UI handling. IDs beyond JavaScript’s safe JSON integer range are rejected. Technical decimals stay as strings. Financial amounts have no currency field in this contract, so the interface displays the returned amounts without inventing a currency. Timestamps use browser-local time. The backend records ended_at at crash. There is no separate settlement timestamp. The protected history projection omits betting_opened_at. Created and betting deadline are labeled separately.

Charts use settled records on the visible page only. Crash history uses round IDs and a zero-based linear axis. Distribution boundaries are 2×, 5× and 10×. Activity groups observed crash dates in local time. No server multiplier filter exists. Exact ID lookup opens a record independently of pagination. No totals are derived from socket traffic.

## Realtime and session lifecycle

The shared layout keeps one socket across game views. Page components load lazily. The manager validates all nine event variants, tracks lifecycle progression and rejects stale ticks with nanosecond timestamps. It bounds buffered events at 128, duplicate fingerprints at 512 and activity at eight. Bet event identity includes type, round and bet ID. The multiplier, event clock and countdown subscribe independently. Disconnects and pending recovery hide live values.

On connect and reconnect, incoming events wait for a fresh snapshot. Only events newer than server_time matching the round ID and number are replayed. A second read resolves uncertain transitions. Continued ambiguity marks the stream unsynchronized. A 30-second silence watchdog triggers reconnection. The transport uses exponential backoff with jitter. There is no durable socket replay or common sequence number, so this cannot reconstruct every missed event.

Query keys under game distinguish current, completed, history with filters, detail, round, fairness, verification, health and ready. Cancellation uses AbortSignal. Settlement invalidates affected queries, with a follow-up history check and bounded publication checks at 1.5, 5 and 12 seconds. A newer settlement replaces pending timers. Responses can lag longer, in which case staff can refresh. No invalidation runs for multiplier ticks.

Protected reads can count as session activity. Automatic reads are gated by visibility and user intent with a short initial loading window. Idle sessions can pause synchronization until interaction. The existing auth provider clears the query cache on grant changes. Route removal releases subscriptions and closes the final socket. Health and readiness show last observed results. No direct broker or database connections exist.

## Operational limits

Readiness covers aggregate dependency and projection checks. Per-consumer lag, broker details, outbox backlog, processed counts, event timestamps, checkpoints and failure diagnostics require an authorized gateway metrics contract with timestamps and scope. The current snapshot has no authoritative per-round bet, player or payout totals. Verification applies to one published record only.

## Live checks

The local gateway returned valid public current, latest history, detail, fairness and verification responses. The frontend schemas accepted them. The sampled verification for round 2228 returned true. Both Game Service aliases returned their expected success bodies. Credentialed CORS preflights allowed Authorization. An anonymous protected current request returned 401. A gateway WebSocket client received multiplier, crash and settlement events, closed and reopened the socket, and a separate schema check found a newly settled ID in the first subsequent history response.

No authenticated live staff credentials were supplied. Successful staff login, protected current, administrative history, financial visibility and session renewal were exercised with isolated browser fixtures only. The optional isolated identity stack was not started. No bets, cashouts or balance changes were executed.

## Final checks and readiness

| Command | Result |
|---|---|
| npm run typecheck | Passed for application and tests |
| npm run lint | Zero errors. One React Compiler compatibility warning for useReactTable. The compiler skips automatic memoization there. Column definitions are module-scoped |
| npm test | 26 passed, one opt-in gateway test skipped, zero failures |
| npm run build | Passed. Vite emitted nonblocking module directive and bundle size warnings. The lazy history chunk was about 137 kB compressed |

Browser coverage includes sign-in, renewal, revocation, expiry, permissions, unauthorized users, mobile layout, theme switching, chart rendering, pagination, decimal preservation, empty and missing records, malformed snapshots, protected denials, verification success and mismatch, service failure, duplicate events, delayed publication, reconnection and cleanup. Fixtures supply staff access and isolated responses. The live probes above used only public reads and an anonymous denial check.

Phase 6A is ready for authenticated staging acceptance. Confirm live role-specific access, session expiry and report values with an authorized test account before production sign-off. No Wallet Service integration was started.
