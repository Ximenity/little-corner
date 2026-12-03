# Little Corner

**A little shared world for two.**

Little Corner is a private two-person space with the feel of a soft-vintage personal website and a digital scrapbook. The interface is in English; this guide is in Portuguese to make local setup and development easier.

## Included features

- Three account roles: **Owner**, **Puppy** and **Kitten**.
- Role-aware content management: the Owner manages shared records; Puppy/Kitten can manage their own Journal entries and Album memories.
- Private space creation, invitation code and partner onboarding.
- Independent sign-in for each account.
- Tasks, task submissions and Owner approval.
- Custom point currency name, singular and plural labels.
- Owner point adjustments with a transaction history.
- Redeemed reward history visible to the participant and the Owner, with immutable reward snapshots and duplicate-claim protection.
- Five complete pastel themes: Green, Blue, Pink, Purple and Yellow. Each account saves its own theme preference.
- Matching paw-coin artwork supplied for all five themes, preserving the original transparent artwork.
- Account settings: display name, e-mail/login, password and profile picture.
- Space settings: name, description, welcome message, participant display name and invitation-code regeneration.
- Per-account display, activity and balance-sharing preferences.
- Shared journal, photo album, habits, goals and rewards.
- Owner-only editing and deletion for shared tasks, habits, goals and reward catalogue entries.
- Journal and album editing/deletion for the Owner or the original author; album photos can be replaced.
- Theme-matched paw marks, coins and Little Corner wordmarks for Green, Blue, Pink, Purple and Yellow.
- Theme-matched Home banner backgrounds for Blue, Pink, Purple and Yellow; Green keeps the original forest image.
- Shared custom Home background upload, replacement and restore controls for Owner and Puppy.
- Reward redemptions use immutable snapshots and idempotency protection, so deleting a reward does not erase past claims and repeated requests do not debit the same reward twice.
- SQLite persistence and automatic, non-destructive schema upgrades for existing databases.
- Responsive layout for desktop and mobile.

The project is an extensible local MVP. It is not a security-reviewed public production service yet; see the security notes below before publishing it online. The Green, Blue, Pink, Purple and Yellow brand wordmarks and paw coin images supplied for this project live in `frontend/public/branding` and `frontend/public/coins` respectively. The selected theme automatically selects its matching wordmark, paw mark and coin artwork.
The default Home banner scenes for Blue, Pink, Purple and Yellow live in `frontend/public/home-backgrounds`. Green deliberately keeps the exact existing forest image. A user-uploaded custom banner is stored in `backend/uploads` and its path is saved on the shared space record; restoring the default removes the custom override and returns to the currently selected theme scene.

## Technology

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 19 + Vite | UI and reusable components |
| Styling | Custom CSS | Responsive design and centralized pastel themes |
| Icons | Lucide React | Interface icons |
| Backend | Python 3.12 + FastAPI | REST API and business rules |
| Database | SQLite + SQLAlchemy | Local persistent data |
| Authentication | Bearer token + PBKDF2 password hashes | Session and password handling |

You do not need Java, Docker or PostgreSQL to run the local project.

## Content permissions

- **Owner:** can edit or delete any task, journal entry, album memory, habit, goal or available reward in the space. Reward removal is a soft deletion so older redemptions stay in the history.
- **Puppy / Kitten:** can edit or delete their own Journal entries and Album memories. They can submit assigned tasks, check in to habits and add progress to shared goals, but cannot alter Owner-managed task, habit, goal or reward definitions.
- **Reward history:** a claim stores a snapshot of the reward title, description and point cost at the time of redemption. Each member can redeem a specific catalogue reward once.

## Windows requirements

Install:

1. **Python 3.12 (64-bit):** https://www.python.org/downloads/release/python-31210/ — enable the Python Launcher (`py`) during installation. Python 3.14 may remain installed alongside 3.12.
2. **Node.js LTS:** https://nodejs.org/ — includes npm. Use Node 20.19 or newer.
3. **Visual Studio Code:** https://code.visualstudio.com/.

The backend launcher explicitly creates its virtual environment with `py -3.12`, instead of accidentally selecting a newer Python version.

## Start the project

1. Extract the ZIP.
2. Open the extracted `little-corner` folder in VS Code.
3. Double-click `start.bat`, or open the VS Code terminal and run ` .\start.bat ` from the project root.
4. Two terminal windows start: one for FastAPI and one for Vite.
5. Open **http://localhost:5173** when Vite is ready.

Keep both terminal windows open while using the site.

### First-time dependency setup

The Windows frontend launcher installs the npm dependencies and approves/rebuilds `esbuild` when it is required by newer npm script policies. The backend launcher installs Python dependencies through `python -m pip`, which avoids directly invoking `pip.exe` on Windows systems where that executable is restricted by application-control policy.

