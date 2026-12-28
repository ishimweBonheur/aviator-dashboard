# AviCore Operations Platform

[Branding and screenshots](docs/branding.md)

React, TypeScript, Vite, Tailwind CSS, Shadcn UI and React Router.

## Local development

Run `npm ci` and `npm run dev`. Start the API gateway and open http://localhost:5173/login with an active staff account. Allow the frontend origin at the gateway when using another port.
Copy `.env.example` to `.env.local` to override the local defaults. Restart Vite after edits.
Vite embeds public configuration at build time. Never put secrets in VITE variables.

| Variable | Local default | Purpose |
| --- | --- | --- |
| VITE_API_URL | http://localhost:7100 | HTTP gateway (`VITE_API_BASE_URL` remains a legacy fallback) |
| VITE_WS_URL | ws://localhost:7100/ws | Public game event stream |

Use HTTPS and WSS gateway URLs for production. Configure the web host to serve index.html for client-side routes.

## Structure

```text
src/
  assets/
    images/
    logos/
    icons/
  pages/
    errors/
    auth/
    dashboard/
    players/
    rounds/
    bets/
    wallets/
    payments/
    transactions/
    reports/
    fairness/
    monitoring/
    responsible-gaming/
    users/
    roles/
    permissions/
    audit-logs/
    settings/
    profile/
  components/
    shared/
    layout/
    auth/
    dashboard/
    players/
    rounds/
    bets/
    wallets/
    payments/
    transactions/
    reports/
    fairness/
    monitoring/
    responsible-gaming/
    users/
    roles/
    permissions/
    audit-logs/
    settings/
    profile/
  layouts/
  routes/
    guards/
  services/
    api/
    auth/
    players/
    rounds/
    bets/
    wallets/
    payments/
    transactions/
    reports/
    websocket/
  hooks/
    auth/
    dashboard/
    players/
    rounds/
    payments/
    shared/
  providers/
  stores/
  types/
  schemas/
  config/
  constants/
  utils/
  lib/

  App.tsx
  main.tsx
  index.css
  vite-env.d.ts
```

Planned modules use .gitkeep until their first implementation. Remove it when adding files.
Use the @/ alias for src imports. Vite, TypeScript and components.json share this mapping.

## Adding a screen

1. Add a PascalCase page ending in Page.tsx to pages/<module>. Compose widgets from components/<module>. Keep Shadcn primitives in components/ui and application-wide components in components/shared.
2. Register the screen in routes/DashboardRoutes.tsx or routes/AuthRoutes.tsx. Update config/navigation.config.ts for sidebar links. The navigation registry maps each report to a gateway resource and required permission codes.
3. Let DashboardLayout render the sidebar, header and content outlet. AuthLayout and ErrorLayout have independent outlets. Unknown URLs redirect home.
4. Put request and response models in types/<module>.types.ts, validation in schemas/<module>.schema.ts and gateway calls in services/<module>/<module>.service.ts.
5. Use camelCase hooks starting with use in hooks/<module>. Use TanStack Query for server state, mutations and invalidation. Keep shared client state in stores/<module>.store.ts only when needed.

## Providers and integration

AppProviders composes theme, query cache, authentication lifecycle and browser routing.
Theme preference persists through the aviator-theme key. Keep typography, colors and layout tokens in src/index.css.
The dashboard owns sidebar state through useLayout.

Import http from @/services/api/http.service and use gateway-relative paths such as /api/auth/me.
Zod validates configuration when the environment module loads. ApiError.status is zero for failures without an HTTP response. Cancellations remain distinguishable.
AuthProvider initializes one in-memory Zustand session before protected content can mount. The login form sends remember_me. The gateway sets a host-only HttpOnly cookie. On reload a single refresh operation returns the access token, session and current permissions. Neither credentials nor profile data are persisted by the application. A non-sensitive pending sign-out flag prevents session restoration after an unconfirmed logout.

Use a browser with Web Locks on localhost or HTTPS. All tabs sharing one frontend origin serialize login, refresh and logout. Each tab obtains its own access token from the gateway. BroadcastChannel distributes session events and deadline updates without broadcasting access tokens. Run only one frontend origin per cookie host. Cross-origin requests require credentialed CORS for the exact frontend origin at both the gateway and Auth Service. Deploy the persistent session migration and matching gateway and service versions together. HTTP 410 on /api/auth/refresh indicates an incompatible deployment.

