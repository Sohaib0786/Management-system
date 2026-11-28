# Dayline: staff tasks, attendance and points

A MERN application for one manager and a small team. Staff **check in with a timestamped photo**, work through
tasks (`Todo`, `In Progress`, `Blocked`, `Done`), **close the day** with carry-forward notes and **check out**.
The manager assigns work, adjusts it mid-task, reviews completed work and records **points in an append-only ledger**.

```
backend/    Express + Mongoose API (JWT, RBAC, zod validation, multer photo uploads)
frontend/   React (Vite) + Tailwind CSS + React Router + Axios
```

## Features mapped to the brief

| Area | How it works |
| --- | --- |
| Check in | Camera capture (or photo upload) with the time stamped onto the image. The server stores its own authoritative timestamp and links the photo to that day's attendance record. After check-in the **My day** page shows carried-forward/overdue work first, then today's work. |
| During work | Staff move tasks through Todo / In Progress / Blocked / Done (Blocked requires a reason). Manager changes to priority, due date, title, description, repeat, status or assignee create an in-app notification (toast + badge) that the staff member must **acknowledge**; the manager sees "Awaiting acknowledgement" until they do. Staff status changes notify the manager. |
| Tasks | Manager creates, assigns, edits title, description, due date, priority, recurrence and status. Recurring tasks (daily on workdays, weekly, monthly) create the next copy when marked Done. |
| Carry-forward | Open tasks past their due date stay open and appear first in the next workday view, marked overdue with the **original due date**. A task keeps a count of carried days and the notes left on each close. |
| Close day | Before checkout every open task is listed with optional "why unfinished" and "next step" fields. **Check-out is always recorded**, even if work remains; unresolved work is carried forward automatically. |
| Hours | Daily duration, Monday-Sunday weekly totals and monthly totals from paired check-in/out events. Unpaired punches are flagged ("Missing check-out" / "Missing check-in") and not counted. |
| Review and points | Manager reviews a day (attendance, completed work, what was carried forward) and records positive or negative whole-number points with a reason. The ledger is append-only (enforced in the Mongoose model and with no update/delete routes). A correction is a new entry that references the original and explains why. Staff see their ledger and can reply to any entry. |
| Staff lifecycle | Manager can deactivate a login (blocked immediately on the next request). If the person has open tasks they must be handed to an active teammate in the same step. Open tasks can also be reassigned without deactivating. |

## Roles and security

* No public registration. The first manager is created by `npm run seed:manager`; the manager creates staff accounts.
* Every rule is enforced on the **backend** (JWT auth, role middleware, ownership filters). Staff requests are always scoped to their own records, and another person's task or photo returns `404`.
* Passwords are hashed with bcrypt (cost 12). Login is rate-limited. `helmet`, strict CORS, request size limits, zod validation on every body/query (also blocks Mongo operator injection).
* Attendance photos are validated by MIME type **and** file signature, limited to 5 MB, stored with random names and served only through an authenticated endpoint (the person in the photo and the manager).

## Local setup

Requirements: Node 18+ and MongoDB (local or Atlas).

```bash
# 1. Backend
cd backend
cp .env.example .env          # set MONGODB_URI, JWT_SECRET and the MANAGER_* values
npm install
npm run seed:manager          # creates the first manager from the MANAGER_* variables
npm run dev                   # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env          # leave VITE_API_URL empty in development
npm install
npm run dev                   # http://localhost:5173 (proxies /api to :5000)
```

Sign in as the manager, open **Staff** and add your team. Cameras need `https://` or `localhost`.

### Time zone

Workdays, due dates and attendance days are plain `YYYY-MM-DD` values computed in `APP_TIMEZONE`
(default `Asia/Kolkata`). Change it in `backend/.env` for another region.

## API summary

