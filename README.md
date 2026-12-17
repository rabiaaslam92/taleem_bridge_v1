# تعلیم برِج — TaleemBridge Adult Pathways

An Urdu-only (right-to-left) progressive web app for adult Pakistani women with little or no literacy. It helps them:
- find nearby literacy, non-formal and skills learning, seeded from NCHD district offices;
- get an **honest, rule-based learning pathway** and a **one-year plan**;
- tell their story **by voice**, which then fills the form automatically.

Facilitators help learners in person. Admins verify the centre directory and supervise the AI.

- **Stack:** React 19 + Vite + Tailwind (PWA) · Vercel serverless `/api` · Supabase (Postgres + Auth + RLS) · Groq (gpt-oss, Whisper) · optional Azure Urdu TTS.
- **Deploy:** see [docs/DEPLOY.md](docs/DEPLOY.md).
- **Product spec:** [docs/PRD_v1.1.md](docs/PRD_v1.1.md).
- **Acceptance checklist:** [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md).

## Quick start
```bash
npm install
cp .env.example .env     # leave Supabase blank → demo mode (guest only, device storage)
npm run dev
```

## Design principles
1. **Rules decide, AI explains.** `src/lib/rules/engine.ts` produces the pathway. The AI only explains, extracts or drafts, and every AI output is validated:
   - enum whitelist;
   - numbers must appear in the sources;
   - cited source ids must exist.
2. **Honesty rule.** A one-year matric preparation plan is offered only for women who finished middle school (grade 8) **and** can show proof. This is enforced in code and covered by tests.
3. **Everything has a fallback:**
   - no AI → templates;
   - no microphone → picture cards;
   - no voice → recordings, then the browser's voice;
   - offline → cached data plus a write queue;
   - no centre found → the NCHD district office and video lessons.
4. **Privacy:**
   - phone numbers are HMAC-hashed;
   - no GPS;
   - consent is per purpose;
   - the learner can delete her data immediately;
   - every AI call is audited.

## Layout
```
api/            Vercel functions (ai, voice, auth, admin, account, health) + _lib, _prompts
src/lib/rules/  pathway engine, plan builder, directory ranking, safety checks (shared with api/)
src/data/       NCHD offices, districts, FAQ, video lessons (seed data)
src/pages/      learner/ (mobile, big buttons) · staff/ (facilitator) · admin/
supabase/       SQL migrations: schema, row-level security, seed
tests/          rule tests (offline) + live AI grounding tests
docs/           PRD v1.1, deploy guide, acceptance checklist
```

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | Dev server with `/api` |
| `npm test` | 333 rule-engine tests |
| `npm run test:ai` | Live Groq grounding / refusal / injection tests |
| `npm run build` | Type-check + production build |
| `npm run seed:sql` | Regenerate `supabase/migrations/003_seed.sql` from `src/data` |

## Data source note
nchd.org.pk publishes programme information and district-office contacts, **not** a list of individual centres.
- The directory is therefore seeded with the NCHD district offices, labelled "NCHD website, phone verification pending".
- Actual centres are added only after a phone verification by an admin, or a facilitator's suggestion followed by admin verification.
- Listings older than 90 days are flagged as stale. Listings older than 180 days are hidden from learners.
