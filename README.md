# portfolio-backend

Node.js + Express 5 API for Sajjad Ahmad's portfolio:

- **Content API**: projects, services, skills, experience, certifications… stored in MongoDB and served to the public site.
- **Contact requests**: the booking form on `/contact` posts here; every request is saved in MongoDB (the admin inbox) and emailed to you with Nodemailer (Gmail).
- **Admin sign-in**: Google or GitHub, limited to the emails in `ADMIN_EMAILS`, used by the `admin` app.

## Run

```bash
npm install
cp .env.example .env   # fill in the values
npm run seed           # first time only: copies the site's current content into MongoDB
npm run dev            # http://localhost:4000/api/health
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Start with auto-reload (reads `.env`) |
| `npm run build` / `npm start` | Compile to `dist/` and run it |
| `npm run seed` | Fill empty collections from `src/seed/content.json` (never overwrites edits) |
| `npm run seed:force` | Replace all content with the snapshot |
| `npm run mail:test` | Check the Gmail login and send one test email to `MAIL_TO` |
| `npm run typecheck` | TypeScript check |

## Environment

See `.env.example`. `MONGO_URL` is tried first; if the `mongodb+srv` DNS lookup fails, `MONGO_LEGACY_STRING` is used.

## Structure

```
server.ts                entry (repo root): exported app for Vercel; listen() everywhere else
src/
  app.ts                 Express app: helmet, CORS, JSON, cookies, logging, rate limit, routes, errors
  config/                env (validated with zod), db, content collections
  models/                ContentItem, Message (mongoose)
  middleware/            requireAdmin + requireJson (auth/CSRF), validateBody (zod), rate limits, errors
  services/              mailer (Nodemailer), session (JWT cookie), revalidate (refresh the site)
  controllers/           auth, contact, content, messages
  routes/                /api/auth, /api/admin, public routes
  validators/            zod schemas
  scripts/               seed, mail-test
  seed/content.json      snapshot of the site's content
```

## Endpoints

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/health` | public |
| GET | `/api/content/:collection` | public (published items) |
| POST | `/api/contact` | public, 5 per 15 min per visitor |
| GET | `/api/auth/providers`, `/api/auth/google`, `/api/auth/github` (+ `/callback`) | sign-in |
| GET / POST | `/api/auth/me`, `/api/auth/logout` | admin |
| GET | `/api/admin/stats` | admin |
| GET, PATCH, DELETE | `/api/admin/messages[/:id]` | admin |
| GET, POST, PATCH, DELETE, PUT | `/api/admin/content[/:collection[/:id \| /order]]` | admin |

Collections: `projects, services, processSteps, engagements, serviceFaqs, experience, skills, certifications, awards, principles, aboutStats`.
