# Real-time notifications

The backend runs Express and Socket.IO on the same HTTP server. The browser authenticates both REST calls and Socket.IO handshakes with the `pulseworks_token` HttpOnly cookie; the JWT is never returned to the frontend. REST continues to accept legacy bearer tokens. `COOKIE_SAME_SITE` can be set to `lax` (default), `strict`, or `none`; `none` is valid only over HTTPS.

## REST endpoints

All endpoints below require an authenticated active user.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/activities?page=1&limit=10` | Recent activity for the authenticated recipient, newest first |
| GET | `/api/notifications?page=1&limit=10` | Notifications and unread count for the authenticated recipient |
| PATCH | `/api/notifications/:id/read` | Mark one recipient's notification as read |
| PATCH | `/api/notifications/read-all` | Mark all of the current user's notifications as read |
| DELETE | `/api/notifications/:id` | Hide a notification for its authorized recipient |
| GET | `/api/tasks/:id/comments` | Read a task discussion as an authorized participant |
| POST | `/api/tasks/:id/comments` | Add a comment (message length: 1–2000 characters) |

Pagination is clamped to 1–50 items. Notification read state is stored per recipient in `readBy`; a notification is hidden only for the recipient who deletes it.

## Socket.IO

The handshake verifies the JWT signature and the active user record on every connection. Authenticated sockets join `user:<userId>`, `role:<role>`, and only team rooms allowed by current memberships, leadership, project assignments, or Admin role. Team/project changes synchronize the affected team rooms. Clients cannot request arbitrary room joins.

| Event | Direction | Payload |
|---|---|---|
| `notification:new` | server → recipient | Activity message, actor display name, relevant target summaries, read state, timestamp |
| `notification:read` | server → recipient | `{ id }` or `{ all: true }` |
| `notification:count` | server → recipient | `{ unreadCount }` |
| `activity:new` | server → recipient | Same safe activity summary |
| `workspace:updated` | server → recipient | Event type and relevant team/project/task identifiers |

Activities are committed to MongoDB before events are emitted. Socket delivery is best-effort; clients reload persistent notification/activity APIs after connecting or reconnecting.

## Activity sources

Activities are emitted for Admin-managed user creation/details/status changes, team membership and detail changes, project creation/updates/status changes, task assignment/status/priority/due-date changes, and task comments. The actor is excluded from recipients, recipients are deduplicated, and activity payloads do not include credentials or recipient lists.
