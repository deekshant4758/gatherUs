# GatherUs

**A full-stack event platform where organizations build, publish and run their own events.**

Organizations sign up, create an event, design a public landing page without code, compose a registration form and ticket categories, publish a readable link, and manage registrations from a dashboard. All registrations are free.

Built for the Addon Shareware event-platform assignment. Frontend and backend are separate apps.

## Stack and why

| Choice | Reason |
| --- | --- |
| **React 19 + Vite + TypeScript** | Matches the provided UI reference; typed API contracts. |
| **Tailwind CSS v4** | Reuses the reference's design tokens (`oklch` palette, DM Sans + Newsreader). |
| **Express + TypeScript** | Small, explicit REST API that can be explained line by line. |
| **PostgreSQL + Prisma** | Relational data fits events, ordered sections, dynamic fields, tickets and registrations; migrations and typed queries. |
| **JWT (jose) + bcryptjs** | Stateless sessions, hashed passwords, server-enforced access control. |
| **Brevo (optional)** | Free transactional email (300/day). With no key, the ticket link is logged to the server console. |
| **PostgreSQL images, optional Cloudinary** | Uploads are compressed in the browser, capped at 2 MB and stored in the database. Set `CLOUDINARY_URL` to send new uploads to Cloudinary instead. |
| **qrcode** | Server-side QR tickets and ticket links in confirmation emails. |

## Features

**Core (modules 1–9)**

1. **Organization auth** — signup with name, email, phone, password, logo and description; login/logout; hashed passwords; server-enforced per-organization isolation.
2. **Organization dashboard** — event counts, active events, total registrations, upcoming/past events, recent registrations, quick "New event".
3. **Event creation** — details, category, date, times, venue, format, organizer/contact, banner, logo, promo video, registration cap.
4. **Landing page builder** — two templates, hero editor, About / Schedule / Speakers / Sponsors / Venue / FAQs / Contact sections, add/remove/reorder (drag or up/down), show/hide, colors, heading font, cover upload, live and full-page preview.
5. **Dynamic form builder** — core name/email/phone fields plus short/long text, email, phone, number, dropdown, radio, checkbox, date; required toggles, options, min/max rules, presets, live preview; validated client and server side.
6. **Ticket categories & capacity** — multiple free categories, per-category quantity, event cap, registration window, remaining seats, automatic closure. Seat claims are atomic, so concurrent registrations cannot oversell.
7. **Publishing** — readable URL (`/event/signal-summit-2027`); publish, unpublish, close registration, cancel. Only published, active, non-taken-down events are public.
8. **Participant registration** — all answers saved, unique `GU-XXXXXXXX` ID, ticket category stored, confirmation page, confirmation email, printable QR ticket with `.ics` download.
9. **Event management** — totals, seats left, per-category stats, 14-day chart, search (name/email/phone), ticket/date filters, participant details, CSV export, event actions.

**Bonus included**

- **Admin panel** (separate login): platform stats, all organizations, activate/deactivate organizations, all events, take down/restore events.
- QR ticket, print view and calendar download.
- Drag-and-drop reordering with accessible up/down fallbacks.
- Two landing page templates.
- Registrations-over-time chart; promotional video link.
- API smoke test covering 41 end-to-end checks.

**Not built:** file-upload form field, multiple gallery images, team members/roles, password reset, individual cancellation, check-in scanner, email to organizer.

## Screens

| Route | Audience | Purpose |
| --- | --- | --- |
| `/` | Public | Marketing page |
| `/signup`, `/login` | Organizer | Create workspace / sign in |
| `/dashboard` | Organizer | Stats, upcoming/past events, recent registrations |
| `/dashboard/events`, `/new` | Organizer | Event list / create |
| `/dashboard/events/:id` | Organizer | Overview, publish, registration controls |
| `/dashboard/events/:id/edit` | Organizer | Edit details |
| `/dashboard/events/:id/page` | Organizer | Landing page builder |
| `/dashboard/events/:id/form` | Organizer | Form builder |
| `/dashboard/events/:id/tickets` | Organizer | Categories, capacity, registration window |
| `/dashboard/events/:id/participants` | Organizer | Participants, filters, CSV export |
| `/dashboard/events/:id/preview` | Organizer | Full-page preview |
| `/dashboard/settings` | Organizer | Profile and password |
| `/event/:slug` | Public | Event page; registration opens in a modal |
| `/ticket/:code` | Public | Confirmation + QR ticket |
| `/admin/login`, `/admin` | Admin | Platform administration (bonus) |

