# How TaleemBridge works

**Rules decide. AI listens, explains and speaks. People approve.**
Start with `00_overview_rules_vs_ai.png`.

| Part of the app | Who does it | If AI is off |
|---|---|---|
| Choosing her pathway and stages | Fixed rules | Works the same |
| 12-month plan steps | Fixed rules | Works the same |
| Where to go, why, what to do | Fixed rules | Works the same |
| Order of centres, "far" label | Fixed rules | Works the same |
| Main search (🔍), typed | Fixed rules | Works the same |
| Turning her voice into text | AI (Groq Whisper) | She taps pictures or types |
| Filling answers from her story | AI, then rules check every value | Keyword rules |
| Explanation in easy Urdu, extra tips | AI, then rules check the numbers | Ready-made Urdu text |
| Answering questions | AI, only from approved facts | Closest FAQ answer, or a polite refusal |
| Smart search on the centres page | AI, only from approved centres | Word search |
| Draft message to a centre | AI draft, she sends it | Ready-made message |
| Reading aloud (سنیں) | AI voice (ElevenLabs) | The phone's own Urdu voice |
| Danger words (violence, self-harm) | Fixed rules; AI can also raise it | Rules still work |
| Phone questions for checking a centre | AI suggestion for the admin | Ready-made questions |
| Approving centres, answers and plans | A person | Works the same |

## Pictures

| File | Shows |
|---|---|
| `00_overview_rules_vs_ai.png` | The whole app |
| `01_learner_journey.png` | Every step for a learner, including under 18 |
| `02_pathway_rules.png` | How the pathway is chosen |
| `03_voice_to_answers.png` | Speaking or writing her story |
| `04_ask_a_question.png` | Questions and refusals |
| `05_where_to_go.png` | Choosing the centre |
| `06_listen_and_explain.png` | Urdu explanation and the listen button |
| `07_ai_backup_chain.png` | When AI is busy or down |
| `08_contact_a_centre.png` | Admission message and follow-up |
| `09_sign_in_and_saving.png` | Guest, PIN, offline, errors |
| `10_facilitator.png` | Facilitator's work |
| `11_admin.png` | Admin's work |

To change a picture, edit the text in `source/make.mjs` and run the command at the top of that file.
