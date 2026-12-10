# Webora — AI Website Builder

Webora is an AI-powered website builder built with the MERN stack. Describe your website in plain English and the AI generates a complete, responsive website in seconds. Edit text directly on the live preview, save your projects, and publish them to the community.

**Live demo:** https://webora-b1nj.onrender.com

> The demo runs on Render's free tier, so the first request after a period of inactivity can take up to a minute while the server wakes up.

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

| Layer    | Tools                                                   |
| -------- | ------------------------------------------------------- |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Lucide icons |
| Backend  | Node.js, Express 5, MongoDB, Mongoose                  |
| AI       | OpenRouter (free models with automatic fallback), streamed over server-sent events |
| Auth     | JWT, bcrypt                                             |
| Hosting  | Render (single web service)                             |

## Project structure

```
Webora/
├── client/                 # React + Vite frontend
│   ├── public/
│   └── src/
│       ├── components/     # Navbar, Footer, Toast notifications
│       ├── context/        # Auth context
│       ├── lib/            # API client, streaming client, image compression, constants
│       ├── pages/          # Home, Auth, Editor, Projects, Community, Pricing, 404
│       └── editorScript.js # Script injected into the preview for in-place editing
├── server/                 # Express API
│   ├── controllers/        # Auth, generation, projects
│   ├── services/           # AI model chain, credits ledger, Stripe billing
│   ├── middleware/         # JWT auth, credit checks, rate limiting
│   ├── models/             # User, Project
│   ├── routes/
│   └── index.js            # App entry; also serves client/dist in production
├── package.json            # Root scripts used for building and deploying
└── render.yaml             # Render Blueprint
```

## Getting started

### Prerequisites

- Node.js 20 or newer
- A MongoDB database (for example a free MongoDB Atlas cluster)
- An [OpenRouter](https://openrouter.ai) API key

### Installation

1. Clone the repository

   ```bash
   git clone https://github.com/keenoy009/Webora.git
   cd Webora
   npm run install:all
   ```

2. Create `server/.env` (see `server/.env.example`):

   ```
   PORT=5000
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

4. Open http://localhost:5173. The Vite dev server forwards `/api` requests to the API on port 5000.

### Environment variables

| Variable             | Where  | Required | Description                                                        |
| -------------------- | ------ | -------- | ------------------------------------------------------------------ |
| `MONGODB_URI`        | server | yes      | MongoDB connection string                                          |
| `JWT_SECRET`         | server | yes      | Secret used to sign login tokens                                   |
| `OPENROUTER_API_KEY` | server | yes      | OpenRouter API key                                                 |
| `PORT`               | server | no       | Port for the API (default `5000`)                                  |
| `AI_MODELS`          | server | no       | Comma-separated OpenRouter model ids to try in order (defaults to a built-in list of free models) |
| `STRIPE_SECRET_KEY`  | server | no       | Stripe secret key (`sk_test_...` or `sk_live_...`). Payments are disabled until it is set |
| `STRIPE_WEBHOOK_SECRET` | server | no    | Signing secret of the Stripe webhook endpoint (`whsec_...`)          |
| `APP_URL`            | server | no       | Public URL used for Stripe redirect links (defaults to the request host) |
| `CLIENT_URL`         | server | no       | Comma-separated CORS origins, only if the client is hosted elsewhere |
| `VITE_API_URL`       | client | no       | API origin, only if the API is hosted on a different domain        |

## Deployment (Render)

The app deploys as one Render web service: Express serves the API under `/api` and the built React app for every other route.

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and select the repository. Render reads `render.yaml`.
3. Enter `MONGODB_URI` and `OPENROUTER_API_KEY` when prompted (`JWT_SECRET` is generated automatically).
4. In MongoDB Atlas, under **Network Access**, allow connections from `0.0.0.0/0` so Render can reach the database.

### Enabling payments (Stripe)

1. Create a Stripe account and copy the **secret key** from *Developers → API keys* (start with a test key, `sk_test_...`).
2. In *Developers → Webhooks*, add the endpoint `https://<your-app>/api/billing/webhook` with the events `checkout.session.completed` and `checkout.session.async_payment_succeeded`, then copy its **signing secret** (`whsec_...`).
3. In Render, set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` under *Environment*, then redeploy.
4. In test mode, pay with card `4242 4242 4242 4242`, any future expiry date and any CVC. Switch to live keys when you are ready to take real payments.

Credit pack prices are defined in `server/services/billingService.js`.

To set it up manually instead, create a **Web Service** with:

- Build command: `npm run build`
- Start command: `npm start`
- Health check path: `/api/health`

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
| DELETE | `/api/projects/:id`         | yes  | Delete your project              |
| GET    | `/api/community`            | no   | List published projects (`?q=` search, `?sort=popular`) |
| GET    | `/s/:id`                    | no   | Public page for a published site |
| GET    | `/api/health`               | no   | Health check                     |

## License

This project is for educational purposes.