## Run it locally

**Prerequisites:** Node.js 20.19+ (22 recommended), PostgreSQL 14+, npm.

```bash
npm install          # root tooling
npm run install:all  # backend + frontend
```

Create a database (Docker example, or any local PostgreSQL instance):

```bash
docker run -d --name gatherus-db \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=gatherus \
  -p 5433:5432 postgres:16-alpine
```

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key backend variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | API port (default `4000`) |
| `SESSION_SECRET` | JWT signing secret (`openssl rand -base64 32`) |
| `APP_URL` | Frontend URL used in emails/QRs |
| `FRONTEND_URL` | CORS allowlist (comma separated) |
| `BREVO_API_KEY` | Optional; without it emails log to console |
| `EMAIL_FROM` | A sender verified in Brevo |
| `CLOUDINARY_URL` | Optional; `cloudinary://key:secret@cloud` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Platform admin created by the seed |

`frontend/.env`: leave `VITE_API_URL=""` in development (Vite proxies `/api` to `:4000`).

```bash
cd backend
npx prisma migrate deploy   # or `migrate dev` while developing
npm run db:seed
```

> `db:seed` is safe: it seeds demo data only when the database has no organizations. Use `db:seed:force` (or `SEED_RESET=1`) to wipe and reseed.

Start both apps from the root with `npm run dev`, or run `npm run dev` in `backend/` and `frontend/` separately. Open **http://localhost:5173**.

### Demo credentials

| Role | Email | Password |
| --- | --- | --- |
| Organizer (Northstar Labs) | `hello@northstarlabs.co` | `Password123!` |
| Organizer (Fieldnotes Studio) | `studio@fieldnotes.co` | `Password123!` |
| Platform admin | `admin@gatherus.app` | `Admin@12345` |

Seeded public page: `/event/signal-summit-2027`.

## Data model

```mermaid
erDiagram
    ORGANIZATION ||--o{ EVENT : owns
    EVENT ||--o{ PAGE_SECTION : "ordered sections"
    EVENT ||--o{ FORM_FIELD : "registration form"
    EVENT ||--o{ TICKET_CATEGORY : offers
    EVENT ||--o{ REGISTRATION : receives
    TICKET_CATEGORY ||--o{ REGISTRATION : "filled by"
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
        string category
        datetime startsAt
        datetime endsAt
        string venue
        string format
        string organizerName
        string contactEmail
        string bannerUrl
        string logoUrl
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
        json content
        boolean isVisible
    }
    FORM_FIELD {
        string id
        string eventId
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
    ADMIN_USER {
        string id
        string email
        string passwordHash
    }
    UPLOAD {
        string id
        string mime
        bytes data
        int size
    }
```

**Design notes**

- Sections use `position` and type-validated JSON, so pages stay flexible without schema churn.
- Answers are stored as JSON keyed by `FormField.id`; renaming a label never breaks old answers. Name/email/phone are also copied into typed columns for search, export and email.
- Capacity is counter-based: `Event.registrationCount` and `TicketCategory.booked` increment with conditional `updateMany` calls inside the registration transaction, preventing oversell.
- Core fields (`name`, `email`, `phone`) carry a `systemKey` and cannot be deleted; the ticket and email rely on them.
- Images live in `Upload` and are served from `/api/images/:id` with relative URLs, so the domain can change without rewriting rows.
- One registration per email per event is a database constraint, not just a UI check.

## API overview

