# Backend Dependency Security Audit

## Initial audit

The initial `npm audit` on the existing working-tree lockfile (Jest 30.4.2) reported **18 moderate vulnerabilities** and no high- or critical-severity findings. The vulnerable dependency families were:

- `glob` versions up to 14.0.5: abort-signal cancellation bypass and brace-related ignore-pattern issues.
- `minimatch` versions 7.0.0 through 11.0.7: denial-of-service risk and incorrect `minimatch.escape()` matching behavior.
- Jest's transitive toolchain, including `@jest/reporters`, `@jest/core`, `@jest/transform`, `jest-config`, `jest-runtime`, `babel-plugin-istanbul`, and `test-exclude`, which inherited the vulnerable packages.

The first `npm audit fix` could not resolve these advisories without a forced Jest version change. No `--force` fix was used.

## Fixes applied

- Updated Jest from 30.4.2 to 30.5.2.
- Added npm overrides for `glob` 14.0.9 and `minimatch` 11.0.12, retaining compatible Jest APIs while using patched releases.
- `multer` 1.4.5-lts.2 was flagged by npm package deprecation metadata as requiring an upgrade for known issues; updated it to 2.5.0. Existing memory-storage, `.single()`, and Cloudinary upload tests pass with the new version.
- Added Socket.IO client 4.8.4 for a local integration test. Its dependency tree initially introduced a high-severity `ws` advisory (8.0.0-8.22.2); an override resolved it to `ws` 8.23.2.
- Changed Mongoose's deprecated `new: true` update option to `returnDocument: "after"`, preserving the existing post-update response behavior.

## Final audit

- Ran `npm audit fix` after applying compatible overrides: **0 vulnerabilities**.
- Ran `npm audit` after the final dependency updates: **0 vulnerabilities**.
- Remaining known vulnerabilities: **none reported by npm audit**.
- Forced upgrades: none.

The MongoDB Memory Server package reports an npm install-script approval notice; this is not an `npm audit` vulnerability. The tests successfully start the in-memory database and never use production database credentials.
