## AI Development Experience (CodeZero / Code0)

I used CodeZero (`OpenRouter · free`) inside VS Code on `D:\SilentKill` in review-first (`asks first`) mode to audit the completed app:

1. **Architecture & Data Flow Trace** — Traced subscription flow from `client/src/api/subscriptionsApi.js` → `server/src/routes/subscriptionRoutes.js` → controller → Mongoose `Subscription` model and verified alignment of field names, URLs, and error handling.
2. **Date & Lock-In Edge-Case Audit** — Reviewed `server/src/utils/dateHelpers.js` for timezone and off-by-one risks in `daysUntilLockIn` and urgency calculation.
3. **Validation & Error Handling Review** — Audited `server/src/middleware/` and controllers for invalid MongoDB ObjectIds, negative costs, unsafe URLs, and proper 400/404 responses.
4. **Frontend State & Testing Checklist** — Reviewed `KillDrawer.jsx` and `SubscriptionFormModal.jsx` (plus a 18+ item manual test checklist). Confirmed no critical state-reset bugs; noted parent-level error delegation in `KillDrawer` and added a client-side `maxLength={3000}` guard for `cancelScript` in `SubscriptionFormModal.jsx` to match the server limit.
# SilentKill

**Catch notice-period lock-ins and expiring free trials before recurring charges hit.**

---

## 1. Name & Description
**SilentKill** is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) dashboard that tracks subscriptions and free trials by **cancellation friction**, **notice-period lock-in deadlines** (`renewalDate − noticePeriodDays`), and **annualized money saved**.

Most expense trackers only show *when* a card gets charged. SilentKill highlights the real cancel-by deadline in UTC so users never miss a 7- to 30-day advance cancellation notice window, and surfaces the exact cancellation method, checklist, and script in a single click.

## 2. Features
- **Live KPI Strip (MongoDB `$facet` Aggregation):** Monthly Burn, Urgent Kill Zone (`daysUntilLockIn ≤ 3` or overdue), and Total Money Saved (re-fetched after every mutation).
- **UTC-Safe Lock-In Math:** Normalizes all dates to `00:00:00.000Z` so local timezones and DST shifts never move deadlines off by a day.
- **Trial & Billing Cycle Support:** Tracks `trial` (valued at post-trial monthly rate), `monthly`, and `yearly` plans.
- **Filtering, Search & Sorting:** Status tabs (`All`, `Urgent`, `Active`, `Killed`), friction filter (`Easy`, `Medium`, `Hard`), debounced search, and sort (`lockIn`, `cost`, `newest`).
- **Add / Edit Modal:** Client-side and server-side validation, safe `http`/`https` URL checks, and live preview of the real lock-in deadline before saving.
- **Kill Drawer:** Step-by-step cancellation checklist (saved locally in the browser), safe external cancellation link, one-click script copy, edit/delete actions (two-step delete confirmation), and idempotent **Mark as Killed**.
- **Resilient UI States:** Loading skeletons, empty states with one-click filter reset, and dismissible API error banners.
- **Idempotent Demo Seed:** Loads 5 realistic subscriptions (including an urgent free trial, a 30-day notice gym trap, and a killed subscription) without duplicating rows on re-runs.

## 3. Tech Stack
- **Database:** MongoDB + Mongoose 8 (`$facet` & `$dateTrunc` aggregation pipeline)
- **Backend:** Node.js (≥ 18), Express 4, CORS, dotenv
- **Frontend:** React 18, Vite 6, plain CSS design system (zero extra runtime UI/icon libraries)
- **Testing:** Node built-in test runner (`node --test`) covering unit math and HTTP route smoke checks

## 4. Architecture
```text
SilentKill/
├── README.md
├── .gitignore
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── server.js                      # Connects DB & starts HTTP server
│   │   ├── app.js                         # Express setup, CORS, routes, errors
│   │   ├── config/db.js                   # Mongoose connection helper
│   │   ├── models/Subscription.js         # Schema & strict validators
│   │   ├── controllers/subscriptionController.js
│   │   ├── routes/subscriptionRoutes.js
│   │   ├── middleware/
│   │   │   ├── validateObjectId.js        # 400 on malformed ObjectIds
│   │   │   └── errorHandler.js            # Production-safe error responses
│   │   └── utils/
│   │       ├── dateHelpers.js             # UTC-safe lock-in & urgency math
│   │       └── seed.js                    # Idempotent 5-item demo seed
│   └── tests/
│       ├── dateHelpers.test.js            # Unit tests for UTC & urgency math
│       ├── smoke.test.js                  # Ephemeral Express HTTP smoke tests
│       └── api.test.md                    # Full end-to-end API matrix
└── client/
    ├── package.json
    ├── vite.config.js
    ├── .env.example
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx                        # Layout, data loading & mutations
        ├── index.css                      # Design tokens & responsive styles
        ├── api/subscriptionsApi.js        # Shared fetch wrapper
        ├── utils/formatters.js            # Currency, UTC date & URL helpers
        └── components/
            ├── Navbar.jsx
            ├── KpiStrip.jsx
            ├── FilterBar.jsx
            ├── SubscriptionCard.jsx
            ├── SubscriptionFormModal.jsx
            ├── KillDrawer.jsx
            └── EmptyState.jsx
```

