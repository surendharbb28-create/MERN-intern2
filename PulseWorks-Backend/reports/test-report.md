# Backend Automated Test Report

## Configuration

- Framework: Jest 30.5.2 with Supertest 7.3.2.
- Jest config: `jest.config.js`; tests run serially to keep in-memory database instances isolated.
- MongoDB: MongoDB Memory Server 7.0.14 per test file. Collections are cleared before every test, and Mongoose and the server are stopped after each suite. The test setup removes any supplied `MONGODB_URI` before starting and replaces it with the in-memory URI.
- External services: Cloudinary upload and deletion calls are mocked. Test setup removes Cloudinary and Gemini credentials; no `.env` or Atlas credentials are required.
- Socket.IO: a local authenticated handshake test uses `socket.io-client`.

## Test structure

- `tests/auth/`: registration, login, logout, authentication middleware, password hashing, and JWT claims.
- `tests/adminRegistration.test.js`: initial Admin bootstrap and approval behavior.
- `tests/users/` and `tests/authorization/`: Admin user CRUD, search, filters, pagination, status changes, and role restrictions.
- `tests/cloudinary/`: mocked upload, upload errors, and task image deletion.
- `tests/socket/`: authenticated Socket.IO access and user-room membership.
- `tests/setup/`: test-only database lifecycle and Jest hooks.
- Existing model, employee, AI, notification, and security suites remain included.

## Results

| Area | Passed | Failed |
|---|---:|---:|
| Authentication API (`auth.test.js`, `token.test.js`) | 17 | 0 |
| Admin registration and approval (`adminRegistration.test.js`) | 8 | 0 |
| Admin user CRUD (`users/user.test.js`) | 8 | 0 |
| Role authorization (`authorization/roles.test.js`) | 6 | 0 |
| Cloudinary mocks (`cloudinary/cloudinary.test.js`) | 3 | 0 |
| Socket.IO authentication | 1 | 0 |
| Existing model, employee, AI, notification, and security tests | 25 | 0 |
| **Total** | **68** | **0** |

- Test suites: 12 passed, 12 total.
- Tests: 68 passed, 0 failed, 0 skipped.
- Snapshots: 0.

## Coverage

Measured by `npm run test:coverage`:

| Metric | Coverage |
|---|---:|
| Statements | 58.55% |
| Branches | 38.40% |
| Functions | 50.60% |
| Lines | 65.80% |

Relevant API coverage: `authController.js` 87.95% statements; `userController.js` 81.89%; `authMiddleware.js` 84.00%.

## Commands

- `npm test`
- `npm run test:watch`
- `npm run test:coverage`
