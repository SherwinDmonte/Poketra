<p align="center">
  <img
    src="./client/public/assets/poketra-logo-wide.png"
    alt="Poketra logo"
    width="620"
  />
</p>

<h1 align="center">Poketra: Riftbound Adventure</h1>

<p align="center">
  A full-stack creature-collecting RPG with persistent exploration, tactical
  turn-based battles, trainer progression, quests, inventory management,
  leaderboards, and a transactional player marketplace.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Express-4-111111?logo=express&logoColor=white" alt="Express 4" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?logo=mongodb&logoColor=white" alt="MongoDB with Mongoose 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/tests-35_passing-22C55E" alt="35 backend tests passing" />
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#gameplay">Gameplay</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#api-reference">API reference</a>
</p>

<p align="center">
  <img
    src="./docs/screenshots/dashboard.jpg"
    alt="Poketra Command Center dashboard with trainer progression and companion"
    width="1100"
  />
</p>

## Overview

Poketra is a MERN-stack adventure game with a responsive dark-fantasy interface. Trainers create an account, choose a starter, explore a Gen I–III encounter pool, capture and develop a roster, fight persistent battles, complete rotating objectives, manage supplies, and trade companions.

All game state is authored and validated by the Express API and persisted in MongoDB — captures, rewards, battles, item use, purchases, and transfers are not visual-only simulations.

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="./docs/screenshots/login.jpg" alt="Poketra trainer login gateway" />
      <br />
      <sub><b>Trainer Gateway</b> — branded authentication with a responsive
      dark-fantasy entry screen.</sub>
    </td>
    <td width="50%">
      <img src="./docs/screenshots/dashboard.jpg" alt="Poketra Command Center dashboard" />
      <br />
      <sub><b>Command Center</b> — live progression, currency, roster health,
      quests, rewards, and deployment shortcuts.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/screenshots/explore.jpg" alt="Poketra persistent wild Abra encounter" />
      <br />
      <sub><b>Shrouded Wilds</b> — a resumable encounter with server-authored HP
      and an expedition log.</sub>
    </td>
    <td width="50%">
      <img src="./docs/screenshots/battle.jpg" alt="Poketra turn-based battle between Pikachu and Machop" />
      <br />
      <sub><b>Obsidian Arena</b> — persistent turn-based combat with combatant
      telemetry and revision-safe commands.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="./docs/screenshots/collection.jpg" alt="Poketra searchable Pokémon collection vault" />
      <br />
      <sub><b>Pokédex Vault</b> — search, sort, filter, favorite, and inspect
      every owned companion.</sub>
    </td>
    <td width="50%">
      <img src="./docs/screenshots/marketplace.jpg" alt="Poketra marketplace with live trainer listings" />
      <br />
      <sub><b>Aether Market</b> — browse, list, recall, and purchase
      trainer-owned companions.</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img
    src="./docs/screenshots/settings.jpg"
    alt="Poketra game settings for motion, sound, and navigation"
    width="900"
  />
  <br />
  <sub><b>Game Settings</b> — device-local audio, effects, motion, and
  navigation preferences.</sub>
</p>

## Gameplay

```mermaid
flowchart LR
    A[Create trainer] --> B[Choose starter]
    B --> C[Explore wilds]
    C --> D[Weaken and capture]
    D --> E[Build and heal roster]
    E --> F[Enter the arena]
    F --> G[Earn XP, coins, and quest progress]
    G --> H[Shop and marketplace]
    H --> C
```

### Trainer journey

1. Register a trainer, select an avatar, and choose Bulbasaur, Charmander, or Squirtle.
2. Enter the Shrouded Wilds and encounter a random species from National Pokédex IDs 1–386.
3. Weaken the target, choose a ball type, and make a guarded capture attempt.
4. Organize the collection — set favorites, nicknames, inspect moves and evolution requirements, heal companions with items.
5. Start or resume an arena battle. Choose moves based on PP, type, HP, speed, and matchup effectiveness.
6. Earn trainer XP, Pokémon XP, coins, wins, activity records, and quest progress.
7. Buy supplies, claim rotating rewards, compare rankings, and exchange companions through the marketplace.

### Rules and progression

| System | Behavior |
|---|---|
| Starting balance | 500 coins |
| Starting inventory | 5 Poké Balls, 3 Potions |
| Wild pool | National Pokédex IDs 1–386 |
| Encounter lifetime | 30 minutes per browser tab |
| Battle lifetime | 2 hours after the latest action |
| Level cap | 100 |
| Daily cache | 100 coins, 3 Poké Balls, and random bonuses |
| Quests | 2 daily + 1 weekly, deterministic rotation |
| Marketplace price range | 10–99,999 coins |
| Leaderboards | Trainer XP, battle wins, collection size |

Supported level-up evolutions can occur automatically. Item, friendship, trade, time-of-day, location, stat-dependent, and branched evolutions are displayed but not applied.

