# DevFlow — Developer Collaboration & Issue Tracking Platform

**DevFlow** is a full-stack MERN application built for engineering teams to organize projects, report and triage bugs, manage sprint tasks, collaborate through threaded comments, and track bug resolution workflows with a full audit trail.

---

## 1. Problem & Solution

Small engineering teams often scatter bug reports, reproduction steps, status updates, and owner assignments across chat messages and spreadsheets—making it difficult to answer *"Who owns this bug, what changed, and is it resolved?"*

DevFlow solves this with:
- **Structured Project Workspaces** with team member invitations by email.
- **End-to-End Bug Lifecycle Management** (`Open` → `In Progress` → `In Review` → `Resolved`) with state-machine validation and automatic `resolvedAt` timestamps.
- **Automatic Activity History** recording every status transition, assignment, priority/severity change, and comment.
- **Live Analytics & Filtering** across Kanban Board and List Table views.

---

## 2. Features & Functionality

- **Authentication & Security (`JWT + bcrypt`)**
  - Register (`developer`, `tech_lead`, `qa` roles), Sign In, and automatic session hydration via `/api/auth/me`.
  - Passwords hashed with `bcryptjs`; protected API routes enforce JWT verification and project membership authorization.
- **Project & Team Management**
  - Create, update, and delete projects with unique project keys (e.g., `DEV`, `API`, `GW`) and optional GitHub repository links.
  - Invite registered teammates by email and remove non-owner members cleanly.
  - One-click **Load Sample Workspace** for new accounts.
- **Bug Lifecycle Management (Standout Workflow)**
  1. Developer reports a bug with severity (`critical`, `high`, `medium`, `low`), environment (`production`, `staging`, `local`), and steps to reproduce.
  2. Issue receives an atomic sequential key (e.g., `GW-1`) and is assigned to a project member.
  3. Developer transitions status to **In Progress**, then **In Review**, then **Resolved**.
  4. Backend enforces valid state transitions (`ALLOWED_STATUS_TRANSITIONS`) and prevents invalid jumps (e.g., `resolved` directly to `in_review` without reopening).
  5. Every change appends an immutable entry to the issue's **Activity History**.
- **Collaboration & Views**
  - Threaded issue **Comments** (add and delete) and chronological **Activity History** tabs.
  - Switch between **Kanban Board** and **List Table** views.
  - Real-time search (safe regex escaping) and multi-criteria filters (project, type, priority, status).
- **Dashboard & Analytics**
  - Metrics for Total Issues, Open Bugs, Critical alerts, In Progress/Review counts, Resolution Rate (%), average resolution time, and per-project progress bars.

---

## 3. Technologies Used

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose ODM
- **Authentication:** JSON Web Tokens (`jsonwebtoken`), `bcryptjs`
- **Testing & API Tooling:** Vitest, React Testing Library, `node:test`, Supertest, Postman (`postman/DevFlow.postman_collection.json`)

---

## 4. Application Architecture

```text
devflow-platform/
├── backend/
│   ├── src/
│   │   ├── app.js                 # Express app, CORS, JSON parser, routes, error middleware
│   │   ├── server.js              # MongoDB connection and HTTP server bootstrap
│   │   ├── config/
│   │   │   ├── db.js              # Mongoose connect/disconnect helpers
│   │   │   └── env.js             # Environment config & production secret check
│   │   ├── middleware/
│   │   │   ├── auth.js            # Bearer JWT verification & req.user attachment
│   │   │   ├── errorHandler.js    # Centralized AppError/Mongoose/JWT error serializer
│   │   │   └── validate.js        # Input validation, regex escaping, status transition rules
│   │   ├── models/
│   │   │   ├── User.js            # Account schema & engineering role enum
│   │   │   ├── Project.js         # Workspace, member roster, atomic issueCounter
│   │   │   └── Issue.js           # Issues/bugs, comments subdocs, activity audit subdocs
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── projectController.js
│   │   │   └── issueController.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── projectRoutes.js
│   │   │   └── issueRoutes.js
│   │   └── utils/
│   │       ├── AppError.js
│   │       └── seed.js            # Demo data seeder
│   └── tests/
│       ├── validation.test.js     # Unit tests for validation & state machine rules
│       └── api.test.js            # Integration tests with Supertest & MongoDB
├── frontend/
│   ├── src/
│   │   ├── api/client.js          # Fetch client with JWT header & structured ApiError
│   │   ├── context/AuthContext.jsx
│   │   ├── components/            # ModalDialog (<dialog>), IssueBoard, IssueDetailModal, etc.
│   │   ├── pages/                 # AuthPage, DashboardPage
│   │   └── test/                  # Vitest + React Testing Library specs
├── postman/
│   └── DevFlow.postman_collection.json
└── README.md
```

### Core API Endpoints

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/auth/register` | Register account & issue JWT |
| `POST` | `/api/auth/login` | Authenticate user & issue JWT |
| `GET` | `/api/auth/me` | Return current authenticated user |
| `GET` / `POST` | `/api/projects` | List or create projects |
| `POST` | `/api/projects/bootstrap-sample` | Populate sample projects & bugs for empty workspace |
| `PATCH` / `DELETE` | `/api/projects/:id` | Update or delete owned project |
| `POST` / `DELETE` | `/api/projects/:id/members` | Invite or remove team members |
| `GET` | `/api/issues/analytics` | Workspace & per-project metrics |
| `GET` / `POST` | `/api/issues` | Filter/search issues or create task/bug |
| `GET` / `PATCH` / `DELETE` | `/api/issues/:id` | Inspect, transition workflow, or delete issue |
| `POST` / `DELETE` | `/api/issues/:id/comments` | Add or delete issue comments |

---

## 5. Setup & Installation

### Prerequisites
- Node.js v20+ (tested on Node v22.17.1)
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 1. Clone and install dependencies
```bash
git clone https://github.com/Anwesha34/Devflow_Platform.git
cd Devflow_Platform

