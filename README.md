<div align="center">

<img src="client/public/favicon.svg" width="64" height="64" alt="Webora logo" />

# Webora

**Describe a website in plain English and watch AI build it live.**

[![CI](https://github.com/keenoy009/Webora/actions/workflows/ci.yml/badge.svg)](https://github.com/keenoy009/Webora/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)

[**Live demo**](https://webora-b1nj.onrender.com) · [Report a bug](https://github.com/keenoy009/Webora/issues/new?template=bug_report.md) · [Request a feature](https://github.com/keenoy009/Webora/issues/new?template=feature_request.md)

</div>

---

Webora is a full-stack AI website builder built on the MERN stack. Type a prompt, pick a style, and the AI streams a complete, responsive, multi-section website into a live preview. Refine it in chat, edit text in place, keep a version history, and publish it to a shareable link in one click.

> The demo runs on Render's free tier, so the first request after a period of inactivity can take up to a minute while the server wakes up.

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Deployment](#deployment-render)
- [API overview](#api-overview)
- [Contributing](#contributing)
- [License](#license)

## Features

**AI generation**
- Generate a complete, multi-section, responsive website from one prompt
- Six style presets: Modern, Minimal, Bold, Elegant, Playful, Corporate
- **Live streaming**: watch the HTML being written in real time, and stop at any moment
- Automatic **model fallback**: if a free model is rate-limited or busy, the next one takes over
- Long pages are continued automatically when a model hits its output limit
- Follow-up prompts and one-click quick changes ("Add a pricing section", "Switch to a dark colour scheme", ...)
- Upload up to six images (compressed in the browser) that the AI places in the design
- Auto-generated project titles and descriptions

**Editor**
- Click-to-edit text directly on the preview
- Undo / redo history, desktop / tablet / mobile previews inside a browser frame
- Source code panel with copy button, HTML download, open in new tab
- Editable project title, save status indicator, `Ctrl+S` to save, local draft recovery
- **Version history**: a snapshot on every save (last 25), preview any version and restore it in one click

**Publishing & community**
- One-click publish / unpublish with a **public share link** (`/s/:id`) served in a CSP sandbox
- View counter, community gallery with search, "Newest" / "Most viewed" sorting
- **Remix** any published site into your own projects

**Projects dashboard**
- Stats (projects, published, total views, credits), search and filters
- Live thumbnails, duplicate, publish toggle, share link, delete

**Billing & credits**
- 15 free trial credits on signup, 1 credit per AI generation or edit, refunded automatically on failure or stop
- When the trial runs out, an in-app paywall offers one-time **credit packs** (Starter, Pro, Business) paid through **Stripe Checkout**
- Server-side prices, signed Stripe webhooks, and idempotent fulfilment, so credits are granted exactly once
- Append-only credit ledger: every credit added or spent is listed on the Billing page with the running balance

**Account**
- Account page with profile, billing (balance, usage, payment history, credit activity) and security tabs
- Change password, delete account (with password and typed confirmation)
- Redesigned sign-in / sign-up with password strength meter and Caps Lock warning

**Platform**
- JWT auth with bcrypt (8+ character passwords), rate-limited login/signup and generation, one generation per user at a time
- Owners-only access to private projects; Helmet security headers; clean JSON errors; graceful shutdown
- gzip compression and long-term asset caching

## Tech stack

| Layer    | Tools |
| -------- | ----- |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Lucide icons |
| Backend  | Node.js, Express 5, MongoDB, Mongoose, Helmet |
| AI       | OpenRouter (free models with automatic fallback), streamed over server-sent events |
| Payments | Stripe Checkout and webhooks (optional) |
| Auth     | JWT, bcrypt |
| Tooling  | ESLint, GitHub Actions CI, Dependabot |
| Hosting  | Render (single web service) + MongoDB Atlas |

## Architecture

```mermaid
flowchart LR
    U[Browser<br/>React SPA] -- REST + SSE stream --> API[Express API<br/>server/src]
    API -- Mongoose --> DB[(MongoDB Atlas)]
    API -- streamed completions,<br/>model fallback --> OR[OpenRouter]
    API -- Checkout sessions --> ST[Stripe]
    ST -- signed webhooks --> API
    API -- /s/:id sandboxed pages --> V[Visitors]
```

In production one Express process serves the API under `/api`, published sites under `/s/:id`, and the built React client for every other route.

## Project structure

```
Webora/
├── .github/                  # CI workflow, Dependabot, issue and PR templates
├── client/                   # React + Vite frontend
│   ├── public/
│   └── src/
│       ├── components/       # Navbar, Footer, Toast, CreditPacks, PaywallModal
│       ├── context/          # Auth context (session, credits)
│       ├── lib/              # API client, SSE streaming, billing, image compression, preview editor script
│       ├── pages/            # Home, Auth, Editor, Projects, Community, Pricing, Account, 404
│       ├── App.jsx           # Routes (lazy-loaded pages)
│       └── main.jsx
├── server/                   # Express API
│   ├── scripts/check.js      # Smoke test used by CI
│   └── src/
│       ├── config/           # Environment validation, database connection
│       ├── controllers/      # Auth, generation, projects, billing
│       ├── middleware/       # JWT auth, credit checks, rate limiting
│       ├── models/           # User, Project, ProjectVersion, Payment, CreditTransaction
│       ├── routes/           # Route definitions
│       ├── services/         # AI model chain, credit ledger, Stripe billing
│       ├── app.js            # Express app (middleware, routes, static client)
│       └── server.js         # Entry point: HTTP server, DB connection, graceful shutdown
├── package.json              # Root scripts for install, build and deploy
└── render.yaml               # Render Blueprint
```

## Getting started

### Prerequisites

- Node.js 20 or newer (`.nvmrc` pins 22)
- A MongoDB database (for example a free MongoDB Atlas cluster)
- An [OpenRouter](https://openrouter.ai) API key

### Installation

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/keenoy009/Webora.git
   cd Webora
   npm run install:all
   ```

2. Copy `server/.env.example` to `server/.env` and fill in the required values:

   ```
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=a_long_random_secret
   OPENROUTER_API_KEY=your_openrouter_api_key
   ```

3. Start the API and the client in two terminals:

   ```bash
   npm run dev:server
   ```

   ```bash
   npm run dev:client
   ```

4. Open http://localhost:5173. The Vite dev server forwards `/api` and `/s` requests to the API on port 5000.

### Environment variables

| Variable                | Where  | Required | Description |
| ----------------------- | ------ | -------- | ----------- |
| `MONGODB_URI`           | server | yes      | MongoDB connection string |
| `JWT_SECRET`            | server | yes      | Secret used to sign login tokens |
| `OPENROUTER_API_KEY`    | server | yes      | OpenRouter API key |
| `PORT`                  | server | no       | Port for the API (default `5000`) |
| `AI_MODELS`             | server | no       | Comma-separated OpenRouter model ids to try in order (defaults to a built-in list of free models) |
| `STRIPE_SECRET_KEY`     | server | no       | Stripe secret key. Payments stay disabled until it is set |
| `STRIPE_WEBHOOK_SECRET` | server | no       | Signing secret of the Stripe webhook endpoint (`whsec_...`) |
| `APP_URL`               | server | no       | Public URL used for Stripe redirect links (defaults to the request host) |
| `CLIENT_URL`            | server | no       | Comma-separated CORS origins, only if the client is hosted elsewhere |
| `VITE_API_URL`          | client | no       | API origin, only if the API is hosted on a different domain |

## Scripts

Run from the repository root:

| Command               | What it does |
| --------------------- | ------------ |
| `npm run install:all` | Install server and client dependencies |
| `npm run dev:server`  | Start the API with auto-reload (port 5000) |
| `npm run dev:client`  | Start the Vite dev server (port 5173) |
| `npm run lint`        | Lint the client |
| `npm run check`       | Smoke-test the API without a database |
| `npm run build`       | Install production dependencies and build the client |
| `npm start`           | Start the production server |

## Deployment (Render)

The app deploys as one Render web service: Express serves the API under `/api` and the built React app for every other route.

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and select the repository. Render reads `render.yaml`.
3. Enter `MONGODB_URI` and `OPENROUTER_API_KEY` when prompted (`JWT_SECRET` is generated automatically).
4. In MongoDB Atlas, under **Network Access**, allow connections from `0.0.0.0/0` so Render can reach the database.

To set it up manually instead, create a **Web Service** with build command `npm run build`, start command `npm start` and health check path `/api/health`.

### Enabling payments (optional)

Credit packs are built in but stay disabled (the UI shows "Payments launching soon") until Stripe is configured:

1. In the Stripe dashboard, copy the **secret key** from *Developers → API keys* (start with a test key, `sk_test_...`).
2. In *Developers → Webhooks*, add the endpoint `https://<your-app>/api/billing/webhook` with the events `checkout.session.completed` and `checkout.session.async_payment_succeeded`, then copy its **signing secret** (`whsec_...`).
3. In Render, set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` under *Environment*, then redeploy.
4. In test mode, pay with card `4242 4242 4242 4242`, any future expiry date and any CVC.

Credit pack prices are defined in `server/src/services/billingService.js`.

## API overview

| Method | Endpoint                    | Auth | Description                      |
| ------ | --------------------------- | ---- | -------------------------------- |
| POST   | `/api/auth/signup`          | no   | Create an account                |
| POST   | `/api/auth/login`           | no   | Log in                           |
| GET    | `/api/auth/me`              | yes  | Current user and credits         |
| PUT    | `/api/auth/profile`         | yes  | Update display name              |
| PUT    | `/api/auth/password`        | yes  | Change password                  |
| DELETE | `/api/auth/account`         | yes  | Delete account and its projects  |
| POST   | `/api/generate`             | yes  | Generate or update a website (server-sent event stream) |
| GET    | `/api/projects`             | yes  | List your projects               |
| POST   | `/api/projects`             | yes  | Save a project                   |
| GET    | `/api/projects/:id`         | optional | Get a project (owner, or anyone if published) |
| PUT    | `/api/projects/:id`         | yes  | Update your project              |
| DELETE | `/api/projects/:id`         | yes  | Delete your project              |
| PUT    | `/api/projects/:id/publish` | yes  | Publish your project             |
| PUT    | `/api/projects/:id/unpublish` | yes | Unpublish your project         |
| POST   | `/api/projects/:id/duplicate` | yes | Duplicate yours or remix a published one |
| GET    | `/api/projects/:id/versions` | yes | List saved versions              |
| GET    | `/api/projects/:id/versions/:versionId` | yes | Get one version's code |
| POST   | `/api/projects/:id/versions/:versionId/restore` | yes | Restore a version |
| GET    | `/api/billing/config`       | no   | Credit packs and whether payments are enabled |
| POST   | `/api/billing/checkout`     | yes  | Start a Stripe Checkout session for a pack |
| GET    | `/api/billing/verify`       | yes  | Confirm a completed checkout and grant credits |
| GET    | `/api/billing/history`      | yes  | Payments and credit ledger       |
| POST   | `/api/billing/webhook`      | Stripe signature | Stripe webhook receiver |
| GET    | `/api/community`            | no   | List published projects (`?q=` search, `?sort=popular`) |
| GET    | `/s/:id`                    | no   | Public page for a published site |
| GET    | `/api/health`               | no   | Health check                     |

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request, and report security issues privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © keenoy009
