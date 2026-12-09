# GatherUs

**A full-stack event platform for organizations that care how the whole thing feels.**

Organizations create an account, build an event, design a public landing page without code, compose a registration form and ticket categories, publish a readable public link, and manage every registration from one dashboard. All registrations are free.

Built as the Addon Shareware event-platform assignment, with a frontend and backend kept in separate applications.

---

## 1. What is inside

| Folder | What it is |
| --- | --- |
| `backend/` | Express + TypeScript REST API, Prisma, PostgreSQL, JWT auth, email, image storage, QR generation |
| `frontend/` | Vite + React 19 + TypeScript single-page app with Tailwind CSS v4 |
| `GatherUs UI/` | The provided visual reference (intentionally git-ignored) |
| `render.yaml` | Render blueprint for the free API deployment |

### Stack and why

- **React 19 + Vite + TypeScript** — the UI references are Vite/React screens, so the implementation matches their structure and speed. TypeScript keeps the API contracts honest.
- **Tailwind CSS v4** — the reference uses design tokens from Tailwind v4 (`oklch` palette, DM Sans + Newsreader). The app reuses that language.
- **Express + TypeScript** — small, explicit REST API. Every route can be read and explained in an interview; no framework magic.
- **PostgreSQL + Prisma** — relational data fits events, ordered sections, dynamic fields, tickets and registrations. Prisma gives typed queries, migrations and a clear schema. Works on free Neon/Supabase.
- **JWT (jose) + bcryptjs** — stateless sessions and hashed passwords. The browser sends a bearer token; the API never trusts a hidden UI.
- **Brevo (optional)** — transactional confirmation email on a free tier (300 emails/day). Without a key the API logs the ticket link to the server console, so local development works with zero services.
- **Image storage with an optional object store** — by default, images are compressed in the browser, capped at 2 MB and stored in PostgreSQL, which keeps local development free. Set `CLOUDINARY_URL` in production and new uploads go to Cloudinary instead, keeping the database small. The storage layer is isolated in one route, so swapping providers stays small.
- **QR codes** — generated server-side with `qrcode`; the ticket page shows the code and the confirmation email links to it.

---

## 2. Features

### Core (Modules 1–9)

1. **Organization registration & authentication** — sign up with organization name, email, phone, password, logo and description; login/logout; hashed passwords; every organization only sees its own data, enforced on the server.
2. **Organization dashboard** — total events, active events, total registrations, upcoming and past events, recent registrations and a quick "New event" action.
3. **Event creation** — name, description, category, date, start/end time, venue, in-person/online, organizer and contact details, banner, logo, promotional video link and a maximum registration count.
4. **Landing page builder** — two templates (Editorial and Modern), hero editor, About / Schedule / Speakers / Sponsors / Venue / FAQs / Contact sections, add/remove/reorder (drag handle **and** up/down buttons), show/hide, custom primary and accent colors, heading font, cover image upload, live preview and a full-page preview route.
5. **Dynamic registration form builder** — link-style field builder with name/email/phone locked as core fields; short text, long text, email, phone, number, dropdown, radio, checkbox and date types; required toggles; options editor; min/max length and number rules; common field presets; live attendee preview. The form is rendered automatically on the public page and validated in the browser and on the server.
6. **Ticket categories & capacity** — multiple free categories with their own quantities, a maximum registrations cap, registration start/end dates, remaining-seat display, and automatic closure when seats or time run out. Seat claims use atomic counter updates inside a transaction, so two simultaneous registrations cannot oversell a category.
7. **Publishing & public link** — readable unique URL such as `/event/signal-summit-2027`; publish, unpublish, close registration, or cancel the event. Only published, active, non-taken-down events are public.
8. **Participant registration** — every answer saved, unique registration ID (`GU-XXXXXXXX`), chosen ticket category stored, confirmation page, confirmation email, and a downloadable/printable QR ticket with an `.ics` calendar file.
9. **Event management dashboard** — registrations total, seats left, per-category stats, 14-day registrations chart, participant search (name/email/phone), ticket and date filters, full participant details, CSV export, and event actions (edit, page, form, tickets, publish/unpublish, close registration, cancel, delete).

### Bonus items included