# Backend dependencies
cd backend
npm install
cp .env.example .env

# Frontend dependencies
cd ../frontend
npm install
cp .env.example .env
```

*(Update `backend/.env` with your `MONGO_URI` and a strong `JWT_SECRET` if deploying or using Atlas.)*

---

## 6. Running the Application & Tests

### Start Backend & Frontend
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Optional: seed demo team & issues
cd backend
npm run seed
# Demo credentials: annasha@devflow.dev / DemoPass123! (Lead)
#                   arjun@devflow.dev / DemoPass123! (Developer)

# Terminal 3 — Frontend React App (http://localhost:5173)
cd frontend
npm run dev
```

### Run Automated Tests
```bash
# Backend unit & API integration tests (requires local MongoDB running)
cd backend
npm test

# Frontend Vitest + React Testing Library tests
cd frontend
npm test
```

### Postman Verification
Import `postman/DevFlow.postman_collection.json` into Postman, run **Auth - Login**, set the `token` collection variable, and test project/bug lifecycle requests.

---

## 7. Screenshots & Demo

### Login & Registration
![Auth Page](docs/auth.jpg)

### Kanban Board, Filters & Workspace Analytics
![Dashboard](docs/dashboard.jpeg)

### Bug Lifecycle Workflow, Comments & Activity History
![Bug Detail](docs/bug-lifecycle.jpeg)

---

## 8. Known Limitations

- Activity notifications are currently in-app only (no email/Slack webhooks).
- Drag-and-drop card reordering on the Kanban board uses explicit accessible workflow buttons (`Start`, `Resolve`, and Lifecycle Stepper) rather than pointer-only drag-and-drop, ensuring full keyboard accessibility.
- Pagination defaults to 50 issues per request; infinite scroll / page selector controls can be added for large teams.

---

## 9. AI Development Experience — Using CodeZero (`frigga.code0`) in VS Code

During development and verification, **CodeZero** (`frigga.code0`, connected via OpenRouter) was used inside VS Code to review architecture, validate state-machine rules, audit modal accessibility, and refine tests. Every AI output was independently checked against the source code and test suites.

### Task 1: Atomic Issue Key Generation & Cross-Project Access Review
- **How CodeZero Helped:** Analyzed `createIssue` (lines 259–318) and `assertProjectMember` (lines 40–48) in `backend/src/controllers/issueController.js`, tracing how `$inc: { issueCounter: 1 }` generates sequential keys (`DEV-1`, `DEV-2`) and how member lookup blocks unauthorized cross-project writes.
- **Independent Verification:** Inspected `issueController.js` directly and ran `cd backend && npm test`, confirming all 10 tests pass—including the outsider `404` authorization test and `GW-1` sequential key creation in `backend/tests/api.test.js`.
- **Final Outcome:** Verified concurrency-safe issue numbering and strict per-project membership isolation.

### Task 2: Bug Lifecycle State Machine Validation
- **How CodeZero Helped:** Reviewed `ALLOWED_STATUS_TRANSITIONS` and `canTransitionStatus` in `backend/src/middleware/validate.js` alongside `updateIssue` in `issueController.js`, confirming that moving directly from `resolved` to `in_review` throws `400 INVALID_STATUS_TRANSITION` while reopening (`resolved` → `open` / `in_progress`) clears `resolvedAt`.
- **Independent Verification:** Cross-checked the transition map in `validate.js` line-by-line (catching a minor AI bullet slip regarding `in_progress → in_review`, which *is* permitted) and verified `canTransitionStatus` unit + integration tests pass in `npm test`.
- **Final Outcome:** Confirmed the Bug Lifecycle state machine behaves predictably and rejects invalid transitions with clear `400` errors.

### Task 3: Native `<dialog>` Accessibility & Light-Dismiss Audit
- **How CodeZero Helped:** Audited `frontend/src/components/ModalDialog.jsx` and `IssueDetailModal.jsx`, verifying `showModal()` top-layer focus trapping, `aria-labelledby`, `Esc` dismissal, `returnValue` reset on close, and the `pointerdown`/`pointerup` light-dismiss fallback when `closedBy` is unsupported.
- **Independent Verification:** Checked the HTML `<dialog closedby>` specification (`"closerequest"` is valid alongside `"any"` and `"none"`) and verified `ModalDialog` behavior manually in the browser (`http://localhost:5173`) and in tests.
- **Final Outcome:** Confirmed accessible modal behavior without brittle body scroll-locking hacks.

### Task 4: Frontend `<dialog>` Polyfill & Modal Dismissal Test Case
- **How CodeZero Helped:** Explained why `HTMLDialogElement.prototype.showModal` and `close()` are polyfilled in `frontend/src/test/setup.js` for `jsdom` compatibility and proposed adding a modal dismissal test in `frontend/src/test/Dashboard.test.jsx`.
- **Independent Verification:** Noticed CodeZero's suggested `user.keyboard('[Escape]')` syntax uses invalid `user-event` brackets and relies on native browser `Esc` → `close()` behavior not simulated by `jsdom`; adapted the test in `Dashboard.test.jsx` to verify clicking the accessible `Close dialog` button triggers `dialog.close()` and unmounts the modal, then ran `cd frontend && npm test`.
- **Final Outcome:** Expanded the Vitest + React Testing Library suite cleanly with all 6 frontend tests passing.
