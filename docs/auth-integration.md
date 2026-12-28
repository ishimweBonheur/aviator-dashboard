# Aviator frontend authentication

## Deployment check

The gateway must route all seven operations to the persistent-session Auth Service. Apply the backend's documented migration 4 and matching Auth Service and gateway releases together. Configure the exact frontend origin on both services for credentialed CORS. Use the same hostname across the frontend and API. Use HTTPS outside localhost.

The frontend reads VITE_API_BASE_URL, defaulting to http://localhost:7100. VITE_API_URL remains a fallback for older development environments. A fresh browser without a session should receive HTTP 401 and INVALID_REFRESH_TOKEN on refresh. HTTP 410 or missing Access-Control-Allow-Credentials causes the retry screen. A healthy /ready response alone does not verify the session routes.

## Gateway contracts

| Method | Path | Behavior |
| --- | --- | --- |
| POST | /api/auth/register | Player registration accepts names, email, password and optional phone. HTTP 201 with generic accepted status leaves the operator session intact. |
| POST | /api/auth/login | Sends email, password and remember_me. Receives an in-memory grant and browser-managed refresh cookie. |
| POST | /api/auth/refresh | Empty body, cookie only. Restores identity and rotates credentials under a Web Lock. |
| GET | /api/auth/me | Synchronizes the current profile and server deadlines. |
| GET | /api/auth/sessions | Lists the signed-in account's sessions at /sessions. |
| POST | /api/auth/logout | Empty body using the session cookie. HTTP 204 completes sign-out. |
| POST | /api/auth/logout-all | Requires confirmation and a valid bearer. HTTP 204 completes account-wide sign-out. |

Staff creation remains in the protected staff directory. The login page has no public signup, role selection or password recovery. Authorized administrators create players from the player directory. The former signup route is a protected redirect into these dialogs.

## Security and lifecycle

The Zustand store is the only source for the in-memory grant. Authentication status determines when protected content can mount. Initializing and pending sign-out hide protected pages. During renewal, requests share the same promise. Anonymous or revoked sessions return to sign-in. A temporarily unavailable gateway presents a retry action. A non-secret pending sign-out marker keeps a failed logout locked through a reload.

The application uses Web Locks for same-origin serialization and BroadcastChannel for sign-out, revocation and activity metadata. Each browser tab rotates the cookie sequentially and receives a separate access JWT. No JWT is broadcast or persisted. Browsers without Web Locks fail closed. Keep all tabs on the same frontend origin.

A short active-input window gates automatic polling and advance renewal. Protected reads explicitly rejected for access expiry can retry once. Financial writes are never automatically replayed. The expiry warning uses the earlier of the returned idle and absolute deadlines. An idle warning does not offer a lifetime extension.

Route guards use a whitelist of internal routes and current permission codes. The account must be active and have a staff role and an allowed administration page. The backend remains authoritative. The permissions utilities support single, any and all checks and role comparison.

## Verification

Run `npm run typecheck`, `npm run lint`, `npm run build` and `npm test`. The suite needs Chrome. Vite uses a separate test cache and port 5198. The normal tests intercept gateway calls. Playwright trace capture is disabled.

For the optional real gateway test, use only a disposable migrated identity stack on localhost:27100 with localhost:5198 allowed at both services. Set AVIATOR_TEST_GATEWAY to isolated. The test registers a random player, checks both sign-out operations, verifies denial of administration access and exercises rotating cookies across two tabs. Privileged UI flows use intercepted fixtures.

| Screenshots | Light | Dark |
| --- | --- | --- |
| Login | [Light](screenshots/login-light.png) | [Dark](screenshots/login-dark.png) |
| Protected staff signup | [Light](screenshots/signup-light.png) | [Dark](screenshots/signup-dark.png) |

## Final source structure

The following directories contain implementation files. Planned empty directories are listed in the main README.

