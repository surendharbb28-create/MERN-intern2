# PulseWorks-Backend

Express.js + MongoDB Atlas (Mongoose) REST API for the PulseWorks-AI frontend.

## Architecture
```
PulseWorks-Backend/
├── config/        db.js, gemini.js, helmetConfig.js, corsConfig.js
├── controllers/   employee (in-memory), task, user, auth, ai
├── middleware/    sanitize, validateObjectId, requireDb, aiRateLimiter, errorHandler
├── models/        Task.js, User.js
├── routes/        employeeRoutes, taskRoutes, userRoutes, authRoutes
├── utils/         AppError, pick (field whitelist), password (bcrypt)
├── tests/         Jest/Supertest suites with MongoDB Memory Server
├── docs/          Postman collection
├── app.js         Express app (helmet -> cors -> json -> sanitize -> routes -> errors)
└── server.js      DB connect + listen
```

## Dependencies
Runtime: `express`, `helmet`, `cors`, `dotenv`, `mongoose`, `multer`, `socket.io`, `@google/genai`, `express-rate-limit`. Dev: `nodemon`, `jest`, `supertest`, `socket.io-client`, `mongodb-memory-server`.
Password hashing uses `bcryptjs` with 10 salt rounds. JWT authentication uses `jsonwebtoken`.

## Environment
```
cp .env.example .env
```
| Variable | Meaning |
|---|---|
| `PORT` | default `5000` |
| `FRONTEND_URL` | allowed browser origin(s), comma separated, e.g. `http://localhost:5173` |
| `MONGODB_URI` | MongoDB connection string (database `pulseworksDB`) |
| `JWT_SECRET` | Secret used to sign and verify authentication tokens |
| `JWT_EXPIRES_IN` | Token lifetime, for example `1d` |
| `GEMINI_API_KEY` | Google Gemini API key; keep it only in the backend `.env` |

Public Employee registration creates a Pending account and does not sign the employee in. Active Admins receive a persisted notification and can approve or deny the request from the notification dropdown or Manage Users; only approved accounts may log in. Admin registration is a one-time initial setup, protected by an atomic MongoDB claim. To promote an existing Employee account during setup, choose Admin and register with the same email and password; otherwise, use a new email to create the first Admin. After the first Admin exists, additional Admin accounts must be created by an authenticated Admin through Manage Users.

### MongoDB Atlas setup
1. Create a free cluster, then **Database Access** -> add a database user (username + password).
2. **Network Access** -> add your current IP (or `0.0.0.0/0` for development only).
3. **Connect -> Drivers** -> copy the `mongodb+srv://...` string into `MONGODB_URI`, replacing `<db_username>`/`<db_password>`. URL-encode special characters in the password.
4. The `pulseworksDB` database and the `tasks` / `users` collections are created automatically on first write.

## Run
```
npm install
npm run dev     # nodemon
npm start       # plain node
npm test        # Jest test suite
npm run test:watch
npm run test:coverage
```
If MongoDB is unreachable the server still starts: `/api/employees` works, while `/api/tasks`, `/api/users`, `/api/auth` return `503` until the connection is fixed.

## Automated testing

Jest runs the existing unit/API tests and the Supertest integration suites. Each test file receives its own MongoDB Memory Server 7.0.14 instance; collections are cleared before each test, and Mongoose and the in-memory server are shut down after the suite. Tests use an isolated test-only JWT secret and mock Cloudinary, so they do not load `.env`, contact MongoDB Atlas, or upload/delete real media. An authenticated Socket.IO integration test exercises the private user room.

The test scripts enable Node's `--experimental-vm-modules` flag because the MongoDB driver loads its Node runtime adapter using dynamic `import()`.

Run `npm test` for a single run, `npm run test:watch` while developing, or `npm run test:coverage` for statement, branch, function, and line coverage.

## API endpoints (base `http://localhost:5000/api`)
| Method | Path | Notes |
|---|---|---|
| GET | `/health` | liveness |
| GET/POST | `/employees` | in-memory array (resets on restart) |
| GET/PUT/DELETE | `/employees/:id` | numeric id |
| GET | `/tasks` | query: `status`, `priority`, `search`, `sort` (`newest`,`oldest`,`dueDate`,`title`) |
| POST | `/tasks` | Admin/Manager only; requires project, team, employee assignee and due date |
| GET/PUT/DELETE | `/tasks/:id` | ObjectId validated |
| GET/POST | `/users` | never returns `password` |
| GET/PUT/DELETE | `/users/:id` | |
| PATCH | `/users/:id/status` | Admin approves (`Active`) or denies (`Inactive`) a pending employee |
| POST | `/auth/register` | Employee signup enters Pending approval; first Admin bootstrap remains supported |
| POST | `/auth/login` | authenticate and receive a JWT |
| GET | `/auth/me` | protected; requires `Authorization: Bearer <token>` |
| POST | `/ai/summarize` | protected; JSON `{ "description": "..." }`; maximum 4000 characters; 10 requests per minute per IP |

The AI summary route uses the stable `gemini-3.5-flash-lite` model. Set `GEMINI_API_KEY` in the backend `.env`; the key is never sent to the frontend. The endpoint returns `{ "success": true, "summary": "..." }` and requires the same Bearer JWT returned by login/register.

Responses: `{ success, data }` on success; `{ success:false, message, errors? }` on failure.
Status codes: 200, 201, 400 (validation/invalid id/bad JSON), 401, 403 (CORS), 404, 409 (duplicate email), 503 (no DB).

## Task 16: Notifications and activity

The current cookie authentication, notification APIs, Socket.IO events and room permissions are documented in [docs/notifications.md](./docs/notifications.md). That guide supersedes older authentication and security notes below. Configure `COOKIE_SAME_SITE` in `.env` only when deployment requires a different cookie policy.

## Security
- **Helmet** (`config/helmetConfig.js`): CSP `default-src 'none'`, HSTS, nosniff, no `X-Powered-By`, etc.
- **CORS** (`config/corsConfig.js`): applied before routes; only origins in `FRONTEND_URL`; methods GET/POST/PUT/DELETE; headers `Content-Type`, `Authorization`; other origins get `403`. No wildcard.
- **Injection protection**: `sanitize` strips `$`/dotted keys from body/query/params; controllers whitelist fields (`pick`) and reject non-string values; search text is regex-escaped; ObjectIds are validated.
- **Passwords**: hashed with bcryptjs using 10 salt rounds, `select:false`, removed in `toJSON`.
- **JWT**: `/auth/me` verifies Bearer tokens and extracts the MongoDB user ID.
- JWT authentication protects database-backed routes. User management is Admin-only; team and project reads are authenticated, project creation and management are limited to Admins/Managers, and task access is further scoped by role and assignment.

## Postman
Import `docs/PulseWorks.postman_collection.json`. Variable `baseUrl` defaults to `http://localhost:5000/api`; set `taskId`, `userId`, `employeeId` from earlier responses. Requests prefixed `ERROR:` demonstrate the expected 400/401/403/404/409 responses.
