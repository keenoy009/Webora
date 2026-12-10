# Webora — AI Website Builder

Webora is an AI-powered website builder built with the MERN stack. Describe your website in plain English and the AI generates a complete, responsive website in seconds. Edit text directly on the live preview, save your projects, and publish them to the community.

**Live demo:** https://webora-b1nj.onrender.com

> The demo runs on Render's free tier, so the first request after a period of inactivity can take up to a minute while the server wakes up.

## Features

- AI website generation from a text prompt, with follow-up prompts to refine it
- Upload your own images and have the AI place them in the site
- Visual editor: click any text on the preview and edit it in place
- Undo / redo history for every change
- Responsive preview (desktop, tablet, mobile) and a source code panel
- Auto-generated project titles and descriptions
- Save and manage multiple projects, with live thumbnails
- Download any site as a single HTML file
- Publish projects to a public community gallery
- Credit system: 15 free credits on signup, 1 credit per generation (refunded if a generation fails)
- JWT authentication with hashed passwords

## Tech stack

| Layer    | Tools                                                   |
| -------- | ------------------------------------------------------- |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, Lucide icons |
| Backend  | Node.js, Express 5, MongoDB, Mongoose                  |
| AI       | OpenRouter API (OpenAI-compatible SDK)                  |
| Auth     | JWT, bcrypt                                             |
| Hosting  | Render (single web service)                             |

## Project structure

```
Webora/
├── client/                 # React + Vite frontend
│   ├── public/
│   └── src/
│       ├── components/     # Shared UI (Navbar)
│       ├── context/        # Auth context
│       ├── lib/api.js      # Axios instance (base URL + auth header)
│       ├── pages/          # Home, Auth, Editor, Projects, Community, Pricing
│       └── editorScript.js # Script injected into the preview for in-place editing
├── server/                 # Express API
│   ├── controllers/        # Auth, generation, projects
│   ├── middleware/         # JWT auth, credit checks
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
| `AI_MODEL`           | server | no       | OpenRouter model id (default `google/gemma-4-31b-it:free`)         |
| `CLIENT_URL`         | server | no       | Comma-separated CORS origins, only if the client is hosted elsewhere |
| `VITE_API_URL`       | client | no       | API origin, only if the API is hosted on a different domain        |

## Deployment (Render)

The app deploys as one Render web service: Express serves the API under `/api` and the built React app for every other route.

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and select the repository. Render reads `render.yaml`.
3. Enter `MONGODB_URI` and `OPENROUTER_API_KEY` when prompted (`JWT_SECRET` is generated automatically).
4. In MongoDB Atlas, under **Network Access**, allow connections from `0.0.0.0/0` so Render can reach the database.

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
| POST   | `/api/generate`             | yes  | Generate or update a website     |
| GET    | `/api/projects`             | yes  | List your projects               |
| POST   | `/api/projects`             | yes  | Save a project                   |
| GET    | `/api/projects/:id`         | no   | Get a project                    |
| PUT    | `/api/projects/:id`         | yes  | Update your project              |
| PUT    | `/api/projects/:id/publish` | yes  | Publish your project             |
| DELETE | `/api/projects/:id`         | yes  | Delete your project              |
| GET    | `/api/community`            | no   | List published projects          |
| GET    | `/api/health`               | no   | Health check                     |

## License

This project is for educational purposes.
