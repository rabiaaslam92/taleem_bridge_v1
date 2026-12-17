# TaleemBridge Adult Pathways — PRD v1.1

**Status:** Build-ready · **Date:** 17 Dec 2026 · **Supersedes:** PRD v1.0 (Streamlit/Groq prototype)

## 1. Problem and goal
Many adult Pakistani women left school early or never went at all. They don't know which learning options exist near them, which one fits their level, or how long it will realistically take.

TaleemBridge is an Urdu-only, voice-first web app that:
1. understands a woman's education level, goals and constraints;
2. recommends an **honest, rule-based learning pathway** and a **one-year plan**;
3. connects her to a **verified nearby centre**, with a facilitator's help where needed.

**Pilot:** Rawalpindi district. All Pakistan is seeded through NCHD district-office contacts.

## 2. What changed from v1.0

| Area | v1.0 | v1.1 |
|---|---|---|
| Platform | Streamlit | React PWA (installable, works offline) on Vercel; Supabase for data and login |
| Users | Single user | Guest · Learner (phone + PIN) · Facilitator · Admin |
| Input | Forms | Picture cards, voice per question, or **free speech**: tell your story once and the form fills itself |
| Directory | Static list | Admin-curated database seeded from NCHD, with source and last-verified date on every listing; freshness rules |
| AI | Central | Advisory only: rules decide; AI explains, extracts and drafts; all outputs validated and audited |
| Fallbacks | None | Defined for every external dependency (§9) |
| Persistence | None | Supabase with row-level security; offline write queue |
| Governance | — | AI audit log, human override with a reason, hallucination flags, unanswered-question loop |

## 3. Users and roles

| Role | How they sign in | What they can do |
|---|---|---|
| **Guest** | Nothing | Full flow. Data stays on the phone. Can register later, and her data moves to the account. |
| **Learner** | Phone + 4-digit PIN (no SMS cost) | Everything a guest can do, plus a saved plan, progress and referrals on any device, and deleting her data. |
| **Facilitator** | Email + password, created by an admin | Registers or assists learners (including women without a phone); reviews and overrides plans with a required reason; updates referrals; adds notes; resets PINs; answers help requests; suggests centres. |
| **Admin** | Email + password | Everything a facilitator can do, plus the centre CMS and verification, data quality, staff management, FAQ, rules view and tester, AI audit, unanswered questions, reports, and deleting data on request. |

**PIN security:**
- The phone number is stored only as an HMAC, plus its last 4 digits.
- Trivial PINs are rejected.
- 5 wrong attempts lock the account for 15 minutes.
- Only staff can reset a PIN, after verifying the learner's identity in person.
- Security questions were dropped because they can be brute-forced.

**Under 18:** the age screen comes first. Under-18 users see a safeguarding information screen with NCHD and school contacts, and no data is collected.

## 4. Learner journey
1. **Welcome:** 🔊 listen · start as guest · log in with phone · staff login.
2. **Consent:** three cards, each with a voice button: data use (required); AI help (optional; without it there is no voice or AI text); referral and follow-up (optional).
3. **Age check.**
4. **How do you want to tell us?**
   - **(a) Speak freely (new):** one recording of up to 2 minutes. Whisper transcribes the Urdu. The AI extracts fields, but only from the fixed option lists. A local keyword extractor merges in its results, and is the fallback when there is no AI. The app then asks only the questions still missing, shows a summary to confirm, and builds the pathway.
   - **(b) Picture cards:** 9 one-question screens (last grade · proof · reading confidence · area + travel · study time · goal · barriers · contact preference · follow-up consent). Each screen also has a microphone and a typing option.
5. **Summary:** answer chips; tap a chip to change that answer.
6. **Pathway:**
   - recommended stages with realistic durations, plus an alternative;
   - honest notes; documents, cost, travel and study notes; barrier tips; next step this week;
   - an AI explanation with 🔊 listen / "یہ صحیح نہیں" (this is not right) / "یہ کیوں؟" (why this?).
7. **One-year plan:**
   - 4 quarters with milestones the learner can tick;
   - a weekly step;
   - print or save as HTML;
   - a "facilitator reviewed" badge once a facilitator has reviewed it.
8. **Nearby centres:**
   - ranked by district, then the type matching her pathway, women-only, free, seats, and freshness;
   - each listing explains why it was shown;
   - if nothing is found: the NCHD district office, NCHD HQ, and NCHD video lessons.
9. **Referral:** a code (`TB-RWP-4821`), an AI-drafted, editable message, and WhatsApp / call / copy buttons.
10. **Progress:** status steps (contacted → visited → applied → enrolled / not yet).
11. **Ask a question:** grounded Q&A that cites its sources or refuses politely and offers a facilitator.
12. **Learn now:** NCHD Urdu and maths video lessons, which load only when tapped to save data.
13. **Help** (always visible): call or WhatsApp the facilitator, NCHD HQ, and helplines (15, 1122, 1043, 1099).
14. **Privacy:** what is stored and why (with audio); download my data; delete everything (two-step confirmation, immediate hard delete; AI audit rows are anonymised).

