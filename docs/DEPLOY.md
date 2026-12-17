# Deploying TaleemBridge: Vercel + Supabase + Groq

This takes about 30–45 minutes. Every service has a free tier that is enough for a pilot.

| What | Where | Cost |
|---|---|---|
| Website + `/api` functions | Vercel (Hobby) | Free (non-commercial) |
| Database, login, security rules | Supabase (Free) | Free (pauses after 7 days idle; see step 7) |
| AI (Urdu explanations, speech-to-text) | Groq | Free tier, rate-limited |
| Natural Urdu voice (optional) | Azure Speech F0 | Free, 0.5M characters/month |

The app works **without** Groq and Azure. It falls back to templates, picture choices and the phone's own voice.
Without Supabase it runs in **demo mode**: guest only, and data stays on the phone.

---

## 1. Supabase

1. Go to https://supabase.com and create a **New project**.
   - Choose region **Singapore** or **Mumbai** (closest to Pakistan).
   - Save the database password somewhere safe.
2. Open **SQL Editor**. Paste and **Run** each file in this order:
   1. `supabase/migrations/001_schema.sql`
   2. `supabase/migrations/002_rls.sql`
   3. `supabase/migrations/003_seed.sql`. This loads 130 NCHD district offices and 14 FAQs.
      - To regenerate it after editing `src/data/*`, run `npm run seed:sql`.
3. Go to **Authentication → Sign In / Providers → Email**:
   - Turn **"Confirm email" OFF**. Learner accounts use internal addresses; staff accounts are created by an admin.
   - Turn **"Allow new users to sign up" OFF** if you want only the API to create accounts. The app creates every account server-side, so this is safe and recommended.
4. Go to **Project Settings → API** and copy:
   - Project URL → `VITE_SUPABASE_URL` and `SUPABASE_URL`
   - anon / publishable key → `VITE_SUPABASE_ANON_KEY` and `SUPABASE_ANON_KEY`
   - service_role / secret key → `SUPABASE_SERVICE_ROLE_KEY`. **Server only. Never put it in a `VITE_` variable.**

### Create the first admin
1. **Authentication → Users → Add user → Create new user.** Enter your email and a strong password, and tick "Auto confirm".
2. In the SQL Editor, run:
   ```sql
   update public.profiles set role = 'admin', display_name = 'Admin'
   where id = (select id from auth.users where email = 'you@example.org');
   ```
3. After deploying, sign in at `/staff/login`.
   - Create facilitator accounts from **Admin → عملہ** (Staff); not from Supabase.

## 2. AI key (Groq free by default, OpenAI optional)
1. **Groq (main, free):** at https://console.groq.com/keys create a key and copy it into `GROQ_API_KEY`.
   - Chat uses `openai/gpt-oss-120b`, then `openai/gpt-oss-20b` (Llama 3.3 70B is no longer on the free tier); speech-to-text uses `whisper-large-v3`, then `whisper-large-v3-turbo`.
   - The free tier has daily request limits per model. When they run out, the next model, then OpenAI (if set), then the built-in template text is used.
2. **OpenAI (optional, paid backup):** at https://platform.openai.com/api-keys create a key and copy it into `OPENAI_API_KEY`. Set a monthly budget limit under **Settings → Limits**.
3. **Switching the main AI:** set `AI_PROVIDER_ORDER=openai,groq` to make OpenAI first (better Urdu, no daily limits). No code change is needed.
4. To change a model, edit `GROQ_CHAT_MODELS` / `GROQ_STT_MODELS` (or the `OPENAI_*` ones).

## 3. Urdu voice: ElevenLabs (Azure optional)
1. At https://elevenlabs.io → **Developers → API Keys**, create a key with the **Text to Speech** permission and copy it into `ELEVENLABS_API_KEY`.
   - Only `eleven_multilingual_v2` and `eleven_v3` speak Urdu; the faster flash/turbo models do not.
   - The voice is set by `ELEVENLABS_VOICE_ID` (default: "Sarah").
   - Each new sentence uses your character quota. Identical sentences are cached by Vercel's CDN, so a fixed screen text is paid for only once.
2. (Optional backup) Azure Speech:
   1. In the Azure portal, **Create resource → Speech**. Choose pricing tier **Free F0** and region `centralindia` (or any region).
   2. Copy **Key 1** → `AZURE_SPEECH_KEY` and the region → `AZURE_SPEECH_REGION`. The voice defaults to `ur-PK-UzmaNeural`.
3. Better still, record the key screens yourself. See `public/audio/SCRIPT.md`.