```text
src/
  App.tsx
  index.css
  main.tsx
  vite-env.d.ts
src/assets/images/
  hero.png
src/assets/logos/
  react.svg
  vite.svg
src/components/auth/
  AuthBranding.tsx
  AuthField.tsx
  AuthFooter.tsx
  AuthHeader.tsx
  AuthSecurityBadge.tsx
  LoginForm.tsx
  LogoutAllDialog.tsx
  PasswordInput.tsx
  PasswordStrength.tsx
  PermissionGate.tsx
  SessionExpiryDialog.tsx
  SignupForm.tsx
src/components/dashboard/
  OverviewWidgets.tsx
  RecordActions.tsx
  ReportFilters.tsx
  ReportTable.tsx
  TrendChart.tsx
src/components/layout/
  Content.tsx
  Header.tsx
  Hint.tsx
  PaymentAlerts.tsx
  Sidebar.tsx
  SidebarNav.tsx
  ThemeSwitcher.tsx
  UserDropdown.tsx
src/components/permissions/
  PermissionEditor.tsx
src/components/ui/
  alert.tsx
  badge.tsx
  button.tsx
  card.tsx
  dropdown-menu.tsx
  input.tsx
  label.tsx
  sheet.tsx
  table.tsx
  tooltip.tsx
src/components/users/
  AccountActions.tsx
  CreateAccountDialog.tsx
src/config/
  env.config.ts
  navigation.config.ts
src/hooks/auth/
  useActivity.ts
  useLogin.ts
  useSession.ts
  useSignup.ts
src/hooks/dashboard/
  useOverview.ts
  useReport.ts
src/hooks/shared/
  useLayout.ts
  useTheme.ts
src/layouts/
  AuthLayout.tsx
  DashboardLayout.tsx
  ErrorLayout.tsx
src/lib/
  utils.ts
src/pages/auth/
  LoginPage.tsx
  SignupPage.tsx
src/pages/dashboard/
  DashboardPage.tsx
  OverviewPage.tsx
src/pages/errors/
  ForbiddenPage.tsx
  UnauthorizedPage.tsx
src/pages/profile/
  ProfilePage.tsx
  SessionsPage.tsx
src/providers/
  AppProviders.tsx
  AuthProvider.tsx
  QueryProvider.tsx
  ThemeProvider.tsx
src/routes/
  AppRoutes.tsx
  AuthRoutes.tsx
  DashboardRoutes.tsx
src/routes/guards/
  GuestRoute.tsx
  PermissionRoute.tsx
  ProtectedRoute.tsx
src/schemas/
  auth.schema.ts
  env.schema.ts
src/services/api/
  admin.service.ts
  ApiError.ts
  gateway.ts
  http.service.ts
  management.service.ts
src/services/auth/
  auth.service.ts
  session.service.ts
src/services/reports/
  overview.service.ts
src/stores/
  auth.store.ts
src/types/
  auth.types.ts
  management.types.ts
  navigation.types.ts
src/utils/
  formatMetric.ts
  permissions.ts
```

## File changes

M indicates modified, D indicates removed and ?? indicates new files. This document is also new.

```text
 D src/routes/guards/RequireStaff.tsx
 M .env.example
 M .gitignore
 M package.json
 M package-lock.json
 M README.md
 M src/components/auth/LoginForm.tsx
 M src/components/auth/SignupForm.tsx
 M src/components/dashboard/RecordActions.tsx
 M src/components/layout/Header.tsx
 M src/components/layout/PaymentAlerts.tsx
 M src/components/layout/Sidebar.tsx
 M src/components/layout/UserDropdown.tsx
 M src/components/permissions/PermissionEditor.tsx
 M src/config/env.config.ts
 M src/config/navigation.config.ts
 M src/hooks/auth/useLogin.ts
 M src/hooks/auth/useSession.ts
 M src/hooks/auth/useSignup.ts
 M src/hooks/dashboard/useOverview.ts
 M src/hooks/dashboard/useReport.ts
 M src/pages/auth/LoginPage.tsx
 M src/pages/auth/SignupPage.tsx
 M src/pages/profile/ProfilePage.tsx
 M src/providers/AuthProvider.tsx
 M src/providers/QueryProvider.tsx
 M src/routes/AuthRoutes.tsx
 M src/routes/DashboardRoutes.tsx
 M src/schemas/auth.schema.ts
 M src/services/api/ApiError.ts
 M src/services/api/http.service.ts
 M src/services/auth/auth.service.ts
 M src/stores/auth.store.ts
 M src/types/auth.types.ts
 M src/vite-env.d.ts
 M vite.config.ts
?? docs/screenshots/login-dark.png
?? docs/screenshots/login-light.png
?? docs/screenshots/signup-dark.png
?? docs/screenshots/signup-light.png
?? playwright.config.ts
?? src/components/auth/LogoutAllDialog.tsx
?? src/components/auth/PermissionGate.tsx
?? src/components/auth/SessionExpiryDialog.tsx
?? src/hooks/auth/useActivity.ts
?? src/pages/errors/ForbiddenPage.tsx
?? src/pages/errors/UnauthorizedPage.tsx
?? src/pages/profile/SessionsPage.tsx
?? src/routes/guards/GuestRoute.tsx
?? src/routes/guards/PermissionRoute.tsx
?? src/routes/guards/ProtectedRoute.tsx
?? src/services/api/gateway.ts
?? src/services/auth/session.service.ts
?? src/utils/permissions.ts
?? tests/auth.spec.ts
?? tests/fixture.ts
?? tests/gateway.spec.ts
?? tests/permissions.spec.ts
?? tsconfig.tests.json
```
