# 💼 SkillHire - Skills-Based Hiring Platform

> A full-stack hiring platform that connects employers with skilled workers. SkillHire supports job discovery, skill verification, practical challenges, worker matching, project delivery, feedback, and escrow workflows through role-specific dashboards.

[![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![GitHub last commit](https://img.shields.io/github/last-commit/FlamingSlayer/SkillHire?style=flat-square)](https://github.com/FlamingSlayer/SkillHire/commits/main)
[![GitHub issues](https://img.shields.io/github/issues/FlamingSlayer/SkillHire?style=flat-square)](https://github.com/FlamingSlayer/SkillHire/issues)
[![GitHub license](https://img.shields.io/github/license/FlamingSlayer/SkillHire?style=flat-square)](https://github.com/FlamingSlayer/SkillHire/blob/main/LICENSE)

---

## ✨ Features

### 👷 For Workers

- Discover jobs and apply based on skills, work type, and budget
- Build a profile, manage skills, and showcase portfolio projects
- Verify skills with assessments (with difficulty/question breakdown) and multi-language practical coding challenges (`javascript`, `python`, `java`, `cpp` starter templates)
- Save custom job search alerts with automatic match notifications and receive skill-decay re-verification reminders
- Share public worker profiles (`/workers/:id`) and browse verified company profiles (`/employers/:id`)
- Track applications, active work, submissions, completed jobs, and printable milestone escrow invoices
- Communicate in real time with typing indicators, read receipts, unread badges, and file attachment uploads
- View recommendations, skill-gap insights, analytics, leaderboard rankings, notifications, bookmarks, and disputes

### 🏢 For Employers

- Create and manage job listings and short-turnaround flash tasks
- Review applicants, discover recommended workers via job matcher, and send direct invitations
- Configure optional 2–3 stage milestone escrow splits, release milestones individually, and export printable invoices
- Manage active projects, work submissions, feedback, and public company profiles (`/employers/:id`)
- View hiring analytics, communicate with workers with file attachments, and track escrow workflows

### 🛡️ For Administrators

- Monitor platform activity and manage users and job listings
- Review reports, disputes (with chronological evidence timeline), assessments, and platform skills
- Monitor the admin action audit log and live integration readiness checklist (`/admin/audit-logs`)
- Access platform analytics and moderation tools

### 🌐 Platform

- Role-based worker, employer, and administrator dashboards
- JWT authentication with refresh tokens, optional Google/GitHub OAuth 2.0, and 6-digit email OTP verification
- Real-time chat (typing indicators, read receipts, attachments, unread badges) and notifications using Socket.IO
- Per-route rate limiting, secure file upload handling, and GitHub Actions CI (`.github/workflows/ci.yml`)
- Responsive interface with light/dark themes and accessible UI components

---

## 🏗️ System Architecture

```text
React + Vite Client
	│  REST API / Socket.IO
	▼
Express.js API Server
	│  Mongoose
	▼
MongoDB Database
```

During local development, Vite proxies `/api` and `/socket.io` requests to the API server. The server can use a local or hosted MongoDB URI; it also includes an in-memory MongoDB fallback for development.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React, React Router, Vite | Single-page web application |
| **Styling** | Tailwind CSS, Radix UI, Lucide | Responsive layouts and UI components |
| **Backend** | Node.js, Express.js | REST API and application services |
| **Database** | MongoDB, Mongoose | Persistent data and models |
| **Authentication** | JSON Web Tokens, bcryptjs | Session tokens and password hashing |
| **Real-time** | Socket.IO | Chat and live events |
| **Testing** | Playwright | Browser-based end-to-end tests |

---

## 📁 Project Structure

```text
SkillHire/
├── client/                 # React + Vite application
│   ├── public/              # Static assets
│   ├── src/
│   │   ├── components/      # Shared UI and layout components
│   │   ├── context/         # Authentication and theme state
│   │   ├── pages/           # Lazy-loaded public and role-based pages
│   │   └── services/        # API client
│   ├── tests/               # Playwright end-to-end tests
│   ├── Dockerfile
│   └── nginx.conf
├── server/                  # Express API
│   ├── benchmarks/          # Reproducible invariant, ranking & latency suite
│   ├── config/              # Database and application configuration
│   ├── controllers/         # Request handlers
│   ├── middleware/          # Authentication and error middleware
│   ├── models/              # Mongoose models
│   ├── routes/              # API route definitions
│   ├── seeders/             # Development seed data
│   ├── services/            # Business logic (matching, decay, escrow, codeRunner, payment, email)
│   └── Dockerfile
├── .gitignore
├── docker-compose.yml       # Single-command MongoDB + API + Nginx client stack
├── DESIGN.md                # UI design system
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js **20.19+** or **22.12+** (required by the current Vite version)
- npm
- Git
- MongoDB locally or a MongoDB connection string (optional for development because the API can start an in-memory database)

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/FlamingSlayer/SkillHire.git
cd SkillHire
```

### 2️⃣ Install Dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 3️⃣ Configure the Server Environment

Create a local environment file from the example:

```bash
cd ../server
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

Edit `server/.env` and replace the example JWT secrets with unique, private values. Set `MONGODB_URI` if you want to use a local or hosted MongoDB instance. Optional adapters (`SMTP_*` email, `JUDGE0_*` multi-language runner, and `RAZORPAY_*` escrow checkout) automatically use clean local fallbacks when omitted in development. Never commit `.env` or put real credentials in issues or pull requests.

### 4️⃣ Start the API Server

From the `server` directory:

```bash
npm run dev
```

The API listens on `http://localhost:5000` by default. Check `http://localhost:5000/api/health` to verify it is running.

### 5️⃣ Start the Client

In a second terminal, from the `client` directory:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## 📚 API Documentation

The API is served under `/api`. The main route groups include authentication, workers, employers, skills, assessments, jobs, applications, feedback, matching, notifications, admin (including reports moderation), chat, portfolio, endorsements, bookmarks, analytics, disputes, leaderboard, escrow, and practical challenges.

### Authentication Endpoints

| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register a user | Public |
| `POST` | `/api/auth/login` | Sign in and receive tokens | Public |
| `GET` | `/api/auth/me` | Get the current user | Authenticated |
| `POST` | `/api/auth/refresh` | Refresh access and refresh tokens | Public with refresh token |
| `POST` | `/api/auth/forgot-password` | Request a password reset | Public |
| `POST` | `/api/auth/reset-password` | Reset a password | Public with reset token |

### Jobs and Applications

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/jobs` | Browse jobs |
| `POST` | `/api/jobs` | Create a job (employer) |
| `GET` | `/api/jobs/my-jobs` | List the employer's jobs |
| `POST` | `/api/applications/apply` | Submit a job application |
| `GET` | `/api/applications/my-applications` | List the worker's applications |

### Other Route Groups

See `server/server.js` and the corresponding files in `server/routes/` for the full endpoint list and role permissions. The health endpoint is `GET /api/health`.

---

## 🧪 Testing, Benchmarks, and Build

From the `server` directory (run invariant, ranking, and latency checks):

```bash
npm run benchmark
```

From the `client` directory:

```bash
npm run build
npm run test:e2e
```

The end-to-end suite expects the API and Vite development server to be running, with the development database seeded with sample users and data. For a fresh setup, start the API first and then run the client tests. Playwright may require browser installation on a new machine; see the [Playwright installation guide](https://playwright.dev/docs/intro#installing-playwright).

---

## 🐳 Docker Compose

To run MongoDB, the Express API, and the Nginx-served React client together:

```bash
docker compose up --build
```

- Client UI: [http://localhost:8080](http://localhost:8080)
- API Health: [http://localhost:5000/api/health](http://localhost:5000/api/health)

---

## 🚢 Deployment

The client and API can be deployed separately. Configure the client host to serve the Vite production build and configure the API host with a reachable MongoDB instance and environment variables.

Before deploying:

1. Set `NODE_ENV=production` and a production `CLIENT_URL` on the API (supports comma-separated origins).
2. Set `MONGODB_URI` to a persistent MongoDB database (production fails fast if MongoDB is unreachable; in-memory fallback and seeding are disabled).
3. Generate strong, unique `JWT_SECRET` and `JWT_REFRESH_SECRET` values (minimum 24 characters; server blocks startup if placeholder values are left in production).
4. Configure live `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` (pointing Razorpay webhooks to `POST /api/escrow/webhook`), plus `SMTP_*` credentials and optional `JUDGE0_*` runner keys. Employer wallets start at `₹0` in production and enforce strict balance checks before hiring or broadcasting flash tasks.
5. Build the client with `npm run build` from `client` and deploy the `client/dist` output.
6. Start the API with `npm start` from `server`.

---

## 👥 Development Demo Users

When the development database is seeded, these accounts are available for local testing:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@hiringplatform.com` | `admin123` |
| Worker | `priya@example.com` | `password123` |
| Employer | `abc@example.com` | `password123` |

These are public demo credentials. Use only with local development data; never use them in production. The seed script clears and recreates application collections, so do not run it against a database containing data you need to keep.

---

## 🐛 Troubleshooting

| Issue | Solution |
|---|---|
| Unsupported Node.js version | Install Node.js 20.19+ or 22.12+ and reinstall dependencies if needed. |
| Client cannot reach the API | Confirm the API is running on port 5000 and the Vite proxy target is correct. |
| MongoDB connection error | Start local MongoDB or set `MONGODB_URI`; the development fallback may need to download its MongoDB binary on first use. |
| Login or token errors | Check the JWT secrets in `server/.env`, then restart the API. |
| Port already in use | Stop the other process using the port or configure a different `PORT` for the API. |
| Playwright browser missing | Follow the [Playwright browser setup guide](https://playwright.dev/docs/browsers#install-browsers). |

---

## 🤝 Contributing

Contributions and bug reports are welcome:

1. Create a feature branch:

   ```bash
   git checkout -b feature/your-feature
   ```

2. Make and test your changes.
3. Commit with a clear message:

   ```bash
   git commit -m "Add your feature"
   ```

4. Push your branch and open a Pull Request against `main`.
5. Never include `.env` files, credentials, `node_modules`, build output, or test reports in a commit.

---

## 🙏 Acknowledgments

- The open-source React, Node.js, Express, MongoDB, and Playwright communities
- Everyone contributing feedback, testing, and improvements to SkillHire

---

## 📞 Support

- Report bugs or request features through [GitHub Issues](https://github.com/FlamingSlayer/SkillHire/issues).
- Start a collaboration discussion through [GitHub Discussions](https://github.com/FlamingSlayer/SkillHire/discussions) if enabled for the repository.

---

Built with ❤️ by **FlamingSlayer and contributors**. If you find SkillHire useful, please give the repository a ⭐!