## Key features

### Exploration and collection
- One persistent wild encounter per browser tab with server-authored HP, stats, types, moves, and sprites.
- Capture probability based on remaining HP and ball selection, with action versioning to prevent overlapping resolution.
- Searchable collection with filters (type, generation, field tier, level), sorts, favorites, nicknames, and PokeAPI-backed evolution lineage.

### Battle engine
- One active battle per trainer with server-side persistence and safe refresh/resume.
- Speed-based turn order, STAB, dual-type effectiveness, resistance, and immunity.
- Atomic action claims using battle ID, revision, and expiring command locks.
- Win/loss/flee settlement with HP persistence, XP, coins, level growth, evolution checks, and quest updates.

### Economy and objectives
- Shop with API-defined catalog, prices, and balance validation.
- Inventory with eligible-target potion and Rare Candy use.
- UTC-cycle daily and Monday-reset weekly quests with atomic progress tracking and one-time reward claims.
- Marketplace with transactional buyer debit, seller credit, and Pokémon ownership transfer.

### Interface
- Desktop sidebar (with compact mode), mobile drawer, and mobile bottom navigation.
- Trainer HUD with progress, coins, reward state, audio controls, settings, and profile.
- Runtime Web Audio cues (no audio files or API keys required); user-controlled ambient effects; OS reduced-motion awareness.
- Keyboard focus indicators, dialog focus trapping, Escape dismissal, and live-region notifications.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
      React[React SPA]
      Router[React Router + guards]
      Context[Auth and UI contexts]
      ClientAPI[Axios service layer]
      Audio[Web Audio API]
    end

    subgraph Server
      Express[Express REST API]
      Middleware[JWT + request validation]
      Controllers[Controllers]
      Services[Battle, quest, evolution and lock services]
    end

    Mongo[(MongoDB replica set)]
    PokeAPI[PokéAPI]

    React --> Router
    Router --> Context
    Context --> ClientAPI
    Context --> Audio
    ClientAPI -->|Bearer JSON requests| Express
    Express --> Middleware
    Middleware --> Controllers
    Controllers --> Services
    Services -->|Mongoose transactions| Mongo
    Services -->|Species, move and evolution data| PokeAPI
```

### Consistency model

- The API validates ownership, state, quantities, balance, revisions, and eligibility server-side — no client values are trusted.
- Wild routes include `X-Poketra-Session`, a tab-scoped ID from `sessionStorage`.
- MongoDB transactions keep multi-document mutations consistent.
- Unique/partial indexes enforce one inventory, one starter, one active battle, one active listing, and one quest definition per cycle.
- Battles and encounters use logical expiry plus TTL cleanup.
- PokeAPI reads use timeouts, result caching, shared in-flight deduplication, and a safe move fallback.

### Project structure

```text
poketra/
├── client/
│   ├── public/assets/       # Logo set, favicon, and world artwork
│   ├── src/
│   │   ├── components/      # Shared shell, cards, dialogs, states, imagery
│   │   ├── context/         # Authentication and persisted UI preferences
│   │   ├── hooks/           # Reusable UI and reward behavior
│   │   ├── layouts/         # Authenticated application shell
│   │   ├── pages/           # Routed game screens
│   │   ├── services/        # Axios endpoint adapters
│   │   └── utils/           # Pokémon helpers and sound engine
│   └── vite.config.js       # Vite, Tailwind, port, and local API proxy
├── docs/screenshots/        # Application gallery
├── server/
│   ├── config/              # Environment, items, quests, rewards, type chart
│   ├── controllers/         # HTTP orchestration and transactional workflows
│   ├── middleware/           # Authentication and request validation
│   ├── models/              # Mongoose schemas, constraints, and TTL indexes
│   ├── routes/              # REST route definitions
│   ├── services/            # Battle, evolution, locking, quests, and PokeAPI
│   ├── test/                # Node unit tests
│   ├── utils/               # Transactions, tokens, and progression helpers
│   └── server.js            # API bootstrap
└── README.md
```

## Technology

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite 8 |
| Styling | Tailwind CSS 4, custom dark-fantasy design system |
| Motion | Framer Motion 12 |
| Icons | Lucide React |
| HTTP | Axios with Bearer-token interceptor |
| Backend | Node.js, Express 4 |
| Database | MongoDB via Mongoose 8 |
| Auth | JWT + bcrypt |
| Game metadata | PokéAPI (species, stats, moves, sprites, evolution chains) |
| Audio | Web Audio API (runtime-generated, no files) |
| Testing | Node test runner, Oxlint |

## Data model

| Model | Responsibility |
|---|---|
| `User` | Credentials, avatar, XP, level, coins, record, daily timestamp |
| `Pokemon` | Ownership, identity, stats, moves, HP, nickname, favorite, locks |
| `Inventory` | Balls, potions, Rare Candy (one per trainer) |
| `WildEncounter` | Per-tab target snapshot, HP, status, version, expiry |
| `ActiveBattle` | Combat snapshots, HP/PP, log, revision, lock, settlement |
| `BattleLog` | Permanent completed-battle history |
| `Quest` | Cycle, tracker, progress, claim state, rewards, expiry |
| `Marketplace` | Seller, Pokémon snapshot, price, active state |

> **MongoDB requirement:** Poketra uses multi-document transactions for captures, battles, marketplace transfers, shop purchases, item use, starter assignment, quest claims, and daily rewards. A replica-set deployment (e.g. MongoDB Atlas) is required — standalone MongoDB cannot run these workflows.

## Quick start

### Prerequisites

- Node.js **20.19+** or **22.12+**
- npm
- MongoDB Atlas or another transaction-capable replica set
- Outbound HTTPS access to `https://pokeapi.co`