| Method and path | Who | Purpose |
| --- | --- | --- |
| `POST /api/auth/login`, `GET /api/auth/me` | all | Sign in (rate-limited), current user |
| `GET/POST /api/staff`, `PUT /api/staff/:id` | manager | List with stats, create, edit |
| `PATCH /api/staff/:id/status` | manager | Activate/deactivate (`reassignTo` required when open tasks exist) |
| `POST /api/staff/:id/reassign` | manager | Move open tasks to another active staff member |
| `GET /api/tasks`, `POST /api/tasks` | manager creates; staff list is auto-scoped to own | Search, filter, sort, paginate / create |
| `GET /api/tasks/my/plan` | staff | Overdue/carried, due today, underway, upcoming, done today |
| `GET/PUT/DELETE /api/tasks/:id` | manager (GET also assigned staff) | Details, edit (notifies assignee), delete |
| `PATCH /api/tasks/:id/status` | assigned staff | Change status (`blockedReason` when Blocked) |
| `GET /api/attendance/today` | staff | Today's punches and state |
| `POST /api/attendance/check-in`, `/check-out` | staff | Multipart: `photo` (required for check-in), `notes` JSON for check-out |
| `GET /api/attendance/hours?month=YYYY-MM&userId=` | staff (own) / manager (any) | Daily, weekly, monthly totals and flags |
| `GET /api/attendance/photo/:filename` | owner / manager | Authenticated photo download |
| `GET/POST /api/points`, `GET /api/points/review` | manager writes; staff reads own | Ledger, review of a day |
| `POST /api/points/:id/responses` | staff (own entries) / manager | Reply on a ledger entry |
| `GET /api/notifications`, `POST /api/notifications/:id/ack` | all / staff | List, acknowledge |
| `GET /api/dashboard/manager` | manager | Team KPIs and per-staff status |

## Design decisions worth knowing

* **Check-out only on the same day as check-in.** If someone forgets to check out, that day shows "Missing check-out" for the manager and the time is not guessed; the next day starts a fresh record.
* **Multiple sessions per day** (e.g. lunch) are supported: events are paired in order.
* **"Open work" at close** = open tasks that are overdue, due today, or already In Progress/Blocked. Future Todo tasks are not carried.
* **Due dates are not rewritten** when work carries forward; the task stays overdue with its original due date (`originalDueDate` never changes).
* Notifications are polled every 20 seconds (no websockets) to keep deployment simple.

## Manual test checklist

1. Seed the manager, sign in, add two staff accounts, create tasks (one due yesterday, one today, one repeating).
2. Sign in as staff: try to check in without a photo (blocked), then with one. Confirm overdue work shows first with the original due date.
3. Move a task to Blocked (reason required) and to Done; confirm the manager gets notifications.
4. As manager change a task's priority and due date; as staff confirm the toast, the amber banner and **Acknowledge**; as manager confirm "Awaiting acknowledgement" clears.
5. Staff: **Close day**, add notes, check out. Confirm the time is recorded and the tasks show "Carried forward" the next day.
6. Check **My hours** (daily/weekly/monthly) and create a missing punch by checking in and not out on a past day (edit a record in MongoDB) to see the flag.
7. Manager **Review and points**: add +3 and -2 with reasons, add a correction, confirm the original remains. Staff reply on an entry.
8. Deactivate a staff member with open tasks: reassignment is required; the old login can no longer sign in.
9. Confirm staff cannot open `/manager` pages and API calls to manager routes return `403`.

## Deploying to AWS

**Database:** create a MongoDB Atlas cluster, add a database user and allow your backend's IP/VPC. Use its URI as `MONGODB_URI`.

**Backend (Elastic Beanstalk, ECS or EC2):**
1. Set environment variables from `backend/.env.example` (`NODE_ENV=production`, a strong `JWT_SECRET`, `CLIENT_ORIGIN=https://your-frontend-domain`, `APP_TIMEZONE`).
2. Start command: `npm start` (Node 18+). Health check: `GET /api/health`.
3. **Photos:** point `UPLOAD_DIR` to a persistent volume (EBS/EFS), because container and instance disks are ephemeral. If you scale beyond one instance, move storage to S3 (replace the multer disk storage and the photo route).
4. Terminate HTTPS at the load balancer (ACM certificate). The app trusts the proxy header for rate limiting.
5. Run `npm run seed:manager` once (from a shell on the instance or a one-off task).

**Frontend (S3 + CloudFront, or Amplify):**
1. In `frontend/.env` set `VITE_API_URL=https://api.your-domain.com/api`, then `npm run build`.
2. Upload `frontend/dist` to an S3 bucket behind CloudFront (private bucket with Origin Access Control).
3. Add a CloudFront custom error response that returns `/index.html` with status 200 for 403/404 so React Router deep links work.
4. Add the CloudFront domain to the backend's `CLIENT_ORIGIN`.

Alternatively, serve both from one domain with CloudFront routing `/api/*` to the backend and everything else to S3; then leave `VITE_API_URL` empty.