## 4. PIN pepper
Generate a long random secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Put it in `PIN_PEPPER`.

> ⚠️ **Never change `PIN_PEPPER` after launch.** Every learner's PIN would stop working, and staff would have to reset each one.

## 5. GitHub
```bash
git init
git add .
git commit -m "TaleemBridge v1.1"
git branch -M main
git remote add origin https://github.com/<you>/taleem-bridge.git
git push -u origin main
```
`.env` is git-ignored. Never commit it.

## 6. Vercel
1. Go to https://vercel.com, then **Add New → Project** and import the GitHub repo. The framework is detected as **Vite**.
2. Under **Environment Variables**, add every variable from `.env.example` with your values:

   | Variable | Required |
   |---|---|
   | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | ✅ |
   | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | ✅ |
   | `PIN_PEPPER` | ✅ |
   | `GROQ_API_KEY` | strongly recommended (free AI + speech-to-text) |
   | `ELEVENLABS_API_KEY` | recommended (natural Urdu voice) |
   | `OPENAI_API_KEY`, `AI_PROVIDER_ORDER` | optional (paid backup / which AI goes first) |
   | `VITE_FACILITATOR_PHONE`, `VITE_FACILITATOR_WHATSAPP` | recommended (shown on the "get help" sheet) |
   | `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `AZURE_SPEECH_VOICE` | optional |
   | `GROQ_CHAT_MODELS`, `GROQ_STT_MODELS`, `GROQ_GUARD_MODEL`, `AI_DAILY_LIMIT` | optional |

3. Click **Deploy**.
4. Open `https://<your-app>.vercel.app/api/health?task=status`. You should see `"db":true,"ai":true,"pin":true`.
5. After that, every push to `main` redeploys, and every pull request gets a preview URL.

> `VITE_*` variables are built into the page. If you change one, **redeploy**: go to Deployments, open ⋯ and choose Redeploy.

### Custom domain (optional)
Go to **Vercel → Project → Settings → Domains**, add `taleembridge.org`, and set the DNS records it shows. HTTPS is automatic.

## 7. Keep the free Supabase project awake
Free projects pause after 7 days without traffic. The included workflow `.github/workflows/keep-alive.yml` pings `/api/health?task=ping` every 3 days. To turn it on:
1. On GitHub, go to **Settings → Secrets and variables → Actions → Variables → New variable**.
2. Name: `SITE_URL`. Value: `https://<your-app>.vercel.app`.
3. Go to **Actions → keep-alive → Run workflow** once to test it.

For a real pilot with many learners, consider Supabase Pro (about $25/month). It never pauses and includes daily backups.

## 8. First-week checklist
- [ ] Admin login works. Create one facilitator account and test it on a phone.
- [ ] Do the guest flow on a cheap Android phone over mobile data (target: under 6 minutes).
- [ ] Do the "بول کر بتائیں" (speak) flow. The microphone permission prompt should appear, and the form should be filled in.
- [ ] Register a learner with phone + PIN. Then log in on a second phone and confirm the plan is there.
- [ ] **Admin → مراکز** (Centres): phone-verify the Rawalpindi listings and press "✅ آج تصدیق" (verify today). Add real centres you have verified.
- [ ] **Admin → ڈیٹا کا معیار** (Data quality): work through the flags.
- [ ] Record `public/audio/*.mp3` (see `SCRIPT.md`).
- [ ] Run `npm run test:ai` with your Groq key before any prompt or model change.

## Local development
```bash
npm install
cp .env.example .env    # fill in values (or leave Supabase empty for demo mode)
npm run dev             # http://localhost:5173 (also serves /api/* locally)
npm test                # rule-engine tests (offline)
npm run test:ai         # live AI grounding tests (needs OPENAI_API_KEY or GROQ_API_KEY in .env.local)
npm run build           # type-check + production build
```

## Limits and costs to watch
- **Vercel Hobby:** for non-commercial use only. The 30 s function limit is already handled, and the 12-function limit is respected (6 functions are used). If the project becomes commercial, move to Vercel Pro. The same code also runs on Netlify or Cloudflare with a small adapter.
- **Groq free tier:** rate limits apply per model. The app switches to the next model, then to templates. `AI_DAILY_LIMIT` caps AI use per person per day.
- **Supabase Free:** 500 MB database and 50k monthly active users, which is far beyond a pilot.

## Rolling back
Go to Vercel → Deployments, open any earlier deployment, and choose **⋯ → Promote to Production**.
Database migrations here are additive, so rolling back the app does not require a database rollback.