### 1. Configure and start the API

```bash
cd server
npm ci
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
```

Edit `server/.env`:

```dotenv
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/poketra
JWT_SECRET=replace-this-with-at-least-32-random-characters
JWT_EXPIRES_IN=7d
```

Generate a strong secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Start the server:

```bash
npm run dev
```

### 2. Start the client

```bash
cd client
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Vite proxies `/api` to port 5000, so no client `.env` file is needed locally.

| Endpoint | URL |
|---|---|
| Game client | `http://localhost:3000` |
| API | `http://localhost:5000/api` |
| Health check | `http://localhost:5000/api/health` |

### Client deployment

For a separately hosted API, set `VITE_API_URL` in the client environment:

```dotenv
VITE_API_URL=https://api.your-domain.example/api
```

## API reference

All endpoints require `Authorization: Bearer <token>` unless marked **Public**. Wild encounter endpoints additionally require an `X-Poketra-Session` header.

### Auth

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | **Public.** Register a trainer |
| `POST` | `/api/auth/login` | **Public.** Authenticate |
| `GET` | `/api/auth/me` | Current trainer profile |
| `PUT` | `/api/auth/avatar` | Update avatar |

### Pokémon

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/pokemon/starters` | Starter choices |
| `POST` | `/api/pokemon/choose-starter` | Choose a starter |
| `GET` | `/api/pokemon/collection` | Owned roster |
| `GET` | `/api/pokemon/:id` | Single Pokémon details |
| `PATCH` | `/api/pokemon/:id/favorite` | Toggle favorite |
| `PATCH` | `/api/pokemon/:id/nickname` | Set or clear nickname |
| `GET` | `/api/pokemon/:id/evolution` | Evolution lineage |

### Inventory and shop

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/inventory` | Current supplies |
| `POST` | `/api/inventory/use-potion` | Heal a Pokémon |
| `POST` | `/api/inventory/use-rarecandy` | Level up a Pokémon |
| `GET` | `/api/shop` | Item catalog |
| `POST` | `/api/shop/buy` | Purchase items |

### Wild encounters

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/wild/active` | Resume current encounter |
| `GET` | `/api/wild/encounter` | Resume or create encounter |
| `POST` | `/api/wild/weaken` | Weaken attempt |
| `POST` | `/api/wild/catch` | Capture attempt |
| `POST` | `/api/wild/run` | Flee encounter |

### Battles

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/battle/active` | Resume current battle |
| `POST` | `/api/battle/start` | Start or resume a battle |
| `POST` | `/api/battle/turn` | Execute a turn |
| `POST` | `/api/battle/flee` | Retreat |
| `GET` | `/api/battle/history` | Last 20 results |

### Rewards, quests, marketplace, and leaderboard

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/rewards/daily-status` | Daily reward availability |
| `POST` | `/api/rewards/daily` | Claim daily cache |
| `GET` | `/api/quests` | Current quest cycles |
| `POST` | `/api/quests/:id/claim` | Claim completed quest |
| `GET` | `/api/marketplace` | Latest 50 listings |
| `GET` | `/api/marketplace/my-listings` | Own listings |
| `POST` | `/api/marketplace/list` | List a Pokémon |
| `DELETE` | `/api/marketplace/:id` | Recall a listing |
| `POST` | `/api/marketplace/:id/buy` | Purchase a listing |
| `GET` | `/api/leaderboard?sort=xp\|wins\|pokemon` | Top 50 + own rank |
| `GET` | `/api/health` | **Public.** Health check |

All error responses use `{ "message": "..." }` with appropriate `4xx` status codes.

## Scripts

| Directory | Command | Purpose |
|---|---|---|
| `server` | `npm run dev` | Start API with watch mode |
| `server` | `npm start` | Start API |
| `server` | `npm test` | Run unit tests |
| `client` | `npm run dev` | Start Vite dev server |
| `client` | `npm run build` | Production build |
| `client` | `npm run preview` | Preview production build |
| `client` | `npm run lint` | Run Oxlint |