### API Contract
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Service and MongoDB connection status |
| `GET` | `/api/subscriptions` | Filter by `status`, `friction`, `search`, `sort=lockIn\|cost\|newest` |
| `GET` | `/api/subscriptions/summary` | MongoDB `$facet` aggregation for KPI strip |
| `GET` | `/api/subscriptions/:id` | Single subscription details |
| `POST` | `/api/subscriptions` | Create subscription with field validation |
| `PATCH` | `/api/subscriptions/:id` | Update fields (blocks silent `status: "killed"` bypass) |
| `PATCH` | `/api/subscriptions/:id/kill` | Idempotent kill: stamps `killedAt`, calculates `annualizedSavings` |
| `DELETE` | `/api/subscriptions/:id` | Permanently delete subscription |

## 5. Setup
### Prerequisites
- Node.js 18+ and npm
- Running MongoDB instance (`mongodb://127.0.0.1:27017`) **or** MongoDB Atlas URI

### Configure Environment
```powershell
# Backend
cd server
npm install
Copy-Item .env.example .env    # macOS/Linux: cp .env.example .env
# Edit .env with your MONGO_URI

# Frontend
cd ..\client
npm install
Copy-Item .env.example .env    # macOS/Linux: cp .env.example .env
```

## 6. Run Steps
```powershell
# Terminal 1 — Seed (optional, idempotent) & start backend
cd server
npm run seed
npm run dev       # http://localhost:5000

# Terminal 2 — Start React Vite frontend
cd client
npm run dev       # http://localhost:5173
```

### Tests & Build
```powershell
cd server && npm test        # Runs 11 unit + Express HTTP smoke tests (no DB required)
cd client && npm run build   # Builds production Vite bundle
```

## 7. Screenshots / Demo Placeholders
*Replace with actual screenshots or a short GIF before final submission:*
- **[Screenshot 1 — Dashboard Overview]:** KPI strip (`Monthly Burn`, `Urgent Kill Zone`, `Total Money Saved`) with urgent free trial and 30-day notice cards highlighted.
- **[Screenshot 2 — Add / Edit Modal]:** Live UTC lock-in deadline preview updating as notice period changes.
- **[Screenshot 3 — Kill Drawer]:** Cancellation method, checklist progress, safe external link, copyable script, and `Mark as Killed` button.

## 8. Code0 Experience
*Customize this section after running and reviewing the app:*
- Used AI assistance (Code0) to scaffold the clean MERN monorepo, enforce UTC-safe date invariants consistently across both Node helpers and MongoDB `$dateTrunc` aggregations, and keep dependencies strictly minimal (zero extra UI/icon packages).
- Kept manual verification strictly separate: automated unit + HTTP smoke tests verify math, URL validation, and `400`/`404` boundaries immediately, while live MongoDB CRUD, idempotent seeding, and browser interactions must be verified against a running database.

## 9. Specific Code0 Tasks
1. **Schema & Validation Contract:** Defined `Subscription.js` with strict enums (`trial|monthly|yearly`, `link|email|phone|in-app`, `active|killed|renewed`), safe `http`/`https` URL validation, and `[String]` `cancelSteps`.
2. **UTC-Safe Lock-In Math & Aggregation Parity:** Aligned `dateHelpers.js` (`daysUntilLockIn <= 3`) with MongoDB `$facet` + `$dateTrunc` in `GET /api/subscriptions/summary` so KPI counts match card badges.
3. **Hardened API & Idempotent Kill Flow:** Added `validateObjectId`, production-safe `errorHandler`, explicit payload checks in `subscriptionController.js`, and idempotent `PATCH /:id/kill` preserving original `killedAt`.
4. **Automated Unit & Smoke Test Suite:** Created `server/tests/dateHelpers.test.js` and `server/tests/smoke.test.js` verifying timezone-safe math, `400` malformed ID rejection, bad payload checks, and `404` non-leaking responses.
5. **Zero-Extra-Dependency React Dashboard:** Built responsive dark-mode UI (`Navbar`, `KpiStrip`, `FilterBar`, `SubscriptionCard`, `SubscriptionFormModal`, `KillDrawer`, `EmptyState`) using pure React, Vite, and CSS custom properties.
