# Smart Fitness & Nutrition — SFNE Website

React + Vite marketing site for the SFNE smart fitness ecosystem, including a
complete authentication area wired to the SFNE backend.

## Stack

- React 18 + React Router 6
- Vite 5
- Plain CSS (`src/index.css`) with Arabic RTL / English LTR support
- SFNE Auth API: `https://sfeg-system.runasp.net`

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve dist/ with the API proxy enabled
```

### Environment

Copy `.env.example` to `.env` only if you need to override the API origin.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE` | *(empty)* | Empty means “use the same-origin proxy”. Set to `https://sfeg-system.runasp.net` only when that API sends CORS headers. |

The backend currently does **not** send `Access-Control-Allow-Origin` and
answers `OPTIONS` with `405`, so browser calls to it fail with a CORS error.
To keep the site usable, auth requests go through a same-origin proxy:

- **Vite dev / preview:** `server.proxy` and `preview.proxy` in `vite.config.js`
- **Vercel:** rewrites in `vercel.json`
- **Netlify:** redirects in `public/_redirects`

Google sign-in is the exception: that button navigates the whole page to the
backend, not through the proxy, because the OAuth correlation cookie must be
stored on the backend domain. The callback then returns to
`/auth/google-callback` with the tokens.

If you deploy somewhere else, proxy `/api/*` and `/Account/*` to the backend, or
ask the backend team to enable CORS and set `VITE_API_BASE`.

## Authentication

### Pages and routes

| Route | Page |
| --- | --- |
| `/login`, `/auth/login` | Email/password login + Google sign-in |
| `/register`, `/auth/register` | Registration with live password rules |
| `/confirm-email`, `/verify-email`, `/auth/confirm-email` | Email confirmation (supports `?userId=...&code=...`) |
| `/forgot-password`, `/auth/forgot-password` | Request password-reset code |
| `/reset-password`, `/auth/reset-password` | Set a new password with the reset code |
| `/auth/google-callback`, `/google-callback` | Google OAuth callback |
| `/profile`, `/account` | Authenticated account page (route guard) |

`RequireAuth` protects account pages. `GuestOnly` keeps signed-in users away
from login/register. Confirmation and password-reset pages stay public so links
from email work even while another session is active.

### Integrated endpoints

| Method | Endpoint | Used by |
| --- | --- | --- |
| `POST` | `/api/author/login` | Login |
| `GET` | `/api/author/login-google` | Google sign-in redirect |
| `GET` | `/api/author/google-callback` | OAuth fallback callback |
| `POST` | `/api/author/register` | Registration |
| `POST` | `/api/author/confirm-email` | Email confirmation |
| `POST` | `/api/author/resend-confirm-email` | Resend confirmation code |
| `POST` | `/api/author/resend-change-password` | Forgot password |
| `POST` | `/api/author/reset-password` | Reset password |
| `POST` | `/api/author/refresh-token` | Silent token refresh |
| `POST` | `/api/author/revoke-refresh-token` | Logout / revoke |
| `POST` | `/api/author/logout` | Logout |
| `GET` | `/Account/info` | Profile refresh |
| `PUT` | `/Account/info-Update` | Profile update |
| `PUT` | `/Account/change-password` | Change password |

### Session handling

- Access + refresh tokens are stored in `localStorage` when “Remember me” is
  checked, otherwise in `sessionStorage` (tab-only session).
- A queued refresh runs once for concurrent `401` responses, then requests are
  retried with the new access token.
- Expired sessions clear local state, emit `sfne:session-expired`, and send the
  user to `/login` with an explanatory message.
- Logout revokes the refresh token and calls `/logout`, but always clears the
  local session even when the network call fails.
- Backend error codes (`User.InvalidCredentials`, `User.EmailNotConfirmed`,
  `User.InvalidCode`, `User.InvalidJwtToken`, …) are mapped to Arabic/English
  messages in `src/api/errorHandler.js`.

## Project structure

```text
src/
  api/            client (tokens, refresh, proxy base), auth service, error mapping
  context/        AuthProvider (login, logout, refresh, profile)
  pages/auth/     login, register, confirm, forgot, reset, Google callback, profile
  utils/          shared client-side validators
  App.jsx         routes and guards
  data.js         Arabic/English copy
  index.css       layout, auth pages, responsive styles
```

## Screenshots

| Arabic login (desktop) | English login (desktop) |
| --- | --- |
| ![Arabic login](docs/screenshots/01-login-ar-desktop.png) | ![English login](docs/screenshots/02-login-en-desktop.png) |

| Register (desktop) | Confirm email (desktop) |
| --- | --- |
| ![Register](docs/screenshots/03-register-ar-desktop.png) | ![Confirm email](docs/screenshots/04-confirm-email-ar-desktop.png) |

| Forgot password | Reset password |
| --- | --- |
| ![Forgot password](docs/screenshots/05-forgot-password-ar-desktop.png) | ![Reset password](docs/screenshots/06-reset-password-ar-desktop.png) |

| Google callback error | English login (390px) |
| --- | --- |
| ![Google callback error](docs/screenshots/07-google-callback-error-ar.png) | ![English login mobile](docs/screenshots/08-login-en-mobile.png) |

| Register (390px) | Arabic login (390px) |
| --- | --- |
| ![Register mobile](docs/screenshots/09-register-ar-mobile.png) | ![Arabic login mobile](docs/screenshots/10-login-ar-mobile.png) |

## Verification

- `npm run build` passes.
- Manual browser checks cover invalid credentials, unconfirmed login,
  duplicate email, invalid confirmation/reset codes, resend cooldowns, expired
  session redirect, Google error callback, route guards, and AR/EN switching.
- `dist/` is generated by the build; deploy that folder.

## Known limitations

- **Backend CORS / Google OAuth:** the backend returns no CORS headers and its
  Google `redirect_uri` (`https://sfeg-system.runasp.net/signin-google`) is not
  accepted by the OAuth client (`redirect_uri_mismatch`). Both need backend
  configuration; the frontend wiring is complete.
- **Email delivery:** real confirmation/reset emails cannot be read in local
  testing. `POST /register` returns `object: null`, so the `userId` needed by
  `/confirm-email` must come from the emailed link (or a resend response that
  includes it). The page accepts `userId`, `email`, and `code` from the URL,
  route state, or `sessionStorage`.
- **Full authenticated QA:** no confirmed test account was available, so the
  post-login dashboard/profile and server-side revocation were exercised only
  through guards, forced token-expiry, and API error paths.
