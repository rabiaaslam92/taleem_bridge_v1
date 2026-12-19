/* Draws every workflow picture in /workflows.
 * Run from the project folder:  npm i --no-save playwright-core && node workflows/source/make.mjs
 * Edit the text below, run again, and the PNGs are redrawn. Uses the Chrome already on this computer.
 *
 * node: [id, column, row, kind, title, detail]      kinds: screen rule ai human data backup
 * edge: [from, to, label?, route?]   route: ''=auto  hv=sideways then down  vh=down then sideways  */
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..');
const W = 250, H = 104, GX = 90, GY = 66, PAD = 48, HEAD = 150;
const KIND = {
  screen: ['SCREEN', '#ffffff', '#94a3b8', '#475569'],
  rule: ['FIXED RULE', '#e3f5ea', '#17694a', '#17694a'],
  ai: ['AI', '#efe6ff', '#7c3aed', '#6d28d9'],
  human: ['PERSON', '#fff1d6', '#d97706', '#b45309'],
  data: ['DATABASE', '#e2f0fd', '#2f7fc4', '#1d5f99'],
  backup: ['BACKUP', '#f1f3f5', '#9aa3ad', '#5b6570'],
};

const D = [
  {
    file: '00_overview_rules_vs_ai', title: 'The whole app in one picture',
    note: 'Rules decide. AI only listens, explains and speaks. People approve. If AI stops working, the app still works.',
    nodes: [
      ['a', 0, 0, 'screen', 'She tells us', 'picture taps need no AI; or voice, or typing'],
      ['b', 1, 0, 'ai', 'Understand her voice', 'speech to text, then fills the same fixed answers'],
      ['c', 2, 0, 'rule', 'Choose her pathway', 'class + goal + time → stages. Never AI'],
      ['d', 3, 0, 'rule', 'Build 12-month plan', 'approved steps only'],
      ['e', 3, 1, 'rule', 'Choose where to go', 'district, area, travel, women-only, cost'],
      ['f', 2, 1, 'ai', 'Explain in easy Urdu', 'rewrites the rule result; cannot change it'],
      ['g', 1, 1, 'ai', 'Read aloud', 'the سنیں (listen) button'],
      ['h', 0, 1, 'screen', 'Her plan', 'where to go · why · what to do'],
      ['i', 0, 2, 'ai', 'Answer her questions', 'only from approved facts, otherwise it refuses'],
      ['j', 1, 2, 'human', 'Facilitator', 'helps, checks and changes plans'],
      ['k', 2, 2, 'human', 'Admin', 'phones each centre, then approves it'],
      ['l', 3, 2, 'data', 'Approved centres', 'only these are shown to learners'],
    ],
    edges: [['a', 'b', 'voice'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g'], ['g', 'h'], ['h', 'i', 'asks'], ['i', 'j', 'needs help'], ['k', 'l', 'approves'], ['l', 'e', 'used by']],
  },
  {
    file: '01_learner_journey', title: 'Learner: from opening the app to going to a centre',
    note: 'She can do all of this as a guest. A phone number is needed only to save her plan online.',
    nodes: [
      ['a', 0, 0, 'screen', 'Welcome', 'Start, or sign in with phone + PIN'],
      ['b', 1, 0, 'screen', 'Permission', 'data use is required; AI help is her choice'],
      ['c', 2, 0, 'screen', '18 or older?', 'yes / no'],
      ['u', 3, 0, 'screen', 'Under 18', 'free video lessons as guest; nothing recorded'],
      ['d', 2, 1, 'screen', 'How will you tell us?', 'speak · pictures · write'],
      ['e', 1, 1, 'ai', 'Speak or write once', 'AI fills in the answers'],
      ['f', 3, 1, 'screen', 'Picture questions', 'one question per screen, no AI'],
      ['g', 2, 2, 'screen', 'Check my answers', 'she corrects anything wrong'],
      ['h', 1, 2, 'rule', 'Pathway is chosen', 'by the rule table'],
      ['i', 0, 2, 'screen', 'Her pathway', 'first step + why'],
      ['j', 0, 3, 'screen', 'Her plan', 'where · why · what to do + 12 months'],
      ['k', 1, 3, 'screen', 'Centre page', 'call, or ask for admission'],
      ['l', 2, 3, 'screen', 'My progress', 'contacted → visited → applied → enrolled'],
      ['m', 3, 3, 'human', 'Help button', 'facilitator or NCHD, on every screen'],
    ],
    edges: [['a', 'b'], ['b', 'c'], ['c', 'u', 'no'], ['c', 'd', 'yes'], ['d', 'e', 'voice'], ['d', 'f', 'pictures'], ['e', 'g', 'missing answers are asked', 'vh'], ['f', 'g', '', 'vh'], ['g', 'h', 'correct'], ['h', 'i'], ['i', 'j'], ['j', 'k'], ['k', 'l'], ['l', 'm', 'stuck?']],
  },
  {
    file: '02_pathway_rules', title: 'How her pathway is chosen (no AI)',
    note: 'Same answers always give the same pathway. Her word is trusted: no certificate is asked for. Little study time (under 3 hours a week) makes each stage longer.',
    nodes: [
      ['a', 0, 0, 'screen', 'Her answers', 'class, reading, goal, time, area, travel, problems'],
      ['q', 1, 0, 'rule', 'What is her goal?', ''],
      ['s2', 0, 1, 'rule', 'Read / help children', 'class 5+ and reads well: study route. Others: literacy (+ optional skill)'],
      ['s1', 1, 1, 'rule', 'Skill or job', 'weak reader: literacy first. Then skill course (+ job readiness)'],
      ['g', 2, 1, 'rule', 'Matric or further study', 'start from the last class she finished'],
      ['g0', 0, 2, 'rule', 'None or class 1–4', 'literacy → primary → middle → matric'],
      ['g5', 1, 2, 'rule', 'Class 5–7', 'reads well: middle → matric. Otherwise literacy first'],
      ['g8', 2, 2, 'rule', 'Class 8–9', 'one-year matric preparation (no promise of passing)'],
      ['g10', 3, 2, 'rule', 'Matric / Inter', 'inter by open school, or skill + job'],
      ['x', 2, 3, 'rule', 'She says paper is lost', 'get a copy from the old school first'],
      ['p', 0, 3, 'rule', 'Result', 'pathway + another option + honest note + first step'],
      ['r', 1, 3, 'human', 'Facilitator check', 'only when class or goal is missing, or answers do not match'],
    ],
    edges: [['a', 'q'], ['q', 's2', 'read', 'fan'], ['q', 's1', 'earn', 'fan'], ['q', 'g', 'study', 'fan'], ['g', 'g0', '', 'fan'], ['g', 'g5', '', 'fan'], ['g', 'g8', '', 'fan'], ['g', 'g10', '', 'fan'], ['g8', 'x', 'only if'], ['p', 'r', 'unclear?']],
    extra: 'Every route ends in the same Result box.',
  },
  {
    file: '03_voice_to_answers', title: 'When she speaks or writes her story',
    note: 'AI can only pick from our fixed list of answers. She always sees and confirms them.',
    nodes: [
      ['a', 0, 0, 'screen', 'She speaks', 'or types, in her own words'],
      ['b', 1, 0, 'ai', 'Speech to text', 'Groq Whisper large v3 (skipped if she types)'],
      ['d', 2, 0, 'ai', 'Find the answers', 'class, goal, district, time, problems'],
      ['e', 3, 0, 'rule', 'Keep only allowed values', 'anything not on our list is thrown away'],
      ['f', 1, 1, 'backup', 'Keyword rules', 'find the answers without AI, then continue the same way'],
      ['c', 3, 1, 'rule', 'Danger words?', 'violence, threat, self-harm (AI can also raise this)'],
      ['s', 2, 1, 'human', 'Help numbers first', 'planning pauses until she says she is safe'],
      ['g', 3, 2, 'screen', 'Ask what is missing', 'as simple picture questions'],
      ['h', 2, 2, 'screen', 'She checks the answers', 'can change any of them'],
      ['i', 1, 2, 'rule', 'Pathway rules', 'see picture 02'],
    ],
    edges: [['a', 'b'], ['b', 'd'], ['d', 'e'], ['d', 'f', 'AI down'], ['e', 'c'], ['c', 's', 'yes'], ['c', 'g', 'no'], ['g', 'h'], ['h', 'i', 'correct']],
  },
  {
    file: '04_ask_a_question', title: 'When she asks a question',
    note: 'The AI may use only our approved answers, approved centres and her own pathway. It never guesses a fee, date or phone number.',
    nodes: [
      ['a', 0, 0, 'screen', 'Her question', 'spoken or typed'],
      ['b', 1, 0, 'rule', 'Danger words?', ''],
      ['s', 2, 0, 'human', 'Stop AI, show help', 'helplines and facilitator'],
      ['c', 1, 1, 'rule', 'Trick attempt?', 'trying to change the AI’s rules'],
      ['d', 1, 2, 'data', 'Collect approved facts', 'FAQ + up to 15 centres + her pathway'],
      ['e', 2, 2, 'ai', 'Write a short answer', 'and say which facts it used'],
      ['f', 3, 2, 'rule', 'Check the answer', 'has a source? every number is in that source?'],
      ['g', 3, 3, 'screen', 'Show answer', 'with its sources and a listen button'],
      ['r', 2, 1, 'rule', 'Politely refuse', '“we do not have a confirmed answer”'],
      ['h', 3, 1, 'human', 'Admin writes answer', 'next time the app knows it'],
      ['k', 2, 3, 'backup', 'Closest FAQ answer', 'used when AI is not available'],
    ],
    edges: [['a', 'b'], ['b', 's', 'yes'], ['b', 'c', 'no'], ['c', 'r', 'yes'], ['c', 'd', 'no'], ['d', 'e'], ['e', 'f'], ['f', 'g', 'passed'], ['f', 'r', 'failed', 'diag'], ['r', 'h', 'saved'], ['e', 'k', 'AI down'], ['k', 'g']],
  },
  {
    file: '05_where_to_go', title: 'How the app chooses where she should go (no AI, no GPS)',
    note: 'Her own district and area are enough. A centre is called “far” only when we are sure; we never guess.',
    nodes: [
      ['a', 0, 0, 'data', 'Centre list', 'all centres'],
      ['b', 1, 0, 'rule', 'Approved only', 'pending and hidden ones are never shown'],
      ['c', 2, 0, 'rule', 'Recently checked?', 'over 90 days: lower. Over 180 days: hidden'],
      ['d', 3, 0, 'rule', 'Give points', 'district, right type, free, women-only, recently phoned'],
      ['e', 3, 1, 'rule', 'How can she travel?', ''],
      ['f', 2, 1, 'rule', 'Walk / home only', 'her area first; others marked “far”'],
      ['f2', 3, 2, 'rule', 'Rickshaw / bus', 'her area preferred, whole district is fine'],
      ['g', 2, 2, 'rule', 'Suitable centre found?', 'right type for her first stage, not full'],
      ['h', 1, 2, 'screen', 'Name the centre', 'where + why + “phone first, then go”'],
      ['i', 1, 1, 'screen', 'NCHD office by phone', '“where is the centre near me?”'],
      ['j', 0, 1, 'screen', 'Learn at home', 'if she cannot go out and needs literacy: video lesson'],
      ['k', 0, 2, 'screen', 'Old school', 'if she told us her class 8 paper is lost'],
    ],
    edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['e', 'f2'], ['f', 'g'], ['f2', 'g'], ['g', 'h', '_yes'], ['g', 'i', 'no', 'diag']],
    extra: 'The two boxes on the left are decided before points are counted.',
  },
  {
    file: '06_listen_and_explain', title: 'Easy Urdu explanation and the listen button',
    note: 'AI gets the finished rule result and only rewrites it. If it adds a number that was not there, its text is thrown away.',
    nodes: [
      ['a', 0, 0, 'rule', 'Pathway result', 'already decided'],
      ['b', 1, 0, 'rule', 'Did she allow AI?', 'if not: straight to the ready-made text'],
      ['c', 2, 0, 'ai', 'Explain in easy Urdu', '+ a few extra tips for her problems'],
      ['d', 3, 0, 'rule', 'Any new numbers?', 'compared with the rule result'],
      ['t', 3, 1, 'backup', 'Ready-made Urdu text', 'also used when AI is down or not allowed'],
      ['e', 2, 1, 'screen', 'Shown on her screen', 'she can say “this is not clear”'],
      ['l', 0, 2, 'screen', 'She taps listen', ''],
      ['m', 1, 2, 'backup', '1. Recorded voice', 'if a recording exists'],
      ['n', 2, 2, 'ai', '2. ElevenLabs voice', 'natural Urdu; repeated text is reused free'],
      ['o', 3, 2, 'backup', '3. Phone’s own voice', 'otherwise: “ask a facilitator to read it”'],
    ],
    edges: [['a', 'b'], ['b', 'c', 'yes'], ['c', 'd'], ['d', 't', 'yes'], ['d', 'e', 'no', 'diag'], ['t', 'e'], ['l', 'm'], ['m', 'n', 'none'], ['n', 'o', 'failed']],
  },
  {
    file: '07_ai_backup_chain', title: 'What happens when AI is busy or down',
    note: 'Free AI is tried first. Every AI call is recorded for the admin. Limit: 40 AI requests a day for each user, to protect the free quota.',
    nodes: [
      ['a', 0, 0, 'screen', 'App needs AI', 'explain, ask, understand, write message'],
      ['b', 1, 0, 'ai', '1. Groq gpt-oss-120b', 'free, best Urdu'],
      ['c', 2, 0, 'ai', '2. Groq gpt-oss-20b', 'free, smaller'],
      ['d', 3, 0, 'ai', '3. OpenAI gpt-4o-mini', 'paid, last choice'],
      ['f', 1, 1, 'rule', 'Safety checks', 'right shape? no invented numbers?'],
      ['e', 3, 1, 'backup', '4. No AI', 'ready-made text, FAQ match, keyword rules, or a polite refusal'],
      ['g', 1, 2, 'data', 'AI record', 'admin can mark an answer as wrong'],
      ['h', 2, 2, 'screen', 'She sees a result', 'the app never stops'],
    ],
    edges: [['a', 'b'], ['b', 'c', 'failed'], ['c', 'd', 'failed'], ['d', 'e', 'failed'], ['b', 'f', 'answered'], ['f', 'e', 'not safe'], ['f', 'g', 'safe'], ['g', 'h'], ['e', 'h', '', 'vh']],
    extra: 'If the second or third AI answers, it goes through the same safety checks.',
  },
  {
    file: '08_contact_a_centre', title: 'Asking a centre for admission',
    note: 'The message is only a draft. She reads or hears it, and she sends it herself.',
    nodes: [
      ['a', 0, 0, 'screen', 'She picks a centre', 'phone, or “ask for admission”'],
      ['b', 1, 0, 'rule', 'Reference code', 'for example TB-RAW-4K7PA'],
      ['c', 2, 0, 'ai', 'Draft the message', 'ready-made message if AI is off'],
      ['d', 3, 0, 'human', 'She sends it', 'WhatsApp, copy, or phone call'],
      ['e', 3, 1, 'screen', 'She updates progress', 'contacted → visited → applied → enrolled'],
      ['f', 2, 1, 'rule', 'No change for 7 days?', 'and she allowed follow-up'],
      ['g', 1, 1, 'human', 'Facilitator calls her', 'asks how it went'],
    ],
    edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g', 'yes']],
  },
  {
    file: '09_sign_in_and_saving', title: 'Guest, sign in and saving',
    note: 'No SMS cost. The full phone number is not stored unless she allows follow-up calls.',
    nodes: [
      ['a', 0, 0, 'screen', 'Guest', 'plan is kept only in her phone'],
      ['b', 1, 0, 'screen', 'Save my plan', 'phone number + 4-digit PIN'],
      ['c', 2, 0, 'rule', 'Protect the number', 'stored scrambled, plus last 4 digits'],
      ['d', 3, 0, 'data', 'Plan saved online', 'opens on any phone'],
      ['e', 0, 1, 'screen', 'Sign in later', 'phone + PIN'],
      ['f', 1, 1, 'rule', 'PIN correct?', '5 wrong tries: wait 15 minutes'],
      ['g', 2, 1, 'human', 'Forgot PIN', 'facilitator sets a new one'],
      ['h', 0, 2, 'screen', 'No internet', 'app still opens, plan is visible'],
      ['i', 1, 2, 'rule', 'Changes wait in phone', ''],
      ['j', 2, 2, 'data', 'Sent automatically', 'when internet returns'],
      ['k', 3, 2, 'screen', 'Something breaks', 'friendly Urdu screen with retry and help'],
    ],
    edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['e', 'f'], ['f', 'd', 'yes', 'hvTop'], ['f', 'g', 'no'], ['h', 'i'], ['i', 'j']],
  },
  {
    file: '10_facilitator', title: 'Facilitator’s work',
    note: 'A facilitator sees only her own learners and those who ask for help. Every plan change needs a reason and is recorded.',
    nodes: [
      ['a', 0, 0, 'screen', 'Home', 'help requests · follow-ups · learners'],
      ['b', 1, 0, 'human', 'Help request', '“I will take it”, then phones her'],
      ['c', 2, 0, 'screen', 'Learner’s page', 'her plan is at the top'],
      ['d', 3, 0, 'human', 'Plan is fine', 'approve in one tap'],
      ['e', 3, 1, 'human', 'Change the plan', 'writes why; learner can see it'],
      ['f', 1, 1, 'human', 'New learner', 'reads permission aloud, registers her'],
      ['g', 2, 1, 'screen', 'Fill it in together', 'same simple screens, same rules'],
      ['h', 1, 2, 'human', 'New centre', 'suggests one she knows'],
      ['i', 2, 2, 'data', 'Waits for admin', 'learners cannot see it yet'],
    ],
    edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['c', 'e', 'needs change', 'diag'], ['a', 'f', '', 'vh'], ['f', 'g'], ['g', 'c'], ['a', 'h', '', 'vh'], ['h', 'i']],
  },
  {
    file: '11_admin', title: 'Admin’s work',
    note: 'A person approves every centre and every answer. AI only helps write the phone questions and group similar questions.',
    nodes: [
      ['a', 0, 0, 'screen', 'Today’s work', 'what is waiting, with numbers'],
      ['b', 1, 0, 'data', 'Centres waiting', 'from websites and facilitators'],
      ['c', 2, 0, 'human', 'Phone the centre', 'AI can suggest what to ask'],
      ['d', 3, 0, 'human', '“Correct” button', 'centre is now visible to learners'],
      ['e', 3, 1, 'rule', 'After 90 / 180 days', 'shown lower, then hidden until phoned again'],
      ['f', 1, 1, 'data', 'Unanswered questions', 'the AI refused these'],
      ['g', 2, 1, 'human', 'Write the answer', 'it joins the approved FAQ'],
      ['h', 1, 2, 'screen', 'More menu', 'staff · rules · AI record · reports'],
      ['i', 2, 2, 'human', 'Staff accounts', 'add facilitators, give them learners'],
      ['j', 3, 2, 'human', 'AI record', 'mark any wrong AI answer'],
    ],
    edges: [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'c', 'phone again', 'diag'], ['a', 'f', '', 'vh'], ['f', 'g'], ['a', 'h', '', 'vh'], ['h', 'i'], ['i', 'j', '', 'none']],
    extra: 'The AI record also opens from the More menu.',
  },
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function svg(d) {
  const cols = Math.max(...d.nodes.map((n) => n[1])) + 1, rows = Math.max(...d.nodes.map((n) => n[2])) + 1;
  const w = PAD * 2 + cols * W + (cols - 1) * GX;
  const h = HEAD + rows * H + (rows - 1) * GY + 118 + (d.extra ? 26 : 0);
  const at = Object.fromEntries(d.nodes.map((n) => {
    const x = PAD + n[1] * (W + GX), y = HEAD + n[2] * (H + GY);
    return [n[0], { x, y, cx: x + W / 2, cy: y + H / 2, r: x + W, b: y + H, col: n[1], row: n[2] }];
  }));
  let lines = '', labels = '';
  for (const [f, t, raw = '', route = ''] of d.edges) {
    const below = raw.startsWith('_'), label = raw.replace('_', ''); // '_yes' = write the label under the arrow
    if (route === 'none') continue;
    const a = at[f], b = at[t];
    if (!a || !b) throw new Error(`${d.file}: bad edge ${f}-${t}`);
    const right = b.cx > a.cx; let p, lx, ly;
    if (route === 'vh') { // down the left gutter side, then into the box
      const sx = a.cx; p = [[sx, a.b], [sx, b.cy], [right ? b.x : b.r, b.cy]]; lx = (sx + (right ? b.x : b.r)) / 2; ly = b.cy;
      if (a.col !== b.col && d.nodes.some((n) => n[1] === a.col && n[2] === b.row)) { // column is busy: enter from above/below instead
        const my = a.b + GY / 2, up = b.row < a.row; const yy = up ? a.y - GY / 2 : my; const tx = b.cx + (right ? -50 : 50);
        p = [[sx, up ? a.y : a.b], [sx, yy], [tx, yy], [tx, up ? b.b : b.y]]; lx = (sx + tx) / 2; ly = yy;
      }
    } else if (route === 'hvTop') { // under its row, up the last gutter and into the bottom of the target
      const yy = a.y - GY / 2; p = [[a.cx, a.y], [a.cx, yy], [b.cx, yy], [b.cx, b.b]]; lx = a.cx + 60; ly = yy;
    } else if (route === 'fan') { const my = a.b + GY / 2; p = [[a.cx, a.b], [a.cx, my], [b.cx, my], [b.cx, b.y]]; lx = b.cx; ly = my; }
    else if (route === 'diag') { // out of the side, through the gutter, into the facing side
      const gx = right ? a.r + GX / 2 : a.x - GX / 2; const ay = a.cy + (b.row > a.row ? 26 : -26), by = b.cy + (b.row > a.row ? -24 : 24);
      p = [[right ? a.r : a.x, ay], [gx, ay], [gx, by], [right ? b.x : b.r, by]]; lx = gx; ly = (ay + by) / 2;
    } else if (a.row === b.row) { p = [[right ? a.r : a.x, a.cy], [right ? b.x : b.r, b.cy]]; lx = (p[0][0] + p[1][0]) / 2; ly = a.cy; }
    else if (a.col === b.col) { const dn = b.y > a.y; p = [[a.cx, dn ? a.b : a.y], [b.cx, dn ? b.y : b.b]]; lx = a.cx; ly = (p[0][1] + p[1][1]) / 2; }
    else { const dn = b.y > a.y, my = dn ? a.b + GY / 2 : a.y - GY / 2; p = [[a.cx, dn ? a.b : a.y], [a.cx, my], [b.cx, my], [b.cx, dn ? b.y : b.b]]; lx = (a.cx + b.cx) / 2; ly = my; }
    lines += `<polyline points="${p.map((q) => q.join(',')).join(' ')}" fill="none" stroke="#475569" stroke-width="2.5" stroke-linejoin="round" marker-end="url(#m)"/>`;
    if (label) {
      const max = a.row === b.row && !route && Math.abs(a.col - b.col) === 1 ? 11 : 99;
      const words = label.split(' '), ls = ['']; for (const x of words) { if ((ls.at(-1) + ' ' + x).trim().length > max && ls.at(-1)) ls.push(x); else ls[ls.length - 1] = (ls.at(-1) + ' ' + x).trim(); }
      const same = a.row === b.row && !route, lw = Math.max(...ls.map((x) => x.length)) * 7.6 + 12, lh = ls.length * 18 + 4, yy = same ? ly + (below ? 1 : -1) * (lh / 2 + 8) : ly;
      labels += `<rect x="${lx - lw / 2}" y="${yy - lh / 2}" width="${lw}" height="${lh}" rx="5" fill="#fbfcfa"/>` + ls.map((x, i) => `<text x="${lx}" y="${yy - lh / 2 + 16 + i * 18}" text-anchor="middle" font-size="14" font-weight="600" fill="#334155">${esc(x)}</text>`).join('');
    }
  }
  const boxes = d.nodes.map(([id, , , k, t, s]) => {
    const { x, y } = at[id], [tag, bg, line, ink] = KIND[k];
    return `<rect x="${x}" y="${y}" width="${W}" height="${H}" rx="14" fill="${bg}" stroke="${line}" stroke-width="2.5" ${k === 'backup' ? 'stroke-dasharray="7 5"' : ''}/>
<foreignObject x="${x}" y="${y}" width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" class="n"><i style="color:${ink}">${tag}</i><b>${esc(t)}</b>${s ? `<span>${esc(s)}</span>` : ''}</div></foreignObject>`;
  }).join('');
  let kx = PAD; const ky = h - 42;
  const used = Object.keys(KIND).filter((k) => d.nodes.some((n) => n[3] === k));
  const legendText = { screen: 'what the user sees', rule: 'fixed rule, same result every time', ai: 'done by AI', human: 'done by a person', data: 'saved data', backup: 'used when AI is off or not needed' };
  const key = used.map((k) => { const [, bg, line] = KIND[k]; const x = kx; kx += 40 + legendText[k].length * 7.3; return `<rect x="${x}" y="${ky - 13}" width="18" height="18" rx="4" fill="${bg}" stroke="${line}" stroke-width="2"/><text x="${x + 25}" y="${ky + 1}" font-size="14" fill="#475569">${legendText[k]}</text>`; }).join('');
  return { w: Math.max(w, kx + PAD - 20), h, body: `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.max(w, kx + PAD - 20)}" height="${h}" font-family="Segoe UI, Noto Nastaliq Urdu, sans-serif">
<defs><marker id="m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#475569"/></marker></defs>
<rect width="100%" height="100%" fill="#fbfcfa"/><rect width="100%" height="10" fill="#17694a"/>
<text x="${PAD}" y="58" font-size="29" font-weight="700" fill="#123b47">${esc(d.title)}</text>
<foreignObject x="${PAD}" y="70" width="${w - PAD * 2}" height="62"><div xmlns="http://www.w3.org/1999/xhtml" style="font-size:16px;line-height:1.45;color:#475569">${esc(d.note)}</div></foreignObject>
${lines}${boxes}${labels}${d.extra ? `<text x="${PAD}" y="${h - 82}" font-size="15" fill="#334155">${esc(d.extra)}</text>` : ''}${key}</svg>` };
}

mkdirSync(OUT, { recursive: true });
const exe = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const b = await chromium.launch({ executablePath: exe });
const p = await (await b.newContext({ deviceScaleFactor: 2 })).newPage();
for (const d of D) {
  const s = svg(d);
  await p.setViewportSize({ width: Math.ceil(s.w), height: Math.ceil(s.h) });
  await p.setContent(`<style>body{margin:0}.n{box-sizing:border-box;height:100%;padding:9px 13px;display:flex;flex-direction:column;gap:1px;color:#1f2937}.n i{font-style:normal;font-size:11px;font-weight:700;letter-spacing:.06em}.n b{font-size:16.5px;line-height:1.25}.n span{font-size:13.5px;line-height:1.3;color:#334155}</style>${s.body}`);
  const over = await p.evaluate(() => [...document.querySelectorAll('.n')].filter((n) => n.scrollHeight > n.clientHeight + 1).map((n) => n.innerText));
  if (over.length) console.log('TEXT TOO LONG in', d.file, over);
  await p.screenshot({ path: join(OUT, d.file + '.png') });
  console.log('drew', d.file);
}
await b.close();
