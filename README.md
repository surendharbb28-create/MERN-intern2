# PulseWorks-AI - complete project

```
PulseWorkAI/          React + Vite frontend   (copy over the existing PulseWorkAI folder in your repo)
PulseWorks-Backend/   Express + MongoDB API   (separate project/repo)
```

## Run (two terminals)
```
# 1) Backend
cd PulseWorks-Backend
npm install
cp .env.example .env        # fill in MONGODB_URI (Atlas) - never commit .env
npm run dev                 # http://localhost:5000

# 2) Frontend
cd PulseWorkAI
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```
Open http://localhost:5173, register an account, and create tasks.

## Verify
```
cd PulseWorks-Backend && npm test        # 3 test files incl. real Helmet/CORS header checks
cd PulseWorkAI && npm run build && npm run lint
```
Import `PulseWorks-Backend/docs/PulseWorks.postman_collection.json` into Postman for the API checks.

## CI/CD with GitHub Actions

The workflow at `.github/workflows/ci.yml` runs for pushes and pull requests targeting `main` or `master`, and can also be started manually from the Actions tab. It installs each project's dependencies with `npm ci` using that project's lockfile, runs the complete backend Jest/Supertest suite in CI mode, and lints/builds the frontend. Separate Snyk jobs scan the frontend and backend dependencies; discovered vulnerabilities make the corresponding job fail.

### Configure Snyk

1. Create or sign in to a Snyk account and obtain an API token.
2. In GitHub, open **Repository → Settings → Secrets and variables → Actions → New repository secret**.
3. Set the secret name to `SNYK_TOKEN` and paste the token as its value. Do not commit the token to the repository.

The Snyk jobs use this repository secret as an environment variable. If it is missing or invalid, the scan fails; the report upload step still runs and warns if no JSON report was produced.

### View runs and download reports

Open the repository's **Actions** tab and select a **CI** run to view job status and Jest output. To download a report, open the completed run and choose the matching artifact under **Artifacts**:

- `snyk-frontend-report` contains `snyk-frontend.json`.
- `snyk-backend-report` contains `snyk-backend.json`.

The Snyk artifacts are retained for 30 days. Jest results are available in the **Backend tests** job logs.

## Git (frontend repo, existing history preserved)
```
cd "mern stack"                       # your existing repo root
# replace PulseWorkAI/src, package.json, README.md, .env.example, .gitignore with the delivered versions
git status
git add -A
git commit -m "Complete PulseWorks-AI frontend and API integration"
git push origin main                  # no force push
```
## Git (backend, new repo - create an empty repo on GitHub first)
```
cd PulseWorks-Backend
git init && git branch -M main
git add -A && git commit -m "Add PulseWorks-Backend Express API"
git remote add origin <YOUR-NEW-BACKEND-REPO-URL>
git push -u origin main
```