- **Admin panel** with separate login: platform stats, all organizations, activate/deactivate organizations, all events, take down/restore events.
- **QR ticket** + print view + calendar download.
- **Drag-and-drop** section and form-field reordering, with accessible up/down fallbacks.
- **Two landing page templates.**
- **Registrations-over-time chart.**
- **Promotional video link.**
- **API smoke test** covering 37 end-to-end checks.

### Not built (see limitations)

File-upload form field, multiple event gallery images, team members/roles, password reset, individual registration cancellation, check-in scanner, and email to the organizer.

---

## 3. Screens

| Route | Audience | Purpose |
| --- | --- | --- |
| `/` | Public | Marketing page |
| `/signup`, `/login` | Organizer | Create workspace / sign in |
| `/dashboard` | Organizer | Stats, upcoming and past events, recent registrations |
| `/dashboard/events` | Organizer | All events with filters and search |
| `/dashboard/events/new` | Organizer | Create event |
| `/dashboard/events/:id` | Organizer | Event overview, publish, registration controls, checklist |
| `/dashboard/events/:id/edit` | Organizer | Edit event details |
| `/dashboard/events/:id/page` | Organizer | Landing page builder |
| `/dashboard/events/:id/form` | Organizer | Registration form builder |
| `/dashboard/events/:id/tickets` | Organizer | Ticket categories, capacity, registration window |
| `/dashboard/events/:id/participants` | Organizer | Participant management and CSV export |
| `/dashboard/events/:id/preview` | Organizer | Full-page preview before publishing |
| `/dashboard/settings` | Organizer | Organization profile |
| `/event/:slug` | Public | Live event page + registration form |
| `/ticket/:code` | Public | Confirmation + QR ticket |
| `/admin/login`, `/admin` | Admin | Platform administration |

---

## 4. Run it locally

### Prerequisites

- Node.js **20.19+** (Node 22 recommended)
- PostgreSQL 14+ (local service, Docker, or a free Neon database)
- npm

### 1. Install

From the project root:

```bash
npm install          # root tooling (concurrently)
npm run install:all  # backend + frontend dependencies
```

> Prefer separate terminals? You can skip the root install and run `npm install` inside `backend/` and `frontend/` independently.

### 2. Create a database

Any PostgreSQL instance works. Examples:

```bash
# Docker
docker run -d --name gatherus-db \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=gatherus \
  -p 5433:5432 postgres:16-alpine

# or use a local PostgreSQL and create the database
createdb gatherus
```

