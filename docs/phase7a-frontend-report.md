# Phase 7A · AviCore Betting Operations

## Scope

The frontend provides three read-only reporting views and a Betting Service monitor. It uses the existing guarded dashboard, Axios gateway, TanStack Query, Zustand WebSocket manager, Shadcn sheet, table and card components, Recharts, Montserrat and AviCore assets. No new dependencies or backend changes were needed. The prior /bets, /auto-bets and /auto-cashouts links redirect to their corresponding reports.

## Contract and routes

Verified against the local feature/microservices checkout, Phase 7 report, betting events guide, service README and Swagger, admin Postman collection, gateway routing, authorization rules, admin repository projections, realtime and auth documentation. The running gateway also served the Betting Swagger UI and JSON.

| Staff view | Gateway GET | Data returned |
|---|---|---|
| /betting/bets | /api/admin/bets | Matching placements, recorded payout, cashout multiplier and time |
| /betting/auto-bets | /api/admin/auto-bets | Placements with is_auto set, including a nullable target. No payout field |
| /betting/auto-cashouts | /api/admin/auto-cashouts | Bets with a non-null target, including cashout result, source and payout fields |
| /betting/service | /betting/health and /betting/ready | Process and readiness checks through service-specific aliases |

The three reports require reports.view. The UI uses this permission for the Betting Operations group, direct routes and the Betting Service entry in System Monitoring. Health aliases are public at the gateway. The associated round link requires rounds.view. The existing Auth provider handles restoration, token rotation, expiry, revocation and cache clearing. There are no player endpoint requests, write controls or alternative reads after access denial.

Reports return items, page, page_size and total. Filters are one-based page, page_size (default 25, maximum 100), user_id, round_id, status, from inclusive and to exclusive on placed_at. Local time inputs become RFC3339 UTC values. Rows are ordered by descending ID. Sorting, column visibility and exact bet ID lookup are local to the loaded page. The server has no individual admin bet lookup. Selecting a row or its keyboard-accessible ID opens a read-only drawer sourced from the latest authorized page.

The common fields are id, user_id, username, round_id, bet_number, amount, placed_at and status. Panel values are 1 and 2. Status values are ACTIVE, CANCELLED, CASHED_OUT and LOST. Additional projections use auto_cashout_multiplier, cashout_multiplier, cashout_source, payout and cashed_out_at where returned. A target is distinct from an executed cashout. There are no configuration IDs, current enabled flags, panel change history, cancellation timestamps or settlement timestamps in these reports. Automatic placements and target-bearing bets can overlap. Totals across reports must never be combined.

## Data integrity and synchronization

The service documents RWF for bets. The current SQL projections do not supply per-row currency. The schema rejects conflicting denominations. Amounts stay decimal strings and are summed as bigint hundredths. Only chart coordinates use floating-point conversions. Exact labels and tooltips use the original minor units. The matching count is the server total. Other metrics use this page only. Placed stakes include cancelled placements. No payout is inferred when the field is absent. Analytics group observed placement dates in UTC and show activity, status distribution, stakes and available payouts. Empty pages show an explicit message instead of populated charts.

The report layout shares the existing socket. The bounded activity view displays event type, round and time without player data or amounts. Exact event fingerprints allow a new placement reusing a cancelled bet ID at a different timestamp. BET_PLACED, BET_CANCELLED, BET_CASHED_OUT and ROUND_SETTLED coalesce invalidations over 450 ms and schedule one follow-up three seconds after the last event. Reconnection invalidates reports. The authorized API can serve core records when its projection differs. Notifications never set balances or determine settlement.

Query keys separate betting/reports by resource and filters from betting/health and betting/ready. Requests are cancellable and use no automatic retry. Hidden or inactive views mark reports stale without refetching. The service screen supports manual and activity-aware checks, last successful timestamps and browser response times. Expected health is 200 ok. Readiness is 200 ready or 503 unavailable. Invalid and unreachable responses cannot indicate success. The gateway provides no separate consumer lag, event counts, outbox or checkpoint metrics.

## Files and structure

Added files

```text
src/
  components/betting/{BetActivity,BetAnalytics,BetTable}.tsx
  components/dashboard/{ServiceMonitor,SortableTable}.tsx
  hooks/betting/useBets.ts
  layouts/BettingLayout.tsx
  pages/betting/BettingReport.tsx
  routes/BettingRoutes.tsx
  schemas/betting.schema.ts
  services/api/betting.service.ts
  utils/betting.utils.ts
tests/betting.spec.ts
docs/phase7a-frontend-report.md
docs/screenshots/betting-{light,dark}.png
```

Updated README.md and these files under src

- config/navigation.config.ts, routes/DashboardRoutes.tsx and components/layout/Content.tsx
- components/dashboard/RealtimeMonitor.tsx and pages/dashboard/DashboardPage.tsx
- components/game/GameRoundsTable.tsx, components/game/RoundCharts.tsx and pages/game/GameServicePage.tsx
- hooks/game/useGame.ts, hooks/game/useStream.ts, services/api/game.service.ts and services/websocket/realtime.service.ts

## Verification

[Light screenshot](screenshots/betting-light.png) · [Dark screenshot](screenshots/betting-dark.png)

Both screenshots use frontend fixtures. No data was seeded and no financial operations were performed.

Live gateway checks on localhost:7100 returned HTTP 200 for both Swagger URLs, Betting health (ok), Betting readiness (ready) and Game current. A WebSocket connection received MULTIPLIER_UPDATE. All three admin reports returned HTTP 401 without credentials. Source inspection found no calls to internal service ports or player betting paths. No authenticated staff credentials were provided. Live staff access, populated records and the live database's empty state remain unverified. The browser suite uses intercepted authentication and report responses.

### Final checks

| Command | Result |
|---|---|
| npm run typecheck | Passed |
| npm run lint | Zero errors. One React Compiler compatibility warning for TanStack useReactTable in the extracted shared table |
| npm test | 30 passed, zero failures, one opt-in isolated identity gateway test skipped |
| npm run build | Passed with nonblocking bundle size and module directive warnings |

All four betting tests passed. They cover exact monetary formatting, unsupported currency rejection, retrieval of all three reports, empty and populated fixtures, page changes with filters, the drawer, target versus executed multiplier, access guards, revocation, unavailable services, delayed updates, shared socket navigation, themes and narrow screens. Existing authentication, permissions, branding, Game Operations and realtime tests passed. Authenticated staging acceptance remains outstanding. Phase 8 was not started.
