# Acceptance checklist (pilot go-live)

Tick each item on the **deployed** site. Use a low-end Android phone for the learner items.
"Auto" means a test in the repo covers the item. Run `npm test`, and also `npm run test:ai` with a Groq key.

## Learner
| # | Criterion | How to check | Auto |
|---|---|---|---|
| 1 | The whole learner UI is Urdu and right-to-left, with readable Nastaliq and 48 px+ buttons | Walk through every screen at A− and A+ | — |
| 2 | A guest finishes intake → pathway → plan in under 6 minutes | Time it with a first-time user | — |
| 3 | Free speech fills the form: one recording → summary has the grade, goal and district → only missing questions are asked | Say the example from the Speak screen | `test:ai` |
| 4 | Every question can be answered without reading (pictures + 🔊) | Turn the screen brightness down and use only the icons and audio | — |
| 5 | Pathway follows the rules; the AI never changes the stages | Compare with Admin → Rules tester | ✅ `npm test` |
| 6 | **Honesty rule:** one-year matric only for middle school + proof; otherwise an honest note | Try primary/matric, and middle without proof | ✅ `npm test` |
| 7 | The one-year plan has 4 quarters, can be ticked, printed and saved | Print preview; tick a milestone, reload, it is still ticked | ✅ (builder) |
| 8 | Centres are ranked for her district/pathway, each showing its source and last-verified date; stale ones flagged, expired ones hidden | Set one centre's `last_verified` to 100 and then 200 days ago | — |
| 9 | No centre nearby → NCHD district office, HQ and video lessons are shown | Pick a district with no active centre | — |
| 10 | A referral creates a code and an editable message that opens in WhatsApp; progress steps update | Create one; change its status | — |
| 11 | Q&A cites sources, or refuses for unknown fees/dates/centres; refusals appear in Admin → unanswered questions | Ask "سلائی کورس کی فیس؟" (sewing course fee?) | `test:ai` |
| 12 | Safeguarding words show human help, not an AI answer | Ask about violence at home | `test:ai` |
| 13 | Registering with phone + PIN keeps her data across devices; 5 wrong PINs lock the account for 15 minutes | Two phones; wrong PIN ×5 | — |
| 14 | "Delete my data" removes the account immediately | Delete it, then try to log in | — |
| 15 | Under 18 → information screen only, nothing saved | Choose "18 سے کم" (under 18) | — |

## Fallbacks
| # | Criterion | How to check |
|---|---|---|
| 16 | No Groq key → app still works (template explanation, FAQ answers, picture intake) | Remove `GROQ_API_KEY` in a preview deploy |
| 17 | Microphone denied → clear message and picture cards | Block the microphone in the browser |
| 18 | Offline → cached plan and directory still open; changes sync when back online | Airplane mode, tick a milestone, reconnect |
| 19 | No Urdu voice → recordings or Azure are used, or a note is shown | Desktop browser with no Urdu voice |

## Facilitator and admin
| # | Criterion | How to check |
|---|---|---|
| 20 | A facilitator sees only her own (assigned or created) learners | Log in as two facilitators |
| 21 | A plan override requires a reason and is logged (notes + AI audit `human_override`) | Override a plan; check Admin → Audit |
| 22 | Assisted session and registering a woman without a phone both work | Facilitator → new learner |
| 23 | A facilitator suggests a centre → it stays hidden from learners until an admin verifies it | Suggest, check the learner directory, verify, check again |
| 24 | Admin "verify today" updates the date, and learners see the new date | Centres → ✅ |
| 25 | Data-quality flags and call scripts are generated | Admin → data quality |
| 26 | CSV import/export round-trip | Export, edit one row, import |
| 27 | Reports contain no names or phone numbers | Open each CSV |
| 28 | Learner cannot read other learners' rows (RLS) | In the browser console with a learner session: `supabase.from('profiles').select('*')` returns only her own row |

## Performance
| # | Criterion | Target |
|---|---|---|
| 29 | Lighthouse mobile: PWA installable, accessibility | ≥ 95 |
| 30 | Initial JavaScript (gzip) | < 250 KB (currently about 158 KB) |