A free [Neon](https://neon.tech) project is also fine; append `?sslmode=require` to its connection string.

### 3. Configure environment

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env`:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | API port (default `4000`) |
| `SESSION_SECRET` | Long random string used to sign JWTs (`openssl rand -base64 32`) |
| `APP_URL` | Public URL of the frontend; used in emails and QR codes (`http://localhost:5173`) |
| `FRONTEND_URL` | Allowed CORS origin(s), comma separated |
| `BREVO_API_KEY` | Optional. Without it, confirmation emails are logged to the console |
| `EMAIL_FROM` | Verified sender name/address for Brevo |
| `CLOUDINARY_URL` | Optional. `cloudinary://key:secret@cloud`; when set, images go to Cloudinary instead of PostgreSQL |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Platform admin created by the seed |

`frontend/.env`:

```bash
# Leave empty in development: Vite proxies /api to http://localhost:4000
VITE_API_URL=""
```

### 4. Migrate and seed

```bash
cd backend
npx prisma migrate deploy   # or `npx prisma migrate dev` while developing
npm run db:seed
```

> `npm run db:seed` is safe by default: it seeds the demo organizations, admin, events, page content, fields, tickets and registrations only when the database has no organizations yet. Use `npm run db:seed:force` (or `SEED_RESET=1`) to wipe and reseed a database you own.

### 5. Start

From the root:

```bash
npm run dev
```

or in two terminals:

```bash
cd backend && npm run dev    # http://localhost:4000
cd frontend && npm run dev   # http://localhost:5173
```

Open **http://localhost:5173**.

### Demo credentials

| Role | Email | Password |
| --- | --- | --- |
| Organizer (Northstar Labs) | `hello@northstarlabs.co` | `Password123!` |
| Organizer (Fieldnotes Studio) | `studio@fieldnotes.co` | `Password123!` |
| Platform admin | `admin@gatherus.app` | `Admin@12345` |

A seeded public page is at `/event/signal-summit-2027`.

---

## 5. Data model

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : owns
    EVENT ||--o{ PAGE_SECTION : "ordered sections"
    EVENT ||--o{ FORM_FIELD : "registration form"
    EVENT ||--o{ TICKET_CATEGORY : offers
    EVENT ||--o{ REGISTRATION : receives
    TICKET_CATEGORY ||--o{ REGISTRATION : "filled by"
    ADMIN_USER {
        string id
        string email
        string passwordHash
    }
    ORGANIZATION {
        string id
        string name
        string slug
        string email
        string phone
        string passwordHash
        string logoUrl
        string description
        boolean isActive
    }
    EVENT {
        string id
        string orgId
        string name
        string slug
        string description
        string category
        datetime startsAt
        datetime endsAt
        string venue
        string format
        string organizerName
        string contactEmail
        string bannerUrl
        string logoUrl
        string promoVideoUrl
        string status
        boolean registrationOpen
        datetime registrationStartAt
        datetime registrationEndAt
        int maxRegistrations
        int registrationCount
        json theme
        boolean takenDown
    }
    PAGE_SECTION {
        string id
        string eventId
        string type
        int position
        string title
        json content
        boolean isVisible
    }
    FORM_FIELD {
        string id
        string eventId
        string key
        string label
        string type
        string systemKey
        boolean required
        json options
        int position
    }
    TICKET_CATEGORY {
        string id
        string eventId
        string name
        int quantity
        int booked
        int position
    }
    REGISTRATION {
        string id
        string eventId
        string ticketId
        string code
        string name
        string email
        string phone
        json answers
        datetime createdAt
    }
    UPLOAD {
        string id
        string mime
        bytes data
        int size
    }
```

### Design notes

- **Ordered sections** use `position` rather than a rigid layout column. Each type has validated JSON content, based on the section type.
- **Dynamic answers** are stored as JSON keyed by `FormField.id`, so renaming a field label never breaks old answers. Core values are copied to typed columns (`name`, `email`, `phone`) for searching, export and email.
- **Capacity is counter-based.** `Event.registrationCount` and `TicketCategory.booked` are incremented with conditional `updateMany` calls in the same transaction as the registration insert. This prevents overselling under concurrent requests and automatically rolls back if the insert fails.
- **Core form fields** (`name`, `email`, `phone`) are marked with `systemKey`; they cannot be deleted or retyped because the confirmation email and ticket rely on them. Other fields are fully editable/removable.
- **Images live in `Upload`** and are served at `/api/images/:id`. URLs are stored relative (`/api/images/...`) so the domain can change without rewriting rows.
- **Unique email per event** is a database constraint (`@@unique([eventId, email])`), not just a UI check.

---

## 6. API overview

All organizer routes require `Authorization: Bearer <token>` and scope every query by the authenticated organization. Admin routes additionally require an admin token.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | Create organization + session |
| `POST` | `/api/auth/login` | Organizer login |
| `GET` | `/api/auth/me` | Current organization + counts |
| `GET` | `/api/dashboard` | Dashboard data |
| `PATCH` | `/api/organization` | Update profile |
| `GET` | `/api/events` | Organization's events |
| `POST` | `/api/events` | Create event + defaults |
| `GET/PATCH/DELETE` | `/api/events/:id` | Read/update/delete |
| `PATCH` | `/api/events/:id/status` | Publish, unpublish, close registration, cancel |
| `PUT` | `/api/events/:id/page` | Save theme, hero and ordered sections |
| `PUT` | `/api/events/:id/form` | Save dynamic form fields |
| `PUT` | `/api/events/:id/tickets` | Save categories, cap and window |
| `GET` | `/api/events/:id/participants` | Filtered participants + stats |
| `GET` | `/api/events/:id/participants/export.csv` | CSV export (same filters) |
| `GET` | `/api/public/events/:slug` | Public page data + registration state |
| `POST` | `/api/public/events/:slug/register` | Submit registration |
| `GET` | `/api/public/tickets/:code` | Ticket lookup + QR data URL |
| `POST` | `/api/uploads` | Authenticated image upload |
| `POST` | `/api/uploads/signup` | Rate-limited logo upload during signup |
| `GET` | `/api/images/:id` | Public cached image |
| `POST` | `/api/admin/login` | Admin login |
| `GET` | `/api/admin/stats` | Platform stats |
| `GET/PATCH` | `/api/admin/organizations` | List / activate-deactivate |
| `GET/PATCH` | `/api/admin/events` | List / take down-restore |
| `GET` | `/api/health` | Health check |

Errors return `{ "error": "message", "fieldErrors": { ... } }` with an appropriate status code.

---

## 7. Security decisions

- Passwords are hashed with **bcrypt** (cost 10); hashes are never returned by any endpoint.
- Sessions are **signed JWTs** (HS256, 7-day expiry). The token is stored in `localStorage` and sent as a bearer token. This keeps cross-origin deployment simple; a same-site httpOnly cookie is the recommended hardening step if the API is proxied under the frontend domain.
- **Server-side organization scoping**: every organizer query includes `orgId` from the verified token. The smoke test proves another organization receives `404` for an event and its CSV export.
- **Admin** lives in a separate table with a separate role and token; organizers cannot access admin routes and vice versa.
- **Validation on both sides** with Zod schemas on the server and matching rules in the client. Dynamic field rules (required, email/phone format, options, min/max) are enforced again when a registration is submitted.
- **Rate limiting** on signup/login, admin login and public registration.
- **Deactivated organizations** are blocked at login and their events disappear from public queries.
- **Taken-down events** are hidden from the public page and ticket lookup, and cannot be republished by the organizer.
- **Upload safety**: authenticated uploads, plus a rate-limited public upload used only for the signup logo (12 per hour per IP). 2 MB limit, MIME check plus file-signature detection, served with an immutable cache and correct content type.
- **Honeypot field** on public registration.
- Secrets are read from environment variables; `.env` files are git-ignored and `.env.example` files are provided.

---

## 8. Deploy for free — no credit card, $0

This stack is verified against each provider's free plan in December 2026. None of these accounts requires a payment method.

| Piece | Service | Free allowance | Trade-off |
| --- | --- | --- | --- |
| Web app | Cloudflare Pages | Unlimited static requests and bandwidth | `*.pages.dev` subdomain |
| API | Render free web service | 750 instance hours/month, 512 MB RAM | Sleeps after 15 idle minutes; ~1 minute to wake |
| Database | Neon Free | 1 GB Postgres, 100 CU-hours/month | Suspends after 5 idle minutes |
| Email (optional) | Brevo Free | 300 emails/day | Verify a sender first |
| Images (optional) | Cloudinary Free | ~25 credits/month | Only needed if the database fills up |

Do **not** use Render's free Postgres for this: it is deleted 30 days after creation. Neon's free plan is permanent and asks for no card.

You need accounts on GitHub, Cloudflare, Render and Neon. Brevo and Cloudinary are optional.

### 1. Push the repository to GitHub

Cloudflare and Render both deploy from Git. Create an empty repository and push this project:

```bash
git add .
git commit -m "GatherUs"
git remote add origin https://github.com/<you>/gatherus.git
git push -u origin main
```

`.env` files are git-ignored; no secrets are pushed.

### 2. Database — Neon

1. Create a project at [neon.com](https://neon.com) on the **Free** plan, in the region closest to your Render region (Frankfurt or Oregon are good choices).
2. Open **Connection details** and copy the **direct** connection string — the host without `-pooler`. The API is a long-running server, so it does not need Neon's pooler, and migrations are safer on the direct connection.
3. Make sure it ends with `?sslmode=require` (Neon adds this by default).

Keep the string; you will paste it into Render in the next step.

### 3. API — Render

1. In Render, choose **New → Blueprint**, select the repository and apply it. `render.yaml` creates one free web service from `backend/`.
2. Render prompts for the values marked `sync: false`:

```env
DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
SESSION_SECRET=<run: openssl rand -base64 32>
APP_URL=https://gatherus.pages.dev        # temporary; updated in step 5
FRONTEND_URL=https://gatherus.pages.dev   # temporary; updated in step 5
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=<a strong password you choose>
```

3. Deploy. The build runs `npm install --include=dev && npm run build`; the start command runs `prisma migrate deploy`, the safe seed (only on an empty database) and then the compiled API.
4. When the deploy is live, open `https://<service>.onrender.com/api/health` — it should return `{"ok":true,"service":"gatherus-api"}`.

Free plan facts that matter: 750 instance hours a month (a sleeping service uses none), 5 GB bandwidth, and the first request after 15 idle minutes takes about a minute. That is a cold start, not an outage; the UI's loading states cover it.

Manual service settings, if you skip the blueprint:

- Root directory `backend`
- Build `npm install --include=dev && npm run build`
- Start `npm run start`
- Health check `/api/health`
- Plan **Free**

### 4. Frontend — Cloudflare Pages

1. In Cloudflare, open **Workers & Pages → Create → Pages → Connect to Git** and pick the repository.
2. Configure the build:
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variable:** `NODE_VERSION=22` (Vite 7 needs Node 20.19+)
   - **Environment variable:** `VITE_API_URL=https://<service>.onrender.com` (no trailing slash)
3. Save and deploy. `frontend/public/_redirects` already contains `/* /index.html 200`, so refreshing `/dashboard/events/...` or `/event/<slug>` resolves to the app instead of a 404.
4. Copy the production URL, e.g. `https://gatherus.pages.dev`.

`VITE_API_URL` is compiled into the bundle. If the API URL changes later, edit the variable and redeploy the frontend — editing it alone does nothing.

> Vercel also works (root `frontend`, env `VITE_API_URL`, `vercel.json` already rewrites routes), but the Hobby plan is licensed for **personal, non-commercial** projects only. Cloudflare Pages has no such restriction and is the recommended host for something you may charge for later.

### 5. Connect the two

1. In Render, open the API service → **Environment** and set `APP_URL` and `FRONTEND_URL` to the real Pages URL (for example `https://gatherus.pages.dev`), with no trailing slash.
2. Save; Render redeploys automatically.
3. `APP_URL` is used in confirmation emails, ticket links and QR codes. `FRONTEND_URL` is the CORS allowlist. If they are wrong, the browser blocks every API call and ticket emails point at the wrong site.
4. To allow multiple origins (a custom domain plus `pages.dev`), comma-separate them: `https://gatherus.app,https://gatherus.pages.dev`.

Verify end to end: sign in, open the seeded public event, register with a fresh email, open the ticket, sign in to `/admin`, and load the participants page.

### 6. First-run hygiene

On a fresh database the start command seeds demo data: two organizations, two events, registrations and the admin account from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

Before sharing the URL:

- Sign in to `/admin` and change `ADMIN_PASSWORD` if you have not set a strong one.
- The demo organizer password is documented in this README. Either sign in as `hello@northstarlabs.co` and change it under **Settings → Password**, or deactivate both demo organizations in the admin panel.
- Delete the seeded events if you want a clean workspace.

The seed is safe on redeploys: it exits when an organization already exists.

### 7. Email — Brevo (optional)

Without email the product still works: registration succeeds, the confirmation screen tells the guest to save or print the ticket, and the API logs the ticket link.

1. Create a free [Brevo](https://brevo.com) account and verify a sender email (or a whole domain).
2. Copy an API key and add to Render: `BREVO_API_KEY=<key>` and `EMAIL_FROM=GatherUs <the-address-you-verified>`.
3. Redeploy. Brevo's free tier sends 300 emails/day.

### 8. Images — Cloudinary (optional)

Images are compressed in the browser (max 2 MB) and stored in Postgres by default, which is fine for a demo but counts against Neon's 1 GB.

1. Create a free [Cloudinary](https://cloudinary.com) account.
2. Copy the API environment variable (`cloudinary://key:secret@cloud_name`) into Render as `CLOUDINARY_URL`.
3. Redeploy. New uploads go to Cloudinary; existing images in Postgres keep working.

### 9. Keep the API warm (optional)

Render sleeps the API after 15 idle minutes. A free monitor such as [cron-job.org](https://cron-job.org) can request `https://<service>.onrender.com/api/health` every 14 minutes and keep it awake. The arithmetic is tight but still $0: 31 days × 24 hours ≈ 744 of the 750 free instance hours, so disable the monitor near the end of the month or accept cold starts instead. A sleeping service uses no hours.

### 10. Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| "Can't reach the GatherUs API" on first load | The free API is waking up. Wait ~60 seconds and retry; check `/api/health`. |
| Browser console shows a CORS error | `FRONTEND_URL` must exactly match the browser origin: `https://`, no trailing slash, no path. Redeploy after changing it. |
| Cloudflare preview URL fails but production works | Preview deployments use a different `*.pages.dev` origin. Add it to `FRONTEND_URL` (comma-separated) or test on production. |
| Emails never arrive | Verify the sender in Brevo, check `EMAIL_FROM`, and inspect the Render logs for `[gatherus:email]`. The ticket page does not depend on email. |
| Render build fails with `prisma: not found` | Keep `--include=dev` in the build command; the Prisma CLI and TypeScript are dev dependencies. |
| Neon storage full / writes fail | 1 GB reached. Add Cloudinary, or remove `Upload` rows you no longer need. |
| Render suspends the service mid-month | The 5 GB free bandwidth cap was reached. It resumes next month; there is no bill without a payment method on file. |

### 11. What stays free

All limits above are hard caps, not trials, and no account needs a card:

- **Cloudflare Pages:** free static hosting with SSL and unlimited requests on `pages.dev`.
- **Render:** free web service; without a payment method it suspends rather than bills.
- **Neon:** free project; compute suspends when the monthly quota is exhausted.
- **Brevo:** 300 emails/day; sending stops at the cap.
- **Cloudinary:** monthly credit allowance; uploads stop at the cap.

The only unavoidable compromise is the Render cold start after idle periods. Everything else — signup, builders, publishing, registration, QR tickets, CSV export, admin moderation — works fully.

---

## 9. Verification

```bash
# Backend
cd backend
npm run typecheck
npm run build
node scripts/smoke.mjs      # API must be running on :4000

# Frontend
cd frontend
npm run typecheck
npm run build
```

A headless Chrome render check of the home page, public event, QR ticket, dashboard, page builder, form builder, participants and tickets completed with no runtime exceptions or console errors.

The smoke test (`backend/scripts/smoke.mjs`) covers 41 checks: health, admin auth, organizer auth, invalid credentials, signup and authenticated image uploads, image serving, invalid-upload rejection, dashboard, event creation defaults, page builder persistence, form builder fields/options, ticket categories, publishing, public page, registration, duplicate email, QR ticket, participant stats/search, CSV contents, cross-organization access denial, unauthenticated access and deletion.

---

## 10. Assumptions

1. **Free events only** — no payments, as specified. Ticket categories only group attendees and control capacity.
2. **Event times are wall-clock values stored in UTC.** The date/time entered by the organizer is shown exactly the same to every visitor (the UI labels times “UTC”). A future improvement is a per-event IANA timezone.
3. **Name and email are mandatory core fields**; phone is included but optional. They power the confirmation email/ticket and cannot be deleted. All other fields are configurable.
4. **One section per type** on a landing page (one About, one Schedule, etc.). This keeps the page scannable and the editor simple.
5. **No individual cancellation/refund flow**; registrations are free and treated as final. Organizers can close registration or cancel the event.
6. **Images are stored in the database** to avoid any paid storage dependency. The 2 MB cap and browser compression are intentional.
7. **Demo seed is destructive.** It exists so reviewers can explore a populated product immediately.
8. **Email is best-effort.** A failed email never fails a registration; the ticket page is always available.
9. **The platform admin is seeded from environment variables**, and this assignment does not include admin management screens for other admins.

## 11. Known issues / next steps

- The frontend is a single JS bundle (~146 kB gzip). Route-level lazy loading would improve first paint on slow connections.
- No password reset or email verification.
- No organization team members or granular roles.
- No automated browser tests; the API smoke test and production builds are the automated checks.
- Uploaded images could be moved to object storage for larger deployments.
- Admin takeover is event-level; organization deletion/archiving is not exposed.
- No file-upload registration field or event image gallery (bonus items left out).