ProtectedRoute checks an active staff identity. PermissionRoute and PermissionGate apply effective grants. The root opens the first permitted report. The backend remains authoritative. Account changes clear query data. Only GET and HEAD requests explicitly rejected for an expired access token can be replayed once. Reports pause automatic polling after 15 seconds without input or when the tab is hidden. Session expiry is determined by the returned idle and absolute deadlines.

Keep monetary amounts and multipliers as decimal strings.

## Verification

- `npm run build` runs TypeScript project compilation and the Vite production build.
- `npm run lint` runs ESLint.
- `npm run preview` serves the built frontend. Check deep links, mobile navigation, sidebar collapse, independent scrolling and all three theme settings.

Run `npm run typecheck` to check the app and Playwright tests. Run `npm test` with Chrome installed to run the contract tests. The suite uses its own Vite server on localhost:5198. Screenshots go to docs/screenshots. Set CHROME_CHANNEL to choose a different installed Chromium channel.

For the opt-in integration test, configure the disposable identity-test gateway on localhost:27100 with localhost:5198 allowed for credentialed requests. Set AVIATOR_TEST_GATEWAY to isolated before running npm test. This creates a random player only in that temporary environment and tests the real cookie flow. Never point it at shared or production data.

## Staff routes

| Path | Resource or account |
| --- | --- |
| /dashboard | /api/admin/overview, refreshed every 30 seconds |
| /analytics | /api/admin/analytics and daily breakdown |
| /players | /api/admin/users |
| /transactions | /api/admin/wallet-transactions |
| /sessions | Active devices and account-wide sign-out |
| /profile | /api/auth/me |
| /staff, /roles, /permissions, /audit-logs | Matching /api/admin resource |
| /deposits, /withdrawals | Matching /api/admin resource |
| /session, /payments/summary, /config | Read-only session, financial summary and configuration |
| /game/live, /game/status | Protected live monitoring and the existing engine report |
| /game/rounds, /game/rounds/:id | Paginated admin history, charts and round details |
| /game/fairness | Published evidence and explicit backend verification |
| /game/service | Gateway checks for Game Service liveness and readiness |
| /betting/bets | All matching bets with read-only details |
| /betting/auto-bets, /betting/auto-cashouts | Automatically placed bets and bets with cashout targets |
| /betting/service | Betting Service health and readiness |
| /permissions/audit | Security history with before-ID pagination |
| /signup | Opens the staff creation dialog for authorized administrators |
| /signup?type=player | Opens the player registration dialog in the directory |

Use Create staff or Create player from the corresponding directory. Cancel, Escape and Done return to the same directory. The dashboard compares UTC periods of 7, 14 or 30 days. Platform activity and pending counts are current snapshots. Recent transactions are the three latest wallet entries. Dark mode is the default until a preference is saved.

The sidebar and direct route guard use the same permission mapping. Account and round details open from directory rows. A staff administrator selects Operator, Manager or Administrator. Administrator creation uses the dedicated users/admins endpoint. Player creation uses public registration without sending a role or replacing the signed-in staff session.

Use the Roles screen to edit a complete set of permission IDs. A version conflict discards the stale draft and reloads current grants for review. The backend enforces grant restrictions.

Wallet adjustments require a reason and confirmation. Keep the reference when checking an uncertain result against transaction history. Retry the same adjustment from the open panel to reuse its reference. Closing the panel discards the draft.

Filters use local date and time inputs and send UTC timestamps with an exclusive upper bound.

See the [Phase 7A Betting Operations report](docs/phase7a-frontend-report.md) for reporting contracts, data scope and screenshots.

See the [Phase 6A integration report](docs/phase6a-frontend-report.md) for Game Operations, screenshots and verification limits. The previous /rounds and /game/current URLs redirect to /game/rounds and /game/live.

The staff monitoring pages (`/game/current`, `/game/status`, `/rounds` and authorized bet reports) connect to the gateway's public WebSocket stream without sending credentials. On connect or reconnect they reconcile a buffered event window with the current-round snapshot through the gateway. Bet and cashout event notifications refresh only the existing permission-protected reports; the administration dashboard does not expose gameplay or financial controls.

See [frontend realtime integration](docs/frontend-realtime-integration.md) and [Phase 5B report](docs/phase5b-frontend-report.md) for implementation details and verification limits.