All organizer routes require `Authorization: Bearer <token>` and scope every query by the authenticated organization. Admin routes require a separate admin token.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/auth/signup`, `/api/auth/login` | Create organization / sign in |
| `GET` | `/api/auth/me`, `/api/dashboard` | Session and dashboard data |
| `PATCH` | `/api/organization` | Update profile |
| `GET/POST` | `/api/events` | List / create |
| `GET/PATCH/DELETE` | `/api/events/:id` | Read / update / delete |
| `PATCH` | `/api/events/:id/status` | Publish, unpublish, close, cancel |
| `PUT` | `/api/events/:id/page`, `/form`, `/tickets` | Save builders |
| `GET` | `/api/events/:id/participants` (+ `/export.csv`) | Participants and CSV |
| `GET` | `/api/public/events/:slug` | Public page + registration state |
| `POST` | `/api/public/events/:slug/register` | Submit registration |
| `GET` | `/api/public/tickets/:code` | Ticket + QR data URL |
| `POST` | `/api/uploads`, `/api/uploads/signup` | Image upload (signup is rate-limited) |
| `GET` | `/api/images/:id` | Public cached image |
| `POST` | `/api/admin/login` | Admin login |
| `GET/PATCH` | `/api/admin/stats`, `/organizations`, `/events` | Platform stats and moderation |
| `GET` | `/api/health` | Health check |

Errors return `{ "error": "message", "fieldErrors": { ... } }` with an appropriate status code.

## Security

- Passwords hashed with **bcrypt** (cost 10); hashes never returned.
- **Signed JWTs** (HS256, 7-day expiry) sent as bearer tokens. A same-site httpOnly cookie is the recommended hardening step if the API is proxied under the frontend domain.
- **Server-side organization scoping** on every organizer query. The smoke test proves another organization gets `404` for an event and its CSV.
- Admin lives in a **separate table and token**; organizers cannot reach admin routes and vice versa.
- **Zod validation on the server**, matching rules on the client; dynamic field rules re-checked on submission.
- **Rate limiting** on signup, login, admin login and public registration.
- Deactivated organizations cannot log in and their events vanish from public queries; taken-down events are hidden and cannot be republished.
- **Uploads**: 2 MB cap, MIME check plus file-signature detection, immutable cache headers.
- Honeypot field on public registration. Secrets stay in `.env` (git-ignored); `.env.example` files are provided.

## Verification

```bash
cd backend  && npm run typecheck && npm run build && node scripts/smoke.mjs
cd frontend && npm run typecheck && npm run build
```

The smoke test covers 41 checks: health, admin and organizer auth, bad credentials, signup, uploads, dashboard, event defaults, builder persistence, tickets, publishing, public page, registration, duplicate email, QR ticket, participant stats/search, CSV contents, cross-organization denial and deletion. A headless Chrome pass over the main routes reported no runtime errors.

## Assumptions

1. **Free events only** — no payments; ticket categories group attendees and control capacity.
2. **Event times are wall-clock values stored in UTC** and shown identically to every visitor. Per-event timezones are a future improvement.
3. **Name and email are mandatory core fields**; phone is optional. They power the email and ticket and cannot be deleted.
4. **One section per type** on a page (one About, one Schedule, …), keeping the editor simple.
5. **No cancellation/refund flow**; organizers close registration or cancel the event.
6. **Images default to PostgreSQL** to avoid a paid dependency; the 2 MB cap and browser compression are intentional.
7. **The demo seed is safe** — it only runs on an empty database; `db:seed:force` is the opt-in destructive path.
8. **Email is best-effort** — a failed send never fails a registration.
9. **The platform admin is seeded from environment variables**; there are no screens for managing additional admins.

## Known issues / next steps

- Single JS bundle (~150 kB gzip); route-level lazy loading would improve first paint.
- No password reset or email verification.
- No team members or granular roles.
- No automated browser tests; the smoke test and production builds are the automated checks.
- Uploaded images could move to object storage for larger deployments.
- Admin moderation is event-level; organization deletion/archiving is not exposed.
