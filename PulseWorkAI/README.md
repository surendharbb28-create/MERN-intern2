# PulseWorks-AI (Frontend)

React + Vite task-management workspace for the PulseWorks-AI MERN project. Talks to **PulseWorks-Backend** through Axios.

## Features
- **System Banner** (every page): app name, environment, live system status (backend health check + online/offline detection, rendered conditionally) and a ticking date/time.
- **Landing, Login, Register** with validation and backend authentication.
- **Tasks**: list with search, status/priority filters, sorting, inline status change, view, edit, delete; create/edit form built with **React Hook Form** (`register`, `handleSubmit`) and **Zod** (`zodResolver`). The submitted payload is also logged with `console.log` (Task 3).
- **React Router**: `/`, `/login`, `/register`, `/dashboard`, `/tasks`, `/tasks/new`, `/tasks/:id`, `/tasks/:id/edit`, `/profile`, `/settings`, plus `/explorer` and a 404 page. Workspace routes are protected (redirect to `/login`).
- **Mock API Explorer** (`/explorer`, Task 6): users and todos from `https://dummyjson.com` via a dedicated Axios instance, with loading, error + retry, empty states and pagination.
- **Dashboard**: stats (total / pending / in progress / completed), recent tasks, recent activity, account card, DummyJSON todos.
- **Profile** (edit via RHF + Zod) and **Settings** (persisted preferences, change password, delete account).

## Tech
React 19, Vite, Tailwind CSS 4, shadcn/ui primitives, React Router DOM 7, React Hook Form, Zod, Axios, lucide-react.

## Structure
```
src/
  components/  SystemBanner, TaskForm, Sidebar, layouts, Badges, StateViews, ui/
  context/     AuthContext
  hooks/       useAsync, useEmployees, useLocalStorage
  lib/         constants, preferences, utils
  pages/       Landing, Login, Register, Dashboard, Tasks, TaskDetails, NewTask, EditTask, Explorer, Profile, Settings, NotFound
  routes/      AppRoutes
  services/    api (backend), externalApi (DummyJSON), taskService, userService, authService, dummyService
  utils/       validation, format
```

## Setup
```
npm install
cp .env.example .env      # VITE_API_BASE_URL=http://localhost:5000/api
npm run dev               # http://localhost:5173
npm run build             # production build -> dist/
```
Start PulseWorks-Backend first (see its README); the frontend origin `http://localhost:5173` must match `FRONTEND_URL` in the backend `.env`.

## API configuration
All backend calls go through `src/services/api.js`, which reads `VITE_API_BASE_URL`. No database credentials exist in the frontend. The DummyJSON endpoints (`/users`, `/todos`) are independent of the backend.

## Notes
- `mongoose` was removed from this package's dependencies (it belongs to the backend). Run `npm install` to refresh `package-lock.json`.
- Login keeps the signed-in user in `localStorage`. The backend does not issue JWTs yet, so this is suitable for a demo/academic project, not production.