## 5. Pathway rules (deterministic, versioned `rules-v1.1-2026-12`)
- **Stages:**

  | Stage | Duration |
  |---|---|
  | Literacy | 3–6 months |
  | Primary equivalent | 12–18 months |
  | Middle equivalent | 12–18 months |
  | Middle certificate | 1–3 months |
  | Matric | 18–24 months |
  | One-year matric preparation | 12 months |
  | Skill course | 3–6 months |
  | Inter | 24 months |
  | Job-ready | 1–3 months |

- Durations stretch by 1.5× when study time is under 3 hours a week.
- **Honesty rule:** the one-year matric preparation is offered **only** when the last grade is middle (8) **and** she has proof. Otherwise an honest note explains the realistic route.
- Confidence is "low" when grade, goal or reading are unknown, or the answers contradict each other. A low-confidence plan is marked for facilitator review.
- The admin Rules page shows the stage table, a grade × goal matrix and a live tester. Rule changes are made in code and must pass 333 tests.

## 6. Directory and data freshness
- **Source:** nchd.org.pk has no list of individual centres. The database is seeded with **130 NCHD district/provincial offices** as fallback contacts, labelled "NCHD website, phone verification pending".
- Real centres are added by an admin, or suggested by a facilitator and then verified by an admin.
- Every listing shows its source and last-verified date.
- **Freshness:**
  - over 90 days → "verification is old" badge and lower ranking;
  - over 180 days → hidden from learners (NCHD offices are exempt).
- **Data-quality page:** missing fields, stale or expired listings, suspicious phone numbers, duplicates, and AI-drafted verification-call scripts.
- **CSV import and export** are available.

## 7. AI design (Groq free tier)

| Task | Model chain | If AI is unavailable |
|---|---|---|
| Explanation, Q&A, extraction, plan tips, messages, DQ scripts, summaries | `openai/gpt-oss-120b` → `gpt-oss-20b` → `llama-3.3-70b-versatile` | Urdu templates, FAQ keyword match, local extractor |
| Speech-to-text | `whisper-large-v3` → `whisper-large-v3-turbo` (Urdu, vocabulary prompt) | Picture cards and typing |
| Injection guard (optional) | `GROQ_GUARD_MODEL` | Local regex |
| Urdu text-to-speech | Recorded MP3 → Azure `ur-PK-UzmaNeural` (free F0) | Browser Urdu voice → "ask a facilitator" note |

**Guardrails:**
- JSON-only outputs.
- Enumerated values are whitelisted.
- Q&A answers must cite context ids, and every number in an answer must appear in a cited source. Otherwise the answer is a refusal, and the question is logged for the admin.
- Safeguarding keywords stop the AI and show human help.
- A daily per-user cap (`AI_DAILY_LIMIT`) protects the free quota.
- Every call is logged with model, prompt version, input, output, sources, latency and fallback flag.
- Prompts are versioned (`PROMPT_VERSION`), and the live test suite (`npm run test:ai`) gates any change.

## 8. Data and privacy
- **Tables:** profiles, consents, intakes, pathway_outputs, plans, centres, referrals (+ events), facilitator_notes, help_requests, ai_audit_log, unanswered_questions, faq, events (anonymous funnel), pin_attempts.
- **Row-level security:**
  - learners → their own rows;
  - facilitators → learners assigned to or created by them;
  - admins → everything;
  - public → active centres and FAQ.
  - The service-role key is used only in server functions.
- **What we never store:** GPS, raw phone numbers (except a contact number she consents to for follow-up), or audio (transcribed and then discarded).
- **Guest data** stays in browser storage until she registers.

## 9. Fallbacks

| Failure | Behaviour |
|---|---|
| Groq down, rate-limited or no key | Next model → template text; the whole app still works |
| Microphone denied or STT fails | Picture cards and typing; "ask a facilitator" |
| No Urdu voice | Recordings → Azure → browser → note |
| Offline or weak signal | PWA shell + cached directory (6 h) + bundled NCHD seed; writes queued and synced later; banner shown |
| Supabase unreachable | Cached reads; queued writes; "not saved yet" banner |
| No centre in her area | NCHD district office + HQ + video lessons |
| Ungrounded AI answer | Polite refusal + facilitator button + logged for admin |
| Safeguarding concern | AI stopped; human help and helplines |
| Forgot PIN | Facilitator reset after an in-person check |
| Woman has no phone | Facilitator registers her under staff custody |
| Under 18 | Information screen only; no data |

## 10. Accessibility and design
- Noto Nastaliq Urdu at 18 px base with line height 2.2; A−/A+ text scaler; touch targets of 48 px or more.
- One question per screen; icon plus text on every choice.
- 🔊 on every key text; calm teal and cream palette; no photos of real people.
- Works on cheap Android phones over 3G: initial JavaScript is about 158 KB gzip, and staff/admin code loads separately.

## 11. Success metrics (admin dashboard)
- Intake completion rate.
- Pathways generated (and how many by voice).
- Directory views.
- Referrals by status, and the enrolment rate.
- AI fallback rate, refusal rate and hallucination flags.
- Human override rate.
- Percentage of centres verified within 90 days.
- Open help requests and unanswered questions.

## 12. Out of scope for v1.1
- SMS / OTP.
- GPS or maps.
- Payments.
- Learning content beyond the NCHD videos.
- A native app (the PWA is installable).
- Languages other than Urdu (a Punjabi/Pashto voice is a candidate for v1.2).
