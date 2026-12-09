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