### Run the parts separately

Backend (from `backend`):

```powershell
.\run-backend.bat
```

Frontend (from `frontend`):

```powershell
.\run-frontend.bat
```

Useful URLs:

- Website: http://localhost:5173
- API health: http://127.0.0.1:8000/api/health
- Interactive API documentation: http://127.0.0.1:8000/docs

## Demo accounts

On the first API launch, a sample space is created automatically when the demo Owner account does not already exist.

| Role | E-mail | Password |
|---|---|---|
| Owner | `owner@petal.house` | `garden123` |
| Puppy | `puppy@petal.house` | `garden123` |

The old demo e-mail domain is intentionally retained so an existing local demo database can continue to sign in. It does not appear as the product name in the interface. Demo invitation code: **GARDEN24**.

For a real pair of accounts, use **Create a space** for the Owner, then **Join** with the invitation code and select Puppy or Kitten.

## Settings and themes

- **Account:** change display name, login e-mail, password and avatar.
- **Space:** Owner can update the shared name, description, welcome message, partner display name and invitation code.
- **Appearance:** each account chooses Green, Blue, Pink, Purple or Yellow independently.
- **Home Background:** Owner and Puppy can upload, replace or restore one shared custom banner background. Without a custom image, the Home banner follows the current account theme; Green retains the original forest photograph. A custom background is shared by the space and remains selected when members change themes. Accepted formats: JPG, PNG, WEBP and GIF, up to 8 MB.
- **Preferences:** manage activity notices, Home activity visibility, member-balance display, balance sharing and invitation-code visibility.
- **Points:** Owner can rename the currency and manage balances. The currency name, singular and plural forms are updated across the interface.

Coin artwork lives in `frontend/public/coins/`:

```text
coins/
├── green.webp
├── blue.webp
├── pink.webp
├── purple.webp
└── yellow.webp
```

Each theme points to its matching coin file. Each colour uses the matching artwork supplied for that theme. Replace a file in this folder with updated artwork while keeping the same filename to use the new design without changing application code.

## Data storage and upgrades

- SQLite database: `backend/data/petal_house.db` (the filename is intentionally retained for compatibility with the original project folder).
- Uploaded album pictures and avatars: `backend/uploads/`.
- The backend runs a small schema migration at startup. It adds new settings columns without deleting existing accounts, posts, tasks, points or other rows.
- If you extract this ZIP into a different directory and already have a populated local database in your previous project folder, copy `backend/data/petal_house.db` into the new project's `backend/data/` folder before starting it. Also copy the contents of `backend/uploads/` if you need the old uploaded pictures/avatars.

## Project structure

```text
little-corner/
├── backend/
│   ├── app/main.py             # API, models, authentication and migrations
│   ├── uploads/                # Uploaded images
│   ├── requirements.txt
│   └── run-backend.bat
├── frontend/
│   ├── public/branding/        # Five theme-specific Little Corner wordmarks
│   ├── public/coins/           # Five theme-specific paw / currency icons
│   ├── public/home-backgrounds/ # Blue, Pink, Purple and Yellow banner scenes
│   ├── public/favicon.svg
│   ├── src/api.js              # API client and compatible token lookup
│   ├── src/App.jsx             # Login, navigation, pages and settings
│   ├── src/main.jsx
│   ├── src/styles.css          # Global design and dynamic pastel palettes
│   ├── package.json
│   └── run-frontend.bat
├── README.md
└── start.bat
```

## Important business rules

- An Owner creates and administers the shared space; only one Puppy or Kitten can join it.
- Only Owner can create/review tasks, create habits/goals/rewards, change shared space settings and adjust points manually.
- Puppy/Kitten can submit assigned tasks, check in habits, advance goals, write journal posts, add album images and claim rewards.
- Task points are credited only after Owner approval.
- Habit check-ins and goal steps award five points to the Puppy/Kitten.
- Point balance cannot fall below zero.
- Passwords are stored as salted PBKDF2 hashes, never plain text.

## Before publishing online

For public hosting, add HTTPS, secure cookie/session expiry and rotation, rate limiting for login, verified e-mail changes, backups, a privacy policy, external image storage and a strict CORS allow-list for the production domain. Change demo credentials or disable demo seeding in production. The current token-in-local-storage approach is intended for local development and should be reviewed before production.

---

Made with care for the little things that matter.

**Windows startup note:** open the extracted `little-corner` folder in VS Code and run ` .\start.bat ` from PowerShell. The launcher starts the API and web app in separate terminal windows. It requires the Python Launcher with Python 3.12 and Node.js LTS.
