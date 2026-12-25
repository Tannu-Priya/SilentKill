# SilentKill API Verification Matrix

Run automated unit + Express HTTP smoke tests anytime (no MongoDB required):
```bash
cd server
npm test
```

For full end-to-end persistence tests against a running MongoDB instance (`npm run seed && npm run dev`):

| # | Method & Endpoint | Scenario | Expected Status | Expected Check |
|---|---|---|---|---|
| 1 | `GET /api/health` | Health check with DB connected | `200 OK` | `database: "connected"` |
| 2 | `POST /api/subscriptions` | Create urgent trial (`billingCycle: "trial"`, `renewalDate: +2d`, `noticePeriodDays: 0`) | `201 Created` | `isUrgent: true`, `daysUntilLockIn: 2`, `lockInDate` at UTC midnight |
| 3 | `POST /api/subscriptions` | Bad payload (`cost: -5`, `cancelUrl: "javascript:alert(1)"`) | `400 Bad Request` | Returns `details[]`, never writes to DB |
| 4 | `GET /api/subscriptions/invalid-id` | Malformed ObjectId | `400 Bad Request` | Handled by `validateObjectId` |
| 5 | `GET /api/subscriptions/65f000000000000000000000` | Well-formed nonexistent ID | `404 Not Found` | `error: "Subscription not found"` |
| 6 | `GET /api/subscriptions?status=urgent&sort=lockIn` | Filter urgent kill zone (`daysUntilLockIn <= 3`) | `200 OK` | Includes urgent trial & 30d-notice gym; excludes 8d+ lock-ins |
| 7 | `GET /api/subscriptions?friction=hard&sort=cost` | Combined friction filter + cost sort | `200 OK` | Hard-cancel items sorted highest monthly equivalent first |
| 8 | `PATCH /api/subscriptions/:id` | Update `cancelSteps` or `cancelMethod` | `200 OK` | Updated document with recomputed `lockInDate` / `isUrgent` |
| 9 | `PATCH /api/subscriptions/:id/kill` | Kill active subscription | `200 OK` | `status: "killed"`, `killedAt` set, `annualizedSavings` calculated |
| 10 | `PATCH /api/subscriptions/:id/kill` | Re-kill already-killed item (idempotency) | `200 OK` | Original `killedAt` preserved unchanged |
| 11 | `GET /api/subscriptions/summary` | MongoDB `$facet` aggregation | `200 OK` | Returns `monthlyBurn`, `urgentCount`, `totalSaved`, `activeCount`, `killedCount` matching UI |
| 12 | `DELETE /api/subscriptions/:id` | Delete subscription permanently | `200 OK` | Summary KPIs decrease accordingly on next fetch |
