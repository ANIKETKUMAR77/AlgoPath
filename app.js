/* =====================================================================
   DSA 619 — Free C++17 + STL Placement Prep Hub
   Reference Obsidian + Amber UI · 100% Free · Multi-Subject · Cloud Sync
   Admin Console connected with ANIKET KUMAR RAMAN
   ===================================================================== */

/* ================= data indexes ================= */
const ROW = {}, TOPIC_OF = {}, ALL_ROWS = [];
let TOTAL_PROBLEMS = 0;
TOPICS.forEach(t => t.rows.forEach(r => {
  ROW[r[1]] = r;
  TOPIC_OF[r[1]] = t.name;
  ALL_ROWS.push(r);
  TOTAL_PROBLEMS++;
}));
const M = r => r[8] || { t: [], r: 2 };
const RANK = { Easy: 0, Medium: 1, Hard: 2 };

/* ================= storage & state ================= */
const DAY = 86400000, STAGES = [1, 3, 7, 14, 30, 60];
const KEY = 'dsa-progress-v2', OLD_KEY = 'dsa510-progress', PREF_KEY = 'dsa-prefs-v1';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

let P = null;
try { P = JSON.parse(lsGet(KEY) || 'null'); } catch (e) { P = null; }
if (!P || typeof P !== 'object') {
  P = {};
  try {
    const old = JSON.parse(lsGet(OLD_KEY) || '{}'), now = Date.now();
    Object.keys(old).forEach(id => { if (old[id]) P[id] = { s: now, r: 0, n: now + DAY }; });
  } catch (e) {}
}
Object.keys(ALIAS).forEach(o => { if (P[o]) { if (!P[ALIAS[o]]) P[ALIAS[o]] = P[o]; delete P[o]; } });
Object.keys(P).forEach(id => { if (!ROW[id]) delete P[id]; });
lsSet(KEY, JSON.stringify(P));

const DEFAULT_PREFS = {
  sort: 'diff',
  weeks: 12,
  theme: 'dark',
  quiz: { right: 0, total: 0 },
  oa: { results: {} },
  lists: [],
  planly: { weeks: 8, hoursPerWeek: 14, level: 'intermediate', subjects: ['DSA', 'DBMS', 'OS', 'CN', 'OOPs', 'Aptitude'], done: [] },
  codeDrafts: {},
};
let prefs = JSON.parse(JSON.stringify(DEFAULT_PREFS));
try { Object.assign(prefs, JSON.parse(lsGet(PREF_KEY) || '{}')); } catch (e) {}
prefs.oa = prefs.oa || { results: {} };
prefs.quiz = prefs.quiz || { right: 0, total: 0 };
prefs.lists = Array.isArray(prefs.lists) ? prefs.lists : [];
prefs.planly = Object.assign(JSON.parse(JSON.stringify(DEFAULT_PREFS.planly)), prefs.planly || {});
prefs.codeDrafts = prefs.codeDrafts || {};

let currentUser = null;
let serverOnline = false;
let serverAnnouncement = { announcement: '', show_admin_on_leaderboard: true };
let syncTimer = 0;
let currentView = 'problems';
let activeSubjectFile = '';
let activeSubjectName = '';
let authMode = 'login';
let lbSort = 'xp', lbSearch = '';
let admSort = 'rank', admSearch = '';
let toastTimer = 0;

/* Practice Table State (Reference 2-col layout) */
let pState = {
  search: '',
  topic: 'All',
  pattern: '',
  platform: 'all',   // all | LeetCode | GeeksforGeeks
  diff: 'all',       // all | Easy | Medium | Hard | todo | marked | due
  tier: 'all',       // all | 1 | 12 | 3 | 4
  sheet: 'all',      // all | a2z | p180 | p150 | q75 | b75 | list:<id>
  mode: 'all',       // all | company | pattern | freq
  company: '',
  compTab: 'global', // global | indian
  compSearch: '',
  compPage: 1,
  page: 1,
  perPage: 10,
};

/* Active Workspace State */
let wsProbId = null;
let wsTab = 'problem';
let wsQuizPicked = null;
let wsShowExplain = false;

/* POTD Archive Pagination */
let potdPage = 1;
let potdTickIv = 0;

/* ================= helpers ================= */
const $ = id => document.getElementById(id);
const g = id => P[id] || {};
const st = id => P[id] || (P[id] = {});
const solved = id => !!g(id).s;
const marked = id => !!g(id).m;
const due = id => { const x = g(id); return !!x.s && !!x.n && x.n <= Date.now(); };
const mastered = id => solved(id) && (g(id).r || 0) >= STAGES.length;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = ts => ts ? new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
function fmtTimeAgo(ts) {
  if (!ts) return '—';
  const diff = Math.max(0, Date.now() - ts);
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < DAY) return `${Math.floor(diff / 3600000)}h ago`;
  const d = Math.floor(diff / DAY);
  return d === 1 ? 'yesterday' : `${d}d ago`;
}
function dayKey(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function ytUrl(r) {
  const q = r[7] ? `LeetCode ${r[7]} ${r[2]} C++ solution explained` : `${r[2]} C++ solution explained`;
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '&sp=CAM%253D';
}
function initials(name) {
  return (String(name || 'U').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('') || 'U').toUpperCase();
}
function avatarBg(name) {
  const pals = [
    'linear-gradient(135deg,#ea580c,#f59e0b)',
    'linear-gradient(135deg,#3b82f6,#6366f1)',
    'linear-gradient(135deg,#10b981,#059669)',
    'linear-gradient(135deg,#ec4899,#a855f7)',
    'linear-gradient(135deg,#14b8a6,#0284c7)',
    'linear-gradient(135deg,#ef4444,#f97316)',
  ];
  let h = 0; const s = String(name || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return pals[h % pals.length];
}
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
function copyText(text, msg = 'Copied C++ code ✓') {
  navigator.clipboard?.writeText(text).then(() => toast(msg)).catch(() => toast('Select & copy manually'));
}

/* Deterministic POTD Picker (rotates daily through core problems) */
const POTD_POOL = ALL_ROWS.filter(r => M(r).r <= 2 && !M(r).o);
function getPotdRow(daysAgo = 0) {
  const dayNum = Math.floor(Date.now() / DAY) - daysAgo;
  const idx = ((dayNum % POTD_POOL.length) + POTD_POOL.length) % POTD_POOL.length;
  return POTD_POOL[idx] || ALL_ROWS[0];
}
function getTodayPotdId() { return getPotdRow(0)[1]; }

/* ================= API ================= */
async function api(url, opts = {}) {
  const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  const res = await fetch(url, Object.assign({ credentials: 'same-origin' }, opts, { headers }));
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/* ================= Local Stats & Badges ================= */
function computeLocalStats() {
  let sv = 0, ez = 0, md = 0, hd = 0, mast = 0, dueN = 0, mk = 0, todaySolved = 0;
  let totEz = 0, totMd = 0, totHd = 0;
  const topicSolved = {}, act = {};
  const todayStr = dayKey(Date.now());
  TOPICS.forEach(t => t.rows.forEach(r => {
    const id = r[1], x = g(id);
    if (r[4] === 'Easy') totEz++;
    else if (r[4] === 'Medium') totMd++;
    else if (r[4] === 'Hard') totHd++;
    if (x.m) mk++;
    if (x.s) {
      sv++;
      if (r[4] === 'Easy') ez++;
      else if (r[4] === 'Medium') md++;
      else if (r[4] === 'Hard') hd++;
      topicSolved[t.name] = (topicSolved[t.name] || 0) + 1;
      const ds = dayKey(x.s);
      act[ds] = (act[ds] || 0) + 1;
      if (ds === todayStr) todaySolved++;
      if (mastered(id)) mast++;
      else if (due(id)) dueN++;
    }
    if (x.l) { const ds = dayKey(x.l); act[ds] = (act[ds] || 0) + 1; }
  }));
  const days = Object.keys(act).sort();
  let curStreak = 0, longStreak = 0;
  if (days.length) {
    const toD = s => new Date(s + 'T00:00:00').getTime();
    let run = 1; longStreak = 1;
    for (let i = 1; i < days.length; i++) {
      if (Math.round((toD(days[i]) - toD(days[i - 1])) / DAY) === 1) { run++; longStreak = Math.max(longStreak, run); }
      else run = 1;
    }
    const last = days[days.length - 1];
    if (Math.round((toD(todayStr) - toD(last)) / DAY) <= 1) {
      curStreak = 1;
      let t = toD(last); const ds = new Set(days);
      while (ds.has(dayKey(t - DAY))) { curStreak++; t -= DAY; }
    }
  }
  const qRight = (prefs.quiz && prefs.quiz.right) || 0;
  const qTotal = (prefs.quiz && prefs.quiz.total) || 0;
  let oaBest = 0, oaXP = 0;
  Object.values((prefs.oa && prefs.oa.results) || {}).forEach(r => {
    if (!r) return;
    const pct = Math.round((r.best || 0) / Math.max(1, r.n || 50) * 100);
    oaBest = Math.max(oaBest, pct); oaXP += pct;
  });
  const xp = ez * 10 + md * 25 + hd * 50 + mast * 15 + Math.min(qRight * 2, 2000) + oaXP + Math.min(curStreak, 100) * 5;
  const level = 1 + Math.floor(Math.sqrt(xp / 60));
  return {
    total_problems: TOTAL_PROBLEMS, solved_count: sv,
    easy_count: ez, medium_count: md, hard_count: hd,
    total_easy: totEz, total_med: totMd, total_hard: totHd,
    mastered_count: mast, due_count: dueN, marked_count: mk, today_solved: todaySolved,
    current_streak: curStreak, longest_streak: longStreak,
    quiz_right: qRight, quiz_total: qTotal, oa_best_pct: oaBest,
    xp, level, prev_level_xp: (level - 1) ** 2 * 60, next_level_xp: level ** 2 * 60,
    topic_solved: topicSolved, activity_days: act,
  };
}

const ALL_BADGE_DEFS = [
  { icon: '🚀', name: 'First Solve', desc: '1+ solved', check: s => s.solved_count >= 1 },
  { icon: '⚡', name: 'Warming Up', desc: '10+ solved', check: s => s.solved_count >= 10 },
  { icon: '🎯', name: 'Half Century', desc: '50+ solved', check: s => s.solved_count >= 50 },
  { icon: '💯', name: 'Century Club', desc: '100+ solved', check: s => s.solved_count >= 100 },
  { icon: '🛡️', name: 'DSA Veteran', desc: '250+ solved', check: s => s.solved_count >= 250 },
  { icon: '👑', name: 'Legend', desc: '500+ solved', check: s => s.solved_count >= 500 },
  { icon: '🔥', name: 'Pro Climber', desc: '5+ Pro solved', check: s => s.hard_count >= 5 },
  { icon: '💎', name: 'Pro Slayer', desc: '25+ Pro solved', check: s => s.hard_count >= 25 },
  { icon: '✨', name: '3-Day Streak', desc: '3d streak', check: s => Math.max(s.current_streak, s.longest_streak) >= 3 },
  { icon: '🔥', name: 'Week Warrior', desc: '7d streak', check: s => Math.max(s.current_streak, s.longest_streak) >= 7 },
  { icon: '🏆', name: 'Unstoppable', desc: '30d streak', check: s => Math.max(s.current_streak, s.longest_streak) >= 30 },
  { icon: '🧠', name: 'Spaced Master', desc: '5+ mastered', check: s => s.mastered_count >= 5 },
  { icon: '🎓', name: 'Pattern Spotter', desc: '10+ quiz right', check: s => s.quiz_right >= 10 },
  { icon: '🖥️', name: 'OA Ready', desc: '70%+ OA score', check: s => s.oa_best_pct >= 70 },
];

/* ================= Persistence & Sync ================= */
function setSyncBadge(cls, txt) {
  const el = $('sync-pill');
  el.className = 'sync-pill' + (cls ? ' ' + cls : '');
  el.textContent = txt;
}
function scheduleSync() {
  if (!serverOnline || !currentUser) return;
  setSyncBadge('saving', '⟳ Saving…');
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    try {
      const data = await api('/api/progress', { method: 'PUT', body: JSON.stringify({ progress: P, prefs }) });
      if (currentUser) {
        currentUser.stats = data.stats;
        currentUser.rank = data.rank;
        currentUser.total_ranked = data.total_ranked;
      }
      setSyncBadge('ok', '☁ Synced');
      updateChrome();
    } catch (e) { setSyncBadge('warn', '⚠ Sync failed'); }
  }, 500);
}
function save() { lsSet(KEY, JSON.stringify(P)); updateChrome(); scheduleSync(); }
function savePrefs() { lsSet(PREF_KEY, JSON.stringify(prefs)); updateChrome(); scheduleSync(); }

function cleanup(id) {
  const x = P[id];
  if (x && !x.s && !x.m && !x.t && x.c === undefined && !x.e && !x.f && !x.x && !x.l) delete P[id];
}
function setSolved(id, val) {
  const x = st(id);
  if (val) { if (!x.s) { x.s = Date.now(); x.r = 0; x.n = Date.now() + STAGES[0] * DAY; } }
  else { x.s = 0; x.r = 0; x.n = 0; }
  cleanup(id);
}
function review(id, grade) {
  const x = st(id), now = Date.now(), last = STAGES.length;
  let r = x.r || 0; x.l = now;
  if (grade === 'forgot') { r = 0; x.n = now + STAGES[0] * DAY; x.c = Math.min(x.c === undefined ? 1 : x.c, 1); }
  else if (grade === 'hard') { x.n = now + STAGES[Math.min(r, last - 1)] * DAY; x.c = Math.min(Math.max(x.c === undefined ? 2 : x.c, 1), 2); }
  else { r += grade === 'easy' ? 2 : 1; x.c = Math.max(x.c || 0, grade === 'easy' ? 4 : 3); if (r >= last) { r = last; x.n = 0; } else x.n = now + STAGES[r] * DAY; }
  x.r = r;
}
function toggleMark(id) { const x = st(id); x.m = x.m ? 0 : 1; cleanup(id); }

/* ================= Theme & Zen Mode ================= */
function applyTheme(t) {
  prefs.theme = t === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', prefs.theme);
  $('theme-btn').textContent = prefs.theme === 'dark' ? '☀️' : '🌙';
}
$('theme-btn').addEventListener('click', () => { applyTheme(prefs.theme === 'dark' ? 'light' : 'dark'); savePrefs(); });
$('zen-btn').addEventListener('click', () => document.body.classList.toggle('zen-mode'));
$('zen-exit-btn').addEventListener('click', () => document.body.classList.remove('zen-mode'));

/* ================= Chrome ================= */
function updateChrome() {
  const s = computeLocalStats();
  const goal = (currentUser && currentUser.daily_goal) || 3;
  $('top-streak').textContent = s.current_streak;
  $('top-xp').textContent = s.xp.toLocaleString();
  $('side-lvl').textContent = s.level;
  $('side-xp').textContent = `${s.xp.toLocaleString()} XP`;
  const lvlPct = Math.max(0, Math.min(100, Math.round((s.xp - s.prev_level_xp) / Math.max(1, s.next_level_xp - s.prev_level_xp) * 100)));
  $('side-xp-bar').style.width = lvlPct + '%';
  $('side-daily-txt').textContent = `Today: ${s.today_solved}/${goal}`;
  $('side-due-txt').textContent = `${s.due_count} due`;
  $('nav-rank-pill').textContent = currentUser && currentUser.rank ? `#${currentUser.rank}` : '—';

  const isAdmin = currentUser && currentUser.role === 'admin';
  $('nav-admin-label').hidden = !isAdmin;
  $('nav-admin-btn').hidden = !isAdmin;

  if (currentUser) {
    $('auth-open-btn').hidden = true;
    $('user-pill').hidden = false;
    $('top-avatar').textContent = initials(currentUser.name);
    $('top-avatar').style.background = avatarBg(currentUser.name);
    $('top-uname').textContent = currentUser.name;
    $('side-auth-btn').textContent = `👤 ${currentUser.name.split(' ')[0]}`;
    $('guest-banner').hidden = true;
  } else {
    $('auth-open-btn').hidden = false;
    $('user-pill').hidden = true;
    $('side-auth-btn').textContent = '↪ Log in / Sign up';
    $('guest-banner').hidden = !serverOnline;
    setSyncBadge('', serverOnline ? 'Guest' : 'Local Only');
  }
  const annBar = $('announcement-bar');
  if (serverOnline && serverAnnouncement.announcement) { annBar.hidden = false; $('announcement-txt').textContent = serverAnnouncement.announcement; }
  else annBar.hidden = true;
  $('footer-mode-note').textContent = serverOnline ? 'Live sync & leaderboard active' : 'Standalone mode (run server.py)';
}

/* ================= Navigation ================= */
const ALL_VIEWS = ['dashboard', 'prephub', 'problems', 'workspace', 'subject', 'potd', 'planly', 'lists', 'mentor', 'leaderboard', 'library', 'quiz', 'interview', 'oa', 'insights', 'admin'];
const BREADCRUMBS = {
  dashboard: ['Prep', 'Dashboard'],
  prephub: ['Prep', 'Prephub (Sheets & Roadmaps)'],
  problems: ['Practice', 'DSA'],
  workspace: ['Practice', 'DSA Workspace'],
  subject: ['Practice', 'Subject'],
  potd: ['Prep', 'Problem of the Day'],
  planly: ['Prep', 'Planly Roadmap'],
  lists: ['Prep', 'Custom Lists'],
  mentor: ['Prep', 'AI Study Mentor'],
  leaderboard: ['Lab', 'Global Leaderboard'],
  library: ['Lab', 'C++ STL Pattern Library'],
  quiz: ['Lab', 'Pattern Quiz'],
  interview: ['Lab', 'Mock Interview'],
  oa: ['Lab', 'OA Tests'],
  insights: ['Lab', 'Insights'],
  admin: ['Admin', 'Console'],
};

function showView(v) {
  if (v === 'admin' && !(currentUser && currentUser.role === 'admin')) return openAdminLogin();
  currentView = v;
  ALL_VIEWS.forEach(k => { const el = $('view-' + k); if (el) el.hidden = k !== v; });
  document.querySelectorAll('#side-nav .nav-item').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === v || (v === 'subject' && b.dataset.subject === activeSubjectFile));
  });
  const [gLbl, pLbl] = BREADCRUMBS[v] || ['Prep', v];
  $('breadcrumb').innerHTML = `<span>${esc(gLbl)}</span><span>/</span><b>${esc(v === 'subject' ? activeSubjectName : pLbl)}</b>`;
  closeSidebar();
  if (v === 'problems') renderPractice();
  if (v === 'workspace') renderWorkspace();
  if (v === 'subject') renderSubjectFrame();
  if (v === 'dashboard') renderDashboard();
  if (v === 'prephub') renderPrephub();
  if (v === 'potd') renderPOTD();
  if (v === 'planly') renderPlanly();
  if (v === 'lists') renderLists();
  if (v === 'mentor') renderMentor();
  if (v === 'leaderboard') renderLeaderboard();
  if (v === 'library') renderLibrary();
  if (v === 'quiz') renderQuiz();
  if (v === 'interview') renderInterview();
  if (v === 'oa') renderOA();
  if (v === 'insights') renderInsights();
  if (v === 'admin') renderAdmin();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

document.querySelectorAll('#side-nav .nav-item[data-tab]').forEach(b => b.addEventListener('click', () => showView(b.dataset.tab)));
document.querySelectorAll('#side-nav .nav-item[data-subject]').forEach(b => b.addEventListener('click', () => {
  activeSubjectFile = b.dataset.subject;
  activeSubjectName = b.dataset.subjectName;
  showView('subject');
}));
$('nav-practice-toggle').addEventListener('click', () => {
  $('nav-practice-toggle').classList.toggle('expanded');
  $('nav-practice-sub').hidden = !$('nav-practice-toggle').classList.contains('expanded');
});
function closeSidebar() { $('sidebar').classList.remove('open'); $('side-overlay').classList.remove('open'); }
$('hamburger').addEventListener('click', () => { $('sidebar').classList.toggle('open'); $('side-overlay').classList.toggle('open'); });
$('side-overlay').addEventListener('click', closeSidebar);
$('side-auth-btn').addEventListener('click', () => currentUser ? openProfileModal() : openAuthModal('login'));

/* ================= Embedded Subject Viewer (All 6 Uploaded Files!) ================= */
function renderSubjectFrame() {
  const root = $('view-subject');
  const href = activeSubjectFile.replace(/ /g, '%20');
  root.innerHTML = `
    <div class="subject-frame-wrap">
      <div class="subject-frame-bar">
        <div><b>${esc(activeSubjectName)}</b> <span class="cx">· AlgoPath Hub</span></div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;">
          <button class="btn sm" id="subj-back-dsa">← Back to DSA</button>
          <a class="btn sm primary" href="${href}" target="_blank" rel="noopener">↗ Fullscreen</a>
        </div>
      </div>
      <iframe class="subject-frame" src="${href}" title="${esc(activeSubjectName)}"></iframe>
    </div>`;
  $('subj-back-dsa').onclick = () => showView('problems');
}

/* ================= PRACTICE / DSA (2-Column Reference Screenshot Layout!) ================= */
function getSheetIds(sheet) {
  if (sheet === 'all' || sheet === 'a2z') return null;
  if (sheet.startsWith('list:')) {
    const lid = sheet.slice(5);
    const l = (prefs.lists || []).find(x => x.id === lid);
    return new Set(l ? l.ids : []);
  }
  if (sheet === 'p180') return new Set(ALL_ROWS.filter(r => M(r).r === 1 || (M(r).r === 2 && !M(r).o)).slice(0, 180).map(r => r[1]));
  if (sheet === 'p150') return new Set(ALL_ROWS.filter(r => M(r).r === 1 || (M(r).r === 2 && !M(r).o)).slice(0, 150).map(r => r[1]));
  if (sheet === 'q75' || sheet === 'b75') return new Set(ALL_ROWS.filter(r => M(r).r === 1).slice(0, 75).map(r => r[1]));
  return null;
}

function getFilteredRows() {
  const sheetSet = getSheetIds(pState.sheet);
  const potdId = getTodayPotdId();
  let rows = ALL_ROWS.filter(r => {
    const id = r[1], title = r[2], diff = r[4], lcnum = r[7], m = M(r);
    if (sheetSet && !sheetSet.has(id)) return false;
    if (pState.topic !== 'All' && TOPIC_OF[id] !== pState.topic) return false;
    if (pState.pattern && !m.t.includes(pState.pattern)) return false;
    if (pState.platform !== 'all' && r[5] !== pState.platform) return false;
    if (pState.tier === '1' && m.r !== 1) return false;
    if (pState.tier === '12' && m.r > 2) return false;
    if (pState.tier === '3' && m.r !== 3) return false;
    if (pState.tier === '4' && m.r !== 4) return false;
    if (pState.diff === 'todo' && solved(id)) return false;
    if (pState.diff === 'marked' && !marked(id)) return false;
    if (pState.diff === 'due' && !due(id)) return false;
    if (RANK[pState.diff] !== undefined && diff !== pState.diff) return false;
    if (pState.company && !(PROB_COMPANIES[id] || []).includes(pState.company)) return false;
    if (pState.search) {
      const q = pState.search.toLowerCase().replace(/^#/, '');
      if (lcnum && String(lcnum) === q) return true;
      const hay = (title + ' ' + id + ' ' + TOPIC_OF[id] + ' ' + m.t.join(' ') + ' ' + (PROB_COMPANIES[id] || []).join(' ')).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (pState.mode === 'freq') {
    rows.sort((a, b) => (PROB_COMPANIES[b[1]] || []).length - (PROB_COMPANIES[a[1]] || []).length);
  } else if (pState.mode === 'company') {
    rows.sort((a, b) => (PROB_COMPANIES[b[1]] || []).length - (PROB_COMPANIES[a[1]] || []).length || RANK[a[4]] - RANK[b[4]]);
  } else if (pState.mode === 'pattern') {
    rows.sort((a, b) => (M(a).t[0] || '').localeCompare(M(b).t[0] || '') || RANK[a[4]] - RANK[b[4]]);
  } else if (prefs.sort === 'diff') {
    rows.sort((a, b) => RANK[a[4]] - RANK[b[4]]);
  }

  // Pin today's POTD at top when on unfiltered page 1
  const pIdx = rows.findIndex(r => r[1] === potdId);
  if (pIdx > 0) { const [potd] = rows.splice(pIdx, 1); rows.unshift(potd); }
  return rows;
}

function renderPractice() {
  const root = $('view-problems');
  const s = computeLocalStats();
  const potdId = getTodayPotdId();
  const rows = getFilteredRows();
  const totalPages = Math.max(1, Math.ceil(rows.length / pState.perPage));
  if (pState.page > totalPages) pState.page = totalPages;
  const pageRows = rows.slice((pState.page - 1) * pState.perPage, pState.page * pState.perPage);

  // Sheet title display
  const sheetLabels = {
    all: 'DSA Practice Set',
    a2z: "A2Z Complete DSA Sheet (619)",
    p180: 'Master Patterns 180',
    p150: 'Top 150 Interview Sheet',
    q75: 'Quick 75 Revision Sheet',
    b75: 'Blind 75 Classic Sheet',
  };
  let hTitle = sheetLabels[pState.sheet] || 'DSA Practice Set';
  if (pState.sheet.startsWith('list:')) {
    const l = (prefs.lists || []).find(x => x.id === pState.sheet.slice(5));
    hTitle = l ? `📋 ${l.name}` : 'Custom List';
  }
  if (pState.company) hTitle = `${pState.company} — Asked Questions`;

  // Companies right panel
  const baseComps = pState.compTab === 'global' ? GLOBAL_COMPANIES : INDIAN_COMPANIES;
  const fComps = baseComps.filter(c => !pState.compSearch || c.toLowerCase().includes(pState.compSearch.toLowerCase()));
  const compPer = 14;
  const compPages = Math.max(1, Math.ceil(fComps.length / compPer));
  if (pState.compPage > compPages) pState.compPage = compPages;
  const showComps = fComps.slice((pState.compPage - 1) * compPer, pState.compPage * compPer);

  const patCounts = {};
  ALL_ROWS.forEach(r => M(r).t.forEach(t => patCounts[t] = (patCounts[t] || 0) + 1));

  root.innerHTML = `
    <div class="practice-grid">
      <div>
        <div class="practice-header">
          <div>
            <h1 class="page-h1">${esc(hTitle)}</h1>
            <p class="page-desc">Build problem-solving mastery in <b>C++17 + STL</b> organised by topic, pattern, platform &amp; company.</p>
            <div class="mode-pills">
              <button class="mode-pill ${pState.mode === 'company' ? 'active' : ''}" data-pmode="company">🏢 Company Asked</button>
              <button class="mode-pill ${pState.mode === 'pattern' ? 'active' : ''}" data-pmode="pattern">🧩 Pattern Based</button>
              <button class="mode-pill ${pState.mode === 'freq' ? 'active' : ''}" data-pmode="freq">📈 Frequency</button>
              <button class="mode-pill" id="p-zen-btn">🧘 Zen Mode</button>
              ${(pState.sheet !== 'all' || pState.company || pState.topic !== 'All' || pState.pattern || pState.platform !== 'all') ? `<button class="mode-pill" id="p-clear-btn">✕ Clear</button>` : ''}
            </div>
          </div>
          <div class="your-progress-card">
            <div class="yp-label">Your Progress</div>
            <div class="yp-big"><b>${s.solved_count}</b><span>/ ${TOTAL_PROBLEMS}</span></div>
            <div class="yp-bars">
              <div class="yp-bar-item"><div class="bar sm"><div class="bar-fill basic" style="width:${Math.round(s.easy_count / Math.max(1, s.total_easy) * 100)}%"></div></div><span><b>${s.easy_count}</b>/${s.total_easy} Basic</span></div>
              <div class="yp-bar-item"><div class="bar sm"><div class="bar-fill core" style="width:${Math.round(s.medium_count / Math.max(1, s.total_med) * 100)}%"></div></div><span><b>${s.medium_count}</b>/${s.total_med} Core</span></div>
              <div class="yp-bar-item"><div class="bar sm"><div class="bar-fill pro" style="width:${Math.round(s.hard_count / Math.max(1, s.total_hard) * 100)}%"></div></div><span><b>${s.hard_count}</b>/${s.total_hard} Pro</span></div>
            </div>
          </div>
        </div>

        <div class="tuf-toolbar">
          <div class="search-box"><input id="p-search" placeholder="Search title, LC #, topic, company..." value="${esc(pState.search)}"></div>
          <select id="p-platform">
            <option value="all" ${pState.platform === 'all' ? 'selected' : ''}>All Platforms</option>
            <option value="LeetCode" ${pState.platform === 'LeetCode' ? 'selected' : ''}>LeetCode</option>
            <option value="GeeksforGeeks" ${pState.platform === 'GeeksforGeeks' ? 'selected' : ''}>GFG</option>
          </select>
          <select id="p-topic"><option value="All">All Topics</option>${TOPICS.map(t => `<option value="${esc(t.name)}" ${pState.topic === t.name ? 'selected' : ''}>${esc(t.name)} (${t.rows.length})</option>`).join('')}</select>
          <select id="p-pat"><option value="">All Patterns</option>${Object.keys(patCounts).sort().map(k => `<option value="${esc(k)}" ${pState.pattern === k ? 'selected' : ''}>${esc(k)} (${patCounts[k]})</option>`).join('')}</select>
          <select id="p-diff">
            <option value="all" ${pState.diff === 'all' ? 'selected' : ''}>All Levels</option>
            <option value="Easy" ${pState.diff === 'Easy' ? 'selected' : ''}>Basic</option>
            <option value="Medium" ${pState.diff === 'Medium' ? 'selected' : ''}>Core</option>
            <option value="Hard" ${pState.diff === 'Hard' ? 'selected' : ''}>Pro</option>
            <option value="todo" ${pState.diff === 'todo' ? 'selected' : ''}>Unsolved</option>
            <option value="marked" ${pState.diff === 'marked' ? 'selected' : ''}>Bookmarked</option>
            <option value="due" ${pState.diff === 'due' ? 'selected' : ''}>Due Review</option>
          </select>
          <span class="tuf-count">${rows.length} Qs</span>
        </div>

        <div class="tuf-table-wrap">
          <div class="table-wrap">
            <table class="tuf-table">
              <thead>
                <tr>
                  <th>Problem</th>
                  <th>Platform</th>
                  <th>Level</th>
                  <th class="hide-sm">Companies</th>
                  <th class="hide-sm">Topic</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${pageRows.length ? pageRows.map((r, i) => {
                  const id = r[1], sv = solved(id), mk = marked(id), isPotd = id === potdId;
                  const comps = PROB_COMPANIES[id] || [];
                  const tags = M(r).t;
                  const isLC = r[5] === 'LeetCode';
                  const platLabel = isLC ? (r[7] ? `LC #${r[7]}` : 'LC') : 'GFG';
                  const num = (pState.page - 1) * pState.perPage + i + 1;
                  return `<tr class="${isPotd ? 'potd-row' : ''} ${sv ? 'solved-row' : ''}" data-open-ws="${id}">
                    <td>
                      <div class="prob-cell">
                        <button class="chk-circle ${sv ? 'on' : ''}" data-toggle-solve="${id}" title="Mark solved">✓</button>
                        <div style="min-width:0;">
                          <span class="prob-name">${num}. ${esc(r[2])}</span>
                          ${isPotd ? '<span class="potd-tag">POTD</span>' : ''}
                          ${due(id) ? '<span class="badge due" style="margin-left:5px;">Due</span>' : ''}
                        </div>
                      </div>
                    </td>
                    <td><a class="plat-badge ${isLC ? 'lc' : 'gfg'}" href="${r[6]}" target="_blank" rel="noopener" data-stop="1" title="Open on ${esc(r[5])}">${esc(platLabel)} ↗</a></td>
                    <td><span class="diff-pill ${r[4]}">${diffLabel(r[4])}</span></td>
                    <td class="hide-sm"><span class="comp-count-pill" title="${esc(comps.join(', '))}">${comps.length} firms</span></td>
                    <td class="hide-sm">${tags[0] ? `<span class="topic-pill">${esc(tags[0])}</span>` : ''}${tags.length > 1 ? ` <span class="cx">+${tags.length - 1}</span>` : ''}</td>
                    <td style="text-align:right;white-space:nowrap;">
                      <div class="row-actions">
                        <a class="icon-btn yt" href="${ytUrl(r)}" target="_blank" rel="noopener" data-stop="1" title="Watch most-viewed YouTube C++ video">▶</a>
                        <button class="icon-btn" data-add-list="${id}" title="Add to Custom List">＋</button>
                        <button class="icon-btn ${mk ? 'on' : ''}" data-toggle-mark="${id}" title="Bookmark">${mk ? '★' : '☆'}</button>
                      </div>
                    </td>
                  </tr>`;
                }).join('') : `<tr><td colspan="6" class="empty-msg">No problems match your filters.</td></tr>`}
              </tbody>
            </table>
          </div>
          <div class="tuf-pagination">
            <div style="display:flex;align-items:center;gap:8px;">
              <select id="p-per-page">
                <option value="10" ${pState.perPage === 10 ? 'selected' : ''}>10 per page</option>
                <option value="25" ${pState.perPage === 25 ? 'selected' : ''}>25 per page</option>
                <option value="50" ${pState.perPage === 50 ? 'selected' : ''}>50 per page</option>
              </select>
              <span>Page ${pState.page} of ${totalPages}</span>
            </div>
            <div class="pg-btns">
              <button class="pg-btn" id="pg-prev" ${pState.page <= 1 ? 'disabled' : ''}>‹</button>
              ${[1, pState.page - 1, pState.page, pState.page + 1, totalPages]
                .filter((v, i, a) => v >= 1 && v <= totalPages && a.indexOf(v) === i)
                .sort((a, b) => a - b)
                .map(v => `<button class="pg-btn ${v === pState.page ? 'active' : ''}" data-pg="${v}">${v}</button>`).join('')}
              <button class="pg-btn" id="pg-next" ${pState.page >= totalPages ? 'disabled' : ''}>›</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right Column: Top Companies -->
      <aside class="companies-col">
        <div class="companies-card">
          <div class="comp-head"><h3>Top Companies</h3><span>${ALL_COMPANIES.length} total</span></div>
          <input class="comp-search" id="comp-search" placeholder="Search company..." value="${esc(pState.compSearch)}">
          <div class="comp-toggle">
            <button class="${pState.compTab === 'global' ? 'active' : ''}" data-ctab="global">Global</button>
            <button class="${pState.compTab === 'indian' ? 'active' : ''}" data-ctab="indian">Indian</button>
          </div>
          <div class="comp-chips">
            ${showComps.map(c => `<button class="comp-chip ${pState.company === c ? 'active' : ''}" data-comp="${esc(c)}">${esc(c)} <span class="cnt">${COMPANY_COUNTS[c] || 0}</span></button>`).join('')}
          </div>
          <div class="comp-pager">
            ${Array.from({ length: compPages }, (_, i) => `<button class="${pState.compPage === i + 1 ? 'active' : ''}" data-cpage="${i + 1}">${i + 1}</button>`).join('')}
          </div>
        </div>
      </aside>
    </div>
  `;

  // Wire events
  $('p-search').oninput = e => { pState.search = e.target.value; pState.page = 1; renderPractice(); const inp = $('p-search'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); };
  $('p-platform').onchange = e => { pState.platform = e.target.value; pState.page = 1; renderPractice(); };
  $('p-topic').onchange = e => { pState.topic = e.target.value; pState.page = 1; renderPractice(); };
  $('p-pat').onchange = e => { pState.pattern = e.target.value; pState.page = 1; renderPractice(); };
  $('p-diff').onchange = e => { pState.diff = e.target.value; pState.page = 1; renderPractice(); };
  $('p-per-page').onchange = e => { pState.perPage = +e.target.value; pState.page = 1; renderPractice(); };
  $('p-zen-btn').onclick = () => document.body.classList.toggle('zen-mode');
  const clr = $('p-clear-btn');
  if (clr) clr.onclick = () => { pState.sheet = 'all'; pState.company = ''; pState.topic = 'All'; pState.pattern = ''; pState.platform = 'all'; pState.diff = 'all'; pState.search = ''; pState.mode = 'all'; pState.page = 1; renderPractice(); };
  root.querySelectorAll('[data-pmode]').forEach(b => b.onclick = () => { pState.mode = pState.mode === b.dataset.pmode ? 'all' : b.dataset.pmode; pState.page = 1; renderPractice(); });
  root.querySelectorAll('[data-ctab]').forEach(b => b.onclick = () => { pState.compTab = b.dataset.ctab; pState.compPage = 1; renderPractice(); });
  $('comp-search').oninput = e => { pState.compSearch = e.target.value; pState.compPage = 1; renderPractice(); const inp = $('comp-search'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); };
  root.querySelectorAll('[data-comp]').forEach(b => b.onclick = () => { pState.company = pState.company === b.dataset.comp ? '' : b.dataset.comp; pState.page = 1; renderPractice(); });
  root.querySelectorAll('[data-cpage]').forEach(b => b.onclick = () => { pState.compPage = +b.dataset.cpage; renderPractice(); });
  $('pg-prev').onclick = () => { if (pState.page > 1) { pState.page--; renderPractice(); } };
  $('pg-next').onclick = () => { if (pState.page < totalPages) { pState.page++; renderPractice(); } };
  root.querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { pState.page = +b.dataset.pg; renderPractice(); });

  root.querySelectorAll('[data-stop]').forEach(a => a.onclick = e => e.stopPropagation());
  root.querySelectorAll('[data-toggle-solve]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const id = b.dataset.toggleSolve;
    const next = !solved(id);
    setSolved(id, next); save(); renderPractice();
    if (next) toast(`Solved! +${{ Easy: 10, Medium: 25, Hard: 50 }[ROW[id][4]] || 10} XP ⚡`);
  });
  root.querySelectorAll('[data-toggle-mark]').forEach(b => b.onclick = e => { e.stopPropagation(); toggleMark(b.dataset.toggleMark); save(); renderPractice(); });
  root.querySelectorAll('[data-add-list]').forEach(b => b.onclick = e => { e.stopPropagation(); openAddListModal(b.dataset.addList); });
  root.querySelectorAll('[data-open-ws]').forEach(tr => tr.onclick = () => openWorkspace(tr.dataset.openWs));
}

/* ================= 5-TAB PROBLEM WORKSPACE (C++17 + STL!) ================= */
function openWorkspace(id) {
  wsProbId = id;
  wsTab = 'problem';
  wsQuizPicked = null;
  wsShowExplain = false;
  showView('workspace');
}

function renderWorkspace() {
  const root = $('view-workspace');
  const r = ROW[wsProbId];
  if (!r) { showView('problems'); return; }
  const w = getWorkspaceData(r);
  const sv = solved(w.id), mk = marked(w.id), x = g(w.id);
  const savedDraft = (prefs.codeDrafts && prefs.codeDrafts[w.id]) || w.cppSolution;

  let bodyHtml = '';
  if (wsTab === 'problem') {
    bodyHtml = `<div class="ws-grid">
      <div>
        <div class="ws-section">
          <h4>📄 Problem Statement</h4>
          <p style="margin:0 0 12px;color:var(--text-2);line-height:1.6;">${esc(w.statement).replace(/\*\*(.*?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code style="background:var(--chip);padding:1px 5px;border-radius:4px;">$1</code>')}</p>
          <h4>🧪 Examples</h4>
          ${w.examples.map((ex, i) => `<div class="example-box"><div><b>Example ${i + 1}:</b></div><div>Input: ${esc(ex.input)}</div><div>Output: ${esc(ex.output)}</div><div style="color:var(--sub);margin-top:3px;">${esc(ex.explain)}</div></div>`).join('')}
          <h4 style="margin-top:12px;">📏 Constraints</h4>
          <ul style="margin:4px 0 0 18px;color:var(--text-2);font-size:12.5px;">${w.constraints.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        </div>
        <div class="ws-section">
          <h4>🏢 Asked By (${w.companies.length} Companies)</h4>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">${w.companies.map(c => `<span class="comp-chip">${esc(c)}</span>`).join('')}</div>
        </div>
      </div>
      <div>
        <div class="ws-section">
          <h4>🎯 Now your turn! Comprehension Check</h4>
          <div style="font-size:13px;font-weight:600;margin-bottom:6px;">${esc(w.quiz.prompt)}</div>
          <div class="qopts">${w.quiz.options.map((o, i) => `<button class="qopt ${wsQuizPicked !== null ? (i === w.quiz.correct ? 'right' : (i === wsQuizPicked ? 'wrong' : '')) : ''}" data-ws-q="${i}" ${wsQuizPicked !== null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
          ${wsQuizPicked !== null ? `<div class="qexp"><b>${wsQuizPicked === w.quiz.correct ? '✅ Spot on!' : '❌ Not quite.'}</b> ${esc(w.quiz.explain)}</div>` : ''}
          <button class="btn soft sm" id="ws-explain-btn" style="margin-top:8px;">💡 Still unsure what the problem is asking? Explain problem</button>
          ${wsShowExplain ? `<div class="qexp" style="margin-top:8px;border-color:var(--accent);">${esc(w.explainHelper)}</div>` : ''}
        </div>

        <div class="ws-section">
          <h4>🪜 Progressive Hints</h4>
          ${w.hints.map((h, i) => `<details class="expand-box"><summary>Hint ${i + 1} <span>▸</span></summary><div class="eb-body">${esc(h)}</div></details>`).join('')}
        </div>

        <div class="ws-section">
          <h4>❓ Frequently Occurring Doubts</h4>
          ${w.doubts.map(d => `<details class="expand-box"><summary>${esc(d.q)} <span>▸</span></summary><div class="eb-body">${esc(d.a)}</div></details>`).join('')}
        </div>

        <div class="ws-section">
          <h4>🎤 Interview Follow-up Questions</h4>
          <ul style="margin:4px 0 0 18px;color:var(--text-2);font-size:12.5px;">${w.followups.map(f => `<li style="margin-bottom:4px;">${esc(f)}</li>`).join('')}</ul>
        </div>

        <details class="expand-box"><summary>✨ Fun Fact <span>▸</span></summary><div class="eb-body">${esc(w.funFact)}</div></details>
      </div>
    </div>`;
  } else if (wsTab === 'editorial') {
    bodyHtml = `<div class="ws-section">
      <h4>📖 C++17 + STL Editorial &amp; Intuition</h4>
      <div class="cx" style="margin-bottom:10px;">Typical Pattern Complexity: Time <b>${esc(w.time)}</b> · Space <b>${esc(w.space)}</b></div>
      ${w.bbo ? `<ol style="margin:0 0 14px 18px;color:var(--text-2);">${w.bbo.map(b => `<li style="margin-bottom:5px;"><b>${esc(b[0])}</b> <span class="cx">(${esc(b[1])} time, ${esc(b[2])} space)</span></li>`).join('')}</ol>` : `<p style="color:var(--text-2);">${esc(w.explainHelper)}</p>`}
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;">
        <b>Optimal C++17 + STL Solution</b>
        <button class="btn sm" id="ws-copy-ed">📋 Copy C++</button>
      </div>
      <pre class="cpp-pre">${esc(w.cppSolution)}</pre>
    </div>`;
  } else if (wsTab === 'code') {
    bodyHtml = `<div class="ws-section">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div><b>⟨/⟩ C++17 + STL Workspace</b> <span class="cx">· Draft auto-saved to your account</span></div>
        <div style="display:flex;gap:7px;">
          <button class="btn sm" id="ws-reset-code">↺ Reset Template</button>
          <button class="btn sm" id="ws-copy-code">📋 Copy C++</button>
          <a class="btn primary sm" href="${w.link}" target="_blank" rel="noopener">↗ Run &amp; Submit on ${esc(w.platform)}</a>
        </div>
      </div>
      <textarea class="code-editor" id="ws-code-editor" spellcheck="false">${esc(savedDraft)}</textarea>
      <div class="cx" style="margin-top:8px;">Tip: Use <code>g++ -std=c++17 -O2 main.cpp &amp;&amp; ./a.out</code> locally to benchmark &amp; test edge cases.</div>
    </div>`;
  } else if (wsTab === 'submission') {
    bodyHtml = `<div class="ws-section">
      <h4>📊 Spaced Repetition &amp; Submission Log</h4>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
        <button class="btn ${sv ? 'primary' : ''}" id="ws-sub-solve">${sv ? '✓ Solved' : 'Mark as Solved'}</button>
        <button class="btn sm" data-ws-grade="forgot">Forgot (1d)</button>
        <button class="btn sm" data-ws-grade="hard">Hard (Repeat)</button>
        <button class="btn sm" data-ws-grade="good">Good (Advance)</button>
        <button class="btn sm" data-ws-grade="easy">Easy (Skip +2)</button>
      </div>
      <div class="cx" style="margin-bottom:12px;">Solved: ${fmt(x.s)} · Last Reviewed: ${fmt(x.l)} · Next Review: ${x.s ? (mastered(w.id) ? 'Mastered 🏆' : fmt(x.n)) : '—'} · Stage: ${x.r || 0}/${STAGES.length}</div>
      <h4>Confidence Rating</h4>
      <select id="ws-conf" style="margin-bottom:14px;">
        <option value="">— not rated —</option>
        ${CONF.map((c, i) => `<option value="${i}" ${x.c === i ? 'selected' : ''}>${CONF_ICON[i]} ${esc(c)}</option>`).join('')}
      </select>
      <h4>🐞 Mistake Types</h4>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px;">
        ${MISTAKES.map((m, k) => `<label class="opt-chk"><input type="checkbox" data-ws-mist="${k}" ${(x.e || 0) & (1 << k) ? 'checked' : ''}> ${esc(m)}</label>`).join('')}
      </div>
    </div>`;
  } else if (wsTab === 'peer') {
    bodyHtml = `<div class="ws-section">
      <h4>👥 Peer C++17 + STL Approach &amp; Personal Notes</h4>
      <div class="qexp" style="margin-bottom:12px;"><b>Top Community Tip (C++ STL):</b> Prefer passing vectors by <code>const vector&lt;int&gt;&amp;</code> to avoid O(n) copies, use <code>unordered_map::reserve()</code> when sizes are large, and default to <code>long long</code> for sums to prevent overflow.</div>
      <pre class="cpp-pre">${esc(w.cppSolution)}</pre>
      <h4 style="margin-top:14px;">📝 Your Personal Notes (Saved to Account)</h4>
      <textarea class="admin-input" id="ws-note" rows="5" placeholder="Write your C++ intuition, edge cases, complexity proof, or mistakes to avoid...">${esc(x.t || '')}</textarea>
    </div>`;
  }

  root.innerHTML = `<div class="ws-shell">
    <div class="ws-topbar">
      <div>
        <button class="btn sm" id="ws-back" style="margin-bottom:6px;">← Back to Practice List</button>
        <div class="ws-title">${w.lcnum ? `<span class="cx">#${w.lcnum}</span>` : ''} ${esc(w.title)} <span class="diff-pill ${w.diff}">${w.label}</span></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">${w.tags.map(t => `<span class="topic-pill">${esc(t)}</span>`).join('')}</div>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
        <button class="btn sm ${sv ? 'primary' : ''}" id="ws-top-solve">${sv ? '✓ Solved' : 'Mark Solved'}</button>
        <a class="btn sm yt-cta" href="${ytUrl(r)}" target="_blank" rel="noopener">▶ Most-Viewed Video</a>
        <button class="btn sm ${mk ? 'soft' : ''}" id="ws-top-mark">${mk ? '★ Saved' : '☆ Bookmark'}</button>
        <button class="btn sm" id="ws-top-list">＋ List</button>
        <a class="btn sm" href="${w.link}" target="_blank" rel="noopener">↗ ${esc(w.platform)}</a>
      </div>
    </div>

    <div class="ws-tabs">
      <button class="ws-tab ${wsTab === 'problem' ? 'active' : ''}" data-wstab="problem">Problem</button>
      <button class="ws-tab ${wsTab === 'editorial' ? 'active' : ''}" data-wstab="editorial">Editorial (C++)</button>
      <button class="ws-tab ${wsTab === 'code' ? 'active' : ''}" data-wstab="code">Code (C++ STL)</button>
      <button class="ws-tab ${wsTab === 'submission' ? 'active' : ''}" data-wstab="submission">Submission</button>
      <button class="ws-tab ${wsTab === 'peer' ? 'active' : ''}" data-wstab="peer">Peer Solution &amp; Notes</button>
    </div>

    ${bodyHtml}
  </div>`;

  $('ws-back').onclick = () => showView('problems');
  $('ws-top-solve').onclick = () => { setSolved(w.id, !sv); save(); renderWorkspace(); toast(!sv ? 'Solved! XP added ⚡' : 'Unmarked'); };
  $('ws-top-mark').onclick = () => { toggleMark(w.id); save(); renderWorkspace(); };
  $('ws-top-list').onclick = () => openAddListModal(w.id);
  root.querySelectorAll('[data-wstab]').forEach(b => b.onclick = () => { wsTab = b.dataset.wstab; renderWorkspace(); });
  root.querySelectorAll('[data-ws-q]').forEach(b => b.onclick = () => { wsQuizPicked = +b.dataset.wsQ; renderWorkspace(); });
  const expBtn = $('ws-explain-btn'); if (expBtn) expBtn.onclick = () => { wsShowExplain = !wsShowExplain; renderWorkspace(); };
  const cpEd = $('ws-copy-ed'); if (cpEd) cpEd.onclick = () => copyText(w.cppSolution);
  const cpCd = $('ws-copy-code'); if (cpCd) cpCd.onclick = () => copyText($('ws-code-editor').value);
  const rsCd = $('ws-reset-code'); if (rsCd) rsCd.onclick = () => { delete prefs.codeDrafts[w.id]; savePrefs(); renderWorkspace(); toast('Template reset'); };
  const ed = $('ws-code-editor'); if (ed) ed.oninput = () => { prefs.codeDrafts[w.id] = ed.value; savePrefs(); };
  const ss = $('ws-sub-solve'); if (ss) ss.onclick = () => { setSolved(w.id, !sv); save(); renderWorkspace(); };
  root.querySelectorAll('[data-ws-grade]').forEach(b => b.onclick = () => { if (!solved(w.id)) setSolved(w.id, true); review(w.id, b.dataset.wsGrade); save(); renderWorkspace(); toast('Spaced review scheduled ✓'); });
  const cf = $('ws-conf'); if (cf) cf.onchange = e => { const obj = st(w.id); if (e.target.value === '') delete obj.c; else obj.c = +e.target.value; cleanup(w.id); save(); };
  root.querySelectorAll('[data-ws-mist]').forEach(c => c.onchange = () => { const obj = st(w.id); obj.e = (obj.e || 0) ^ (1 << +c.dataset.wsMist); if (!obj.e) delete obj.e; cleanup(w.id); save(); });
  const nt = $('ws-note'); if (nt) nt.oninput = e => { const obj = st(w.id), v = e.target.value.trim(); if (v) obj.t = v; else delete obj.t; cleanup(w.id); save(); };
}

/* ================= POTD VIEW (/potd) ================= */
function renderPOTD() {
  const root = $('view-potd');
  const todayRow = getPotdRow(0);
  const s = computeLocalStats();
  const isDone = solved(todayRow[1]);
  const per = 20, totalArchive = 100, pages = Math.ceil(totalArchive / per);
  const archive = Array.from({ length: per }, (_, i) => {
    const ago = (potdPage - 1) * per + i;
    const row = getPotdRow(ago);
    const d = new Date(Date.now() - ago * DAY);
    return { row, dateStr: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }), ago };
  });

  root.innerHTML = `
    <div class="potd-hero">
      <div>
        <div class="hero-kicker">PROBLEM OF THE DAY</div>
        <h2 style="margin:0 0 6px;font-size:22px;">${esc(todayRow[2])}</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">
          <span class="diff-pill ${todayRow[4]}">${diffLabel(todayRow[4])}</span>
          <span class="topic-pill">${esc(TOPIC_OF[todayRow[1]])}</span>
          <span class="cx">Acceptance: 64.2% · Streak: 🔥 ${s.current_streak}d</span>
        </div>
        <button class="btn primary" id="potd-solve-btn">${isDone ? '✓ Solved Today — Review Workspace' : '⚡ Solve POTD in C++ STL →'}</button>
      </div>
      <div style="text-align:right;">
        <div class="cx">Next challenge in</div>
        <div class="potd-clock" id="potd-countdown">00:00:00</div>
      </div>
    </div>

    <div class="card">
      <div class="card-head">
        <div><h3 class="card-title">📅 POTD Archive</h3><div class="card-sub">Past daily challenges (20 per page)</div></div>
        <span class="cx">Page ${potdPage} of ${pages}</span>
      </div>
      <div class="tuf-table-wrap">
        <table class="tuf-table">
          <thead><tr><th>Problem</th><th>Difficulty</th><th>Topic</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>${archive.map(item => `
            <tr data-open-ws="${item.row[1]}">
              <td><b>${esc(item.row[2])}</b>${item.ago === 0 ? '<span class="potd-tag">TODAY</span>' : ''}</td>
              <td><span class="diff-pill ${item.row[4]}">${diffLabel(item.row[4])}</span></td>
              <td><span class="topic-pill">${esc(TOPIC_OF[item.row[1]])}</span></td>
              <td class="cx">${esc(item.dateStr)}</td>
              <td>${solved(item.row[1]) ? '<span class="badge ok">Solved</span>' : '<span class="badge">Pending</span>'}</td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
      <div class="tuf-pagination">
        <span>Showing ${(potdPage - 1) * per + 1}–${potdPage * per} of ${totalArchive}</span>
        <div class="pg-btns">${Array.from({ length: pages }, (_, i) => `<button class="pg-btn ${potdPage === i + 1 ? 'active' : ''}" data-pp="${i + 1}">${i + 1}</button>`).join('')}</div>
      </div>
    </div>`;

  $('potd-solve-btn').onclick = () => openWorkspace(todayRow[1]);
  root.querySelectorAll('[data-open-ws]').forEach(tr => tr.onclick = () => openWorkspace(tr.dataset.openWs));
  root.querySelectorAll('[data-pp]').forEach(b => b.onclick = () => { potdPage = +b.dataset.pp; renderPOTD(); });

  clearInterval(potdTickIv);
  const updateClock = () => {
    const el = $('potd-countdown'); if (!el) return;
    const now = new Date();
    const mid = new Date(now); mid.setHours(24, 0, 0, 0);
    const diff = Math.max(0, Math.floor((mid - now) / 1000));
    el.textContent = `${String(Math.floor(diff / 3600)).padStart(2, '0')}:${String(Math.floor((diff % 3600) / 60)).padStart(2, '0')}:${String(diff % 60).padStart(2, '0')}`;
  };
  updateClock();
  potdTickIv = setInterval(updateClock, 1000);
}

/* ================= PREPHUB (Sheets, Roadmaps & All 6 Subjects!) ================= */
function renderPrephub() {
  const root = $('view-prephub');
  const sheets = [
    { key: 'a2z', title: "A2Z Complete DSA Sheet", desc: "Full 619-problem C++17 + STL curriculum from basics to advanced graphs & DP.", badge: "619 Qs" },
    { key: 'p180', title: "Master Patterns 180", desc: "High-signal FAQ & pattern sheet covering every interview archetype.", badge: "180 Qs" },
    { key: 'p150', title: "Top 150 Interview Sheet", desc: "Crisp 150-problem roadmap for product-based company interviews.", badge: "150 Qs" },
    { key: 'q75', title: "Quick 75 Revision", desc: "Fast last-minute revision sheet before final interview loops.", badge: "75 Qs" },
    { key: 'b75', title: "Blind 75 Classic", desc: "The timeless 75 must-know core interview questions in C++ STL.", badge: "75 Qs" },
  ];
  const subjects = [
    { file: "DBMS.html", name: "SQL & DBMS", desc: "SQL practice, normalization, transactions, indexing, ACID & interview prep." },
    { file: "Aptitude.html", name: "Aptitude Hub", desc: "Quantitative, Logical Reasoning & Verbal prep for placement OAs." },
    { file: "Operating System.html", name: "Operating System", desc: "Processes, threads, scheduling, deadlocks, memory, paging & tests." },
    { file: "Computer Network.html", name: "Computer Networks", desc: "OSI/TCP-IP, HTTP, DNS, subnetting, routing & scenario questions." },
    { file: "OOPs.html", name: "OOPs & LLD", desc: "Object-oriented design principles, SOLID, patterns & LLD prompts." },
    { file: "deep_learning.html", name: "Deep Learning, RAG & GenAI", desc: "Neural nets, transformers, embeddings, RAG & GenAI fundamentals." },
  ];
  root.innerHTML = `
    <h1 class="page-h1">🗺️ Prephub — Sheets &amp; Core CS</h1>
    <p class="page-desc">Every sheet, topic roadmap, company list, and Core CS subject in one unified workspace.</p>
    <h3 class="lib-group">DSA Curated Sheets (C++17 + STL)</h3>
    <div class="sheet-grid">
      ${sheets.map(sh => `<div class="sheet-card">
        <h4>${esc(sh.title)} <span class="badge ok">${sh.badge}</span></h4>
        <p>${esc(sh.desc)}</p>
        <div style="display:flex;gap:7px;">
          <button class="btn primary sm" data-sheet="${sh.key}">Open Sheet →</button>
          <button class="btn sm" data-sheet-zen="${sh.key}">🧘 Zen Mode</button>
        </div>
      </div>`).join('')}
    </div>

    <h3 class="lib-group">Connected Subjects (All Unified Theme)</h3>
    <div class="sheet-grid">
      ${subjects.map(sb => `<div class="sheet-card">
        <h4>${esc(sb.name)} <span class="badge ok">Ready</span></h4>
        <p>${esc(sb.desc)}</p>
        <button class="btn soft sm" data-open-subj="${esc(sb.file)}" data-subj-name="${esc(sb.name)}">Launch Subject →</button>
      </div>`).join('')}
    </div>

    <h3 class="lib-group">Topic-Wise Sheets (${TOPICS.length} Topics)</h3>
    <div class="topic-mini-grid">
      ${TOPICS.map(t => {
        const sv = t.rows.filter(r => solved(r[1])).length;
        return `<div class="topic-mini" style="cursor:pointer;" data-jump-topic="${esc(t.name)}">
          <div class="topic-mini-top"><b>${esc(t.name)}</b><span style="color:var(--accent-2);font-weight:700;">${sv}/${t.rows.length}</span></div>
          <div class="bar sm"><div class="bar-fill" style="width:${Math.round(sv / Math.max(1, t.rows.length) * 100)}%"></div></div>
        </div>`;
      }).join('')}
    </div>`;

  root.querySelectorAll('[data-sheet]').forEach(b => b.onclick = () => { pState.sheet = b.dataset.sheet; pState.company = ''; pState.topic = 'All'; pState.page = 1; showView('problems'); });
  root.querySelectorAll('[data-sheet-zen]').forEach(b => b.onclick = () => { pState.sheet = b.dataset.sheetZen; pState.page = 1; document.body.classList.add('zen-mode'); showView('problems'); });
  root.querySelectorAll('[data-open-subj]').forEach(b => b.onclick = () => { activeSubjectFile = b.dataset.openSubj; activeSubjectName = b.dataset.subjName; showView('subject'); });
  root.querySelectorAll('[data-jump-topic]').forEach(el => el.onclick = () => { pState.topic = el.dataset.jumpTopic; pState.sheet = 'all'; pState.page = 1; showView('problems'); });
}

/* ================= PLANLY (Personalized Study Roadmap Generator) ================= */
function renderPlanly() {
  const root = $('view-planly');
  const pl = prefs.planly;
  const subOpts = ['DSA', 'DBMS', 'OS', 'CN', 'OOPs', 'Aptitude', 'Deep Learning'];
  const weeks = [];
  const dsaTopics = TOPICS.map(t => t.name);
  const perWeekTopics = Math.max(1, Math.ceil(dsaTopics.length / pl.weeks));
  for (let w = 0; w < pl.weeks; w++) {
    const slice = dsaTopics.slice(w * perWeekTopics, (w + 1) * perWeekTopics);
    const tasks = [];
    if (pl.subjects.includes('DSA') && slice.length) tasks.push({ id: `w${w}-dsa`, label: `DSA Sprint: ${slice.slice(0, 2).join(' + ')} (solve ${Math.max(4, Math.round(pl.hoursPerWeek * 0.6))} C++ problems)` });
    const otherSub = pl.subjects.filter(x => x !== 'DSA');
    if (otherSub.length) {
      const sub = otherSub[w % otherSub.length];
      tasks.push({ id: `w${w}-cs`, label: `${sub}: Complete 1 core module & revision flashcards` });
    }
    tasks.push({ id: `w${w}-rev`, label: `Sunday Revision: Clear Due spaced reviews + 1 timed Mock/OA test` });
    weeks.push({ week: w + 1, tasks });
  }
  const doneSet = new Set(pl.done || []);
  const totTasks = weeks.reduce((s, w) => s + w.tasks.length, 0);
  const doneTasks = weeks.reduce((s, w) => s + w.tasks.filter(t => doneSet.has(t.id)).length, 0);

  root.innerHTML = `
    <h1 class="page-h1">🧭 Planly — Roadmap Generator</h1>
    <p class="page-desc">Generate personalized study sprints around your weekly availability &amp; target subjects. Progress saves automatically to your account.</p>
    <div class="iv-form">
      <label>Duration (weeks)<input id="pl-weeks" type="number" min="2" max="52" value="${pl.weeks}"></label>
      <label>Hours / week<input id="pl-hours" type="number" min="2" max="60" value="${pl.hoursPerWeek}"></label>
      <label>Level<select id="pl-level"><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
      <button class="btn primary" id="pl-apply">Regenerate Plan</button>
      <div style="margin-left:auto;font-size:12.5px;"><b>${doneTasks}/${totTasks}</b> tasks done (${Math.round(doneTasks / Math.max(1, totTasks) * 100)}%)</div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
      ${subOpts.map(s => `<label class="comp-chip ${pl.subjects.includes(s) ? 'active' : ''}" style="cursor:pointer;"><input type="checkbox" data-pl-sub="${s}" ${pl.subjects.includes(s) ? 'checked' : ''} style="margin:0;"> ${s}</label>`).join('')}
    </div>
    <div class="sheet-grid">
      ${weeks.map(w => `<div class="sheet-card">
        <h4>Week ${w.week} <span class="badge">${w.tasks.filter(t => doneSet.has(t.id)).length}/${w.tasks.length}</span></h4>
        ${w.tasks.map(t => `<label class="opt-chk" style="align-items:flex-start;color:var(--text-2);font-size:12px;"><input type="checkbox" data-pl-task="${t.id}" ${doneSet.has(t.id) ? 'checked' : ''}> <span style="${doneSet.has(t.id) ? 'text-decoration:line-through;opacity:.6;' : ''}">${esc(t.label)}</span></label>`).join('')}
      </div>`).join('')}
    </div>`;
  $('pl-level').value = pl.level;
  $('pl-apply').onclick = () => {
    pl.weeks = Math.max(2, Math.min(52, +$('pl-weeks').value || 8));
    pl.hoursPerWeek = Math.max(2, Math.min(60, +$('pl-hours').value || 14));
    pl.level = $('pl-level').value;
    pl.subjects = [...root.querySelectorAll('[data-pl-sub]:checked')].map(c => c.dataset.plSub);
    if (!pl.subjects.length) pl.subjects = ['DSA'];
    savePrefs(); renderPlanly(); toast('Planly roadmap updated ✓');
  };
  root.querySelectorAll('[data-pl-task]').forEach(c => c.onchange = () => {
    const id = c.dataset.plTask;
    const set = new Set(pl.done || []);
    if (c.checked) set.add(id); else set.delete(id);
    pl.done = [...set]; savePrefs(); renderPlanly();
  });
}

/* ================= CUSTOM LISTS ================= */
function renderLists() {
  const root = $('view-lists');
  const lists = prefs.lists || [];
  root.innerHTML = `
    <h1 class="page-h1">📋 Custom Lists</h1>
    <p class="page-desc">Build unlimited personalized DSA lists for weak topics, target companies, or last-minute revision — cloud synced to your account.</p>
    <div class="card" style="margin-bottom:14px;">
      <div class="form-row">
        <input id="new-list-name" class="admin-input" placeholder="List name (e.g. Google Final Prep)">
        <div style="display:flex;gap:8px;">
          <input id="new-list-desc" class="admin-input" placeholder="Optional note">
          <button class="btn primary" id="create-list-btn">＋ Create</button>
        </div>
      </div>
    </div>
    ${lists.length ? `<div class="sheet-grid">${lists.map(l => {
      const sv = (l.ids || []).filter(id => solved(id)).length;
      return `<div class="sheet-card">
        <h4>${esc(l.name)} <span class="badge">${sv}/${(l.ids || []).length}</span></h4>
        <p>${esc(l.desc || 'Custom practice & revision list')}</p>
        <div style="display:flex;gap:7px;">
          <button class="btn primary sm" data-open-list="${esc(l.id)}">Open List →</button>
          <button class="btn danger sm" data-del-list="${esc(l.id)}">Delete</button>
        </div>
      </div>`;
    }).join('')}</div>` : `<div class="empty-msg card">No custom lists yet. Create one above, then click <b>＋</b> on any problem to save it!</div>`}`;
  $('create-list-btn').onclick = () => {
    const name = $('new-list-name').value.trim();
    if (!name) return toast('Enter a list name');
    prefs.lists.push({ id: 'l_' + Date.now(), name, desc: $('new-list-desc').value.trim(), ids: [] });
    savePrefs(); renderLists(); toast(`Created list "${name}" ✓`);
  };
  root.querySelectorAll('[data-open-list]').forEach(b => b.onclick = () => { pState.sheet = 'list:' + b.dataset.openList; pState.company = ''; pState.topic = 'All'; pState.page = 1; showView('problems'); });
  root.querySelectorAll('[data-del-list]').forEach(b => b.onclick = () => {
    if (!confirm('Delete this custom list?')) return;
    prefs.lists = prefs.lists.filter(x => x.id !== b.dataset.delList); savePrefs(); renderLists();
  });
}

function openAddListModal(probId) {
  const r = ROW[probId]; if (!r) return;
  $('add-list-prob-name').textContent = r[2];
  const lists = prefs.lists || [];
  $('add-list-body').innerHTML = `
    ${lists.length ? lists.map(l => {
      const has = (l.ids || []).includes(probId);
      return `<label class="opt-chk" style="display:flex;padding:8px 10px;background:var(--card-2);border:1px solid var(--border);border-radius:8px;margin-bottom:6px;color:var(--text);">
        <input type="checkbox" data-al-id="${esc(l.id)}" ${has ? 'checked' : ''}> ${esc(l.name)} <span class="cx" style="margin-left:auto;">${l.ids.length} Qs</span>
      </label>`;
    }).join('') : '<p class="cx">No lists yet — create your first one below!</p>'}
    <div style="display:flex;gap:8px;margin-top:10px;">
      <input id="al-quick-name" class="admin-input" placeholder="Quick create new list...">
      <button class="btn primary sm" id="al-quick-btn">＋ Add</button>
    </div>`;
  openModal('add-list-modal');
  $('add-list-body').querySelectorAll('[data-al-id]').forEach(c => c.onchange = () => {
    const l = prefs.lists.find(x => x.id === c.dataset.alId); if (!l) return;
    if (c.checked) { if (!l.ids.includes(probId)) l.ids.push(probId); }
    else l.ids = l.ids.filter(id => id !== probId);
    savePrefs(); toast(c.checked ? `Added to ${l.name}` : `Removed from ${l.name}`);
  });
  $('al-quick-btn').onclick = () => {
    const nm = $('al-quick-name').value.trim(); if (!nm) return;
    prefs.lists.push({ id: 'l_' + Date.now(), name: nm, desc: '', ids: [probId] });
    savePrefs(); openAddListModal(probId); toast(`Created "${nm}" & saved ✓`);
  };
}

/* ================= FREE AI STUDY MENTOR (No Credits, Unlimited!) ================= */
function renderMentor() {
  const root = $('view-mentor');
  const s = computeLocalStats();
  const nextRecs = ALL_ROWS.filter(r => !solved(r[1]) && M(r).r === 1).slice(0, 4);
  root.innerHTML = `
    <h1 class="page-h1">✨ AI Study Mentor (C++17 + STL)</h1>
    <p class="page-desc">Instant pattern detector, next-problem coach &amp; C++ STL reference — unlimited access.</p>
    <div class="dash-grid">
      <div class="card">
        <div class="card-head"><h3 class="card-title">🤖 Ask Pattern / Complexity Advisor</h3></div>
        <div style="display:flex;gap:8px;margin-bottom:10px;">
          <input id="ai-q" class="admin-input" placeholder="Paste problem keywords (e.g. 'subarray sum negative', 'shortest path weights', 'k largest')...">
          <button class="btn primary" id="ai-ask">Analyze</button>
        </div>
        <div id="ai-out" class="qexp">Try asking about: <i>subarray sum, cycle in linked list, merge intervals, rotten oranges, top k frequent, palindrome dp, trie prefix</i>.</div>
        <h4 style="margin:14px 0 8px;">🎯 Recommended Next Problems For You</h4>
        <div class="topic-mini-grid">
          ${nextRecs.map(r => `<div class="topic-mini" style="cursor:pointer;" data-open-ws="${r[1]}"><b>${esc(r[2])}</b><div class="cx" style="margin-top:3px;">${diffLabel(r[4])} · ${esc(M(r).t[0] || '')}</div></div>`).join('')}
        </div>
      </div>
      <div class="card">
        <div class="card-head"><h3 class="card-title">⚡ C++17 + STL Quick Cheat-Sheet</h3></div>
        ${CPP_STL_CHEATSHEET.map(c => `<div style="margin-bottom:9px;"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600;margin-bottom:2px;"><span>${esc(c.name)}</span><button class="btn sm" data-copy-stl="${esc(c.code)}">Copy</button></div><pre class="cpp-pre" style="margin:0;padding:8px 10px;font-size:11.5px;">${esc(c.code)}</pre></div>`).join('')}
      </div>
    </div>`;
  root.querySelectorAll('[data-open-ws]').forEach(el => el.onclick = () => openWorkspace(el.dataset.openWs));
  root.querySelectorAll('[data-copy-stl]').forEach(b => b.onclick = () => copyText(b.dataset.copyStl, 'Snippet copied ✓'));
  const runAI = () => {
    const q = $('ai-q').value.trim().toLowerCase();
    if (!q) return;
    const match = PATTERNS.find(p => (p[0] + ' ' + p[2]).toLowerCase().split(/\W+/).some(w => w.length > 3 && q.includes(w)));
    if (match) {
      $('ai-out').innerHTML = `<b>Detected Pattern: ${esc(match[0])}</b> <span class="badge ok">${esc(match[3])} time · ${esc(match[4])} space</span><div style="margin-top:5px;">${esc(match[2])}</div>${match[5] ? `<pre class="cpp-pre">${esc(match[5])}</pre>` : ''}`;
    } else {
      $('ai-out').innerHTML = `<b>General Strategy:</b> Restate constraints (if n ≤ 20 → Backtracking/Bitmask; n ≤ 10⁴ → O(n²) or O(n log n); n ≤ 10⁵ → O(n) / O(n log n)). Check <code>unordered_map</code>, <code>Two Pointers</code>, <code>Binary Search</code>, or <code>DP</code>.`;
    }
  };
  $('ai-ask').onclick = runAI;
  $('ai-q').onkeydown = e => { if (e.key === 'Enter') runAI(); };
}

/* ================= DASHBOARD ================= */
function buildHeatmapHTML(actMap, numWeeks = 14) {
  const cells = [], totalDays = numWeeks * 7;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(today.getTime() - (totalDays - 1) * DAY);
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start.getTime() + i * DAY), k = dayKey(d.getTime()), c = actMap[k] || 0;
    const lv = c === 0 ? '' : c === 1 ? 'l1' : c <= 3 ? 'l2' : c <= 5 ? 'l3' : 'l4';
    cells.push(`<div class="hm-cell ${lv}" title="${k}: ${c}"></div>`);
  }
  return `<div class="heatmap-wrap"><div class="heatmap">${cells.join('')}</div></div>
    <div class="hm-legend"><span>Less</span><span class="hm-cell"></span><span class="hm-cell l1"></span><span class="hm-cell l2"></span><span class="hm-cell l3"></span><span class="hm-cell l4"></span><span>More</span></div>`;
}

async function renderDashboard() {
  const root = $('view-dashboard');
  const s = computeLocalStats();
  const pct = TOTAL_PROBLEMS ? Math.round(s.solved_count / TOTAL_PROBLEMS * 100) : 0;
  const circ = 2 * Math.PI * 35, dashOff = circ - (circ * pct / 100);
  const goal = (currentUser && currentUser.daily_goal) || 3;
  const greet = currentUser ? currentUser.name.split(' ')[0] : 'Coder';

  root.innerHTML = `
    <div class="hero-banner">
      <div>
        <div class="hero-kicker">✨ LEVEL ${s.level} · ${s.xp.toLocaleString()} XP</div>
        <h1 class="hero-title">Welcome back, ${esc(greet)}!</h1>
        <p class="hero-desc">Master C++17 + STL DSA (619 problems), SQL/DBMS, Aptitude, OS, CN, OOPs &amp; Deep Learning in one unified hub.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn primary" id="d-go-dsa">⚡ Open DSA Practice</button>
          <button class="btn" id="d-go-potd">📅 Solve POTD</button>
          <button class="btn" id="d-go-lb">🏆 Global Leaderboard</button>
        </div>
      </div>
      <div class="hero-ring-wrap">
        <div class="ring-box"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="35" fill="none" stroke="var(--chip)" stroke-width="7"/><circle cx="42" cy="42" r="35" fill="none" stroke="var(--accent)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOff.toFixed(1)}"/></svg><div class="ring-label"><b>${pct}%</b><span>${s.solved_count}/${TOTAL_PROBLEMS}</span></div></div>
        <div style="display:flex;flex-direction:column;gap:4px;font-size:12px;">
          <div><span style="color:var(--basic)">●</span> Basic: <b>${s.easy_count}</b>/${s.total_easy}</div>
          <div><span style="color:var(--core)">●</span> Core: <b>${s.medium_count}</b>/${s.total_med}</div>
          <div><span style="color:var(--pro)">●</span> Pro: <b>${s.hard_count}</b>/${s.total_hard}</div>
          <div class="cx">Today: ${s.today_solved}/${goal}</div>
        </div>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card"><div class="kpi-top"><span>Global Rank</span><span>🏆</span></div><div class="kpi-val">${currentUser && currentUser.rank ? '#' + currentUser.rank : '—'}</div><div class="kpi-foot">${currentUser && currentUser.total_ranked ? 'of ' + currentUser.total_ranked + ' users' : 'Sign in to rank'}</div></div>
      <div class="kpi-card"><div class="kpi-top"><span>Solved</span><span>✅</span></div><div class="kpi-val">${s.solved_count}</div><div class="kpi-foot">${s.mastered_count} mastered</div></div>
      <div class="kpi-card"><div class="kpi-top"><span>Streak</span><span>🔥</span></div><div class="kpi-val">${s.current_streak}d</div><div class="kpi-foot">Best: ${s.longest_streak}d</div></div>
      <div class="kpi-card"><div class="kpi-top"><span>Due Reviews</span><span>🔄</span></div><div class="kpi-val">${s.due_count}</div><div class="kpi-foot">${s.marked_count} bookmarked</div></div>
      <div class="kpi-card"><div class="kpi-top"><span>Custom Lists</span><span>📋</span></div><div class="kpi-val">${(prefs.lists || []).length}</div><div class="kpi-foot">Cloud synced</div></div>
    </div>

    <div class="dash-grid">
      <div class="card">
        <div class="card-head"><h3 class="card-title">🏆 Top Ranked Students</h3><button class="btn sm" id="d-lb-more">View All →</button></div>
        <div id="dash-lb-slot"><div class="cx">Loading leaderboard…</div></div>
      </div>
      <div class="card">
        <div class="card-head"><h3 class="card-title">📅 Activity Heatmap</h3></div>
        ${buildHeatmapHTML(s.activity_days, 14)}
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h3 class="card-title">🏅 Badges (${ALL_BADGE_DEFS.filter(b => b.check(s)).length}/${ALL_BADGE_DEFS.length})</h3></div>
      <div class="badges-grid">${ALL_BADGE_DEFS.map(b => `<div class="badge-tile ${b.check(s) ? '' : 'locked'}"><span class="b-ico">${b.icon}</span><div><b>${esc(b.name)}</b><span>${esc(b.desc)}</span></div></div>`).join('')}</div>
    </div>`;

  $('d-go-dsa').onclick = () => showView('problems');
  $('d-go-potd').onclick = () => showView('potd');
  $('d-go-lb').onclick = () => showView('leaderboard');
  $('d-lb-more').onclick = () => showView('leaderboard');

  if (!serverOnline) { $('dash-lb-slot').innerHTML = '<div class="cx">Run server.py for live rankings.</div>'; return; }
  try {
    const data = await api('/api/leaderboard?sort=xp');
    const top = data.entries.slice(0, 6);
    $('dash-lb-slot').innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Rank</th><th>Student</th><th>Solved</th><th>Streak</th><th style="text-align:right;">XP</th></tr></thead><tbody>${top.map(u => `<tr class="clickable ${u.is_me ? 'is-me' : ''}" data-pub-id="${u.id}"><td><span class="rank-badge r${u.rank <= 3 ? u.rank : ''}">#${u.rank}</span></td><td><div class="u-cell"><span class="avatar" style="background:${avatarBg(u.name)}">${esc(initials(u.name))}</span><div><div class="u-cell-name">${esc(u.name)} ${u.is_me ? '<span class="mini-tag you">YOU</span>' : ''}</div><div class="u-cell-sub">${esc(u.college || u.target_company || 'Learner')}</div></div></div></td><td>${u.solved_count}</td><td>🔥 ${u.current_streak}d</td><td style="text-align:right;"><b style="color:var(--accent-2);">${u.xp.toLocaleString()}</b></td></tr>`).join('')}</tbody></table></div>`;
    $('dash-lb-slot').querySelectorAll('[data-pub-id]').forEach(tr => tr.onclick = () => openPublicProfile(+tr.dataset.pubId));
  } catch (e) { $('dash-lb-slot').innerHTML = `<div class="cx">${esc(e.message)}</div>`; }
}

/* ================= LEADERBOARD, PUBLIC CARD & ADMIN ================= */
async function renderLeaderboard() {
  const root = $('view-leaderboard');
  if (!serverOnline) { root.innerHTML = `<div class="card"><h3 class="card-title">🏆 Global Leaderboard</h3><p class="cx">Run <code>python3 server.py</code> to enable live multi-user rankings.</p></div>`; return; }
  root.innerHTML = `<div id="lb-my-rank"></div><div id="lb-podium"></div><div class="card"><div class="card-head"><div><h3 class="card-title">Global Rankings</h3><div class="card-sub">Basic +10 · Core +25 · Pro +50 · Mastered +15 · Quiz +2 · OA up to +100 · Streak +5/d</div></div><div style="display:flex;gap:7px;flex-wrap:wrap;"><input id="lb-search" class="admin-input" style="width:180px;" placeholder="Search student..." value="${esc(lbSearch)}"><select id="lb-sort"><option value="xp">XP Score</option><option value="solved">Solved</option><option value="hard">Pro Solved</option><option value="streak">Streak</option><option value="oa">OA Best</option></select></div></div><div id="lb-tbl"><div class="cx">Loading…</div></div></div>`;
  $('lb-sort').value = lbSort;
  $('lb-sort').onchange = e => { lbSort = e.target.value; loadLeaderboard(); };
  $('lb-search').oninput = e => { lbSearch = e.target.value.trim(); loadLeaderboard(); };
  loadLeaderboard();
}
async function loadLeaderboard() {
  const data = await api('/api/leaderboard?' + new URLSearchParams({ sort: lbSort, q: lbSearch }).toString());
  const mr = $('lb-my-rank');
  if (mr) mr.innerHTML = currentUser && data.my_rank ? `<div class="my-rank-bar"><div>Your rank: <b style="color:var(--accent-2);font-size:15px;">#${data.my_rank}</b> of ${data.total_users} students</div><span class="badge ok">${computeLocalStats().xp.toLocaleString()} XP</span></div>` : (!currentUser ? `<div class="my-rank-bar"><div>Sign in with email to join the leaderboard!</div><button class="btn primary sm" id="lb-join">Sign In / Join</button></div>` : '');
  const j = $('lb-join'); if (j) j.onclick = () => openAuthModal('register');
  const pod = $('lb-podium');
  if (pod) {
    if (!lbSearch && data.entries.length >= 2) {
      const m = ['🥇', '🥈', '🥉'];
      pod.innerHTML = `<div class="podium">${data.entries.slice(0, 3).map((u, i) => `<div class="podium-card p${i + 1}" data-pub-id="${u.id}"><div style="font-size:22px;">${m[i]}</div><div class="avatar ${i === 0 ? 'xl' : 'lg'}" style="background:${avatarBg(u.name)}">${esc(initials(u.name))}</div><div class="podium-name">${esc(u.name)}</div><div class="podium-meta">${esc(u.college || u.target_company || 'DSA Learner')}</div><div class="podium-xp">${u.xp.toLocaleString()} XP</div><div class="podium-solved">${u.solved_count} solved · 🔥 ${u.current_streak}d</div></div>`).join('')}</div>`;
      pod.querySelectorAll('[data-pub-id]').forEach(c => c.onclick = () => openPublicProfile(+c.dataset.pubId));
    } else pod.innerHTML = '';
  }
  const tbl = $('lb-tbl');
  if (tbl) {
    tbl.innerHTML = data.entries.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Rank</th><th>Student</th><th>Level</th><th>Solved</th><th>B / C / P</th><th>Streak</th><th style="text-align:right;">XP</th></tr></thead><tbody>${data.entries.map(u => `<tr class="clickable ${u.is_me ? 'is-me' : ''}" data-pub-id="${u.id}"><td><span class="rank-badge r${u.rank <= 3 ? u.rank : ''}">#${u.rank}</span></td><td><div class="u-cell"><span class="avatar" style="background:${avatarBg(u.name)}">${esc(initials(u.name))}</span><div><div class="u-cell-name">${esc(u.name)} ${u.is_me ? '<span class="mini-tag you">YOU</span>' : ''} ${u.role === 'admin' ? '<span class="mini-tag admin">ADMIN</span>' : ''} ${u.is_demo ? '<span class="mini-tag demo">DEMO</span>' : ''}</div><div class="u-cell-sub">${esc(u.college || u.target_company || '')}</div></div></div></td><td>Lv.${u.level}</td><td><b>${u.solved_count}</b>/${TOTAL_PROBLEMS}</td><td><span class="diff-pills"><span class="dp e">${u.easy_count}</span><span class="dp m">${u.medium_count}</span><span class="dp h">${u.hard_count}</span></span></td><td>🔥 ${u.current_streak}d</td><td style="text-align:right;"><b style="color:var(--accent-2);">${u.xp.toLocaleString()}</b></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty-msg">No matching users.</div>';
    tbl.querySelectorAll('[data-pub-id]').forEach(tr => tr.onclick = () => openPublicProfile(+tr.dataset.pubId));
  }
}

async function openPublicProfile(uid) {
  openModal('public-user-modal'); $('pub-body').innerHTML = '<div class="cx">Loading…</div>';
  try {
    const { profile: u } = await api(`/api/users/${uid}/public`);
    $('pub-avatar').textContent = initials(u.name); $('pub-avatar').style.background = avatarBg(u.name);
    $('pub-name').textContent = u.name;
    $('pub-meta').textContent = [`Rank #${u.rank || '—'}`, `Lv.${u.level}`, u.college, u.target_company].filter(Boolean).join(' · ');
    $('pub-body').innerHTML = `<div class="kpi-grid"><div class="kpi-card"><div class="kpi-top"><span>XP</span><span>⚡</span></div><div class="kpi-val">${u.xp.toLocaleString()}</div></div><div class="kpi-card"><div class="kpi-top"><span>Solved</span><span>✅</span></div><div class="kpi-val">${u.solved_count}/${TOTAL_PROBLEMS}</div></div><div class="kpi-card"><div class="kpi-top"><span>Streak</span><span>🔥</span></div><div class="kpi-val">${u.current_streak}d</div></div><div class="kpi-card"><div class="kpi-top"><span>OA Best</span><span>🖥️</span></div><div class="kpi-val">${u.oa_best_pct ? u.oa_best_pct + '%' : '—'}</div></div></div>${buildHeatmapHTML(u.activity_days || {}, 12)}`;
  } catch (e) { $('pub-body').innerHTML = `<div class="form-error">${esc(e.message)}</div>`; }
}

async function renderAdmin() {
  const root = $('view-admin'); root.innerHTML = '<div class="cx">Loading Admin Console…</div>';
  try {
    const ov = await api('/api/admin/overview');
    root.innerHTML = `
      <div class="admin-hero">
        <div><h2>🛡️ Admin Console — ${esc(currentUser.name)}</h2><p>${esc(currentUser.email)} · Full access to all registered users, ranks &amp; reports</p></div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;">
          <a class="btn sm" href="/api/admin/export.csv" download="dsa-619-users-report.csv">⬇ Export CSV</a>
          <button class="btn sm" id="adm-seed">➕ Sample Students</button>
          ${ov.demo_users ? `<button class="btn danger sm" id="adm-clear">🗑 Clear ${ov.demo_users} Demo</button>` : ''}
        </div>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-top"><span>Total Users</span><span>👥</span></div><div class="kpi-val">${ov.total_users}</div><div class="kpi-foot">${ov.real_users} real · ${ov.demo_users} demo</div></div>
        <div class="kpi-card"><div class="kpi-top"><span>Active Today</span><span>🟢</span></div><div class="kpi-val">${ov.active_today}</div><div class="kpi-foot">${ov.active_7d} in 7 days</div></div>
        <div class="kpi-card"><div class="kpi-top"><span>Total Solves</span><span>✅</span></div><div class="kpi-val">${ov.total_solved.toLocaleString()}</div><div class="kpi-foot">Avg ${ov.avg_solved}/user</div></div>
        <div class="kpi-card"><div class="kpi-top"><span>Platform XP</span><span>⚡</span></div><div class="kpi-val">${ov.total_xp.toLocaleString()}</div></div>
      </div>
      <div class="card" style="margin-bottom:14px;">
        <div class="admin-form-grid" style="margin-bottom:8px;">
          <input id="adm-ann" class="admin-input" placeholder="Announcement shown to all students..." value="${esc(ov.announcement)}">
          <button class="btn primary" id="adm-ann-save">Save Banner</button>
        </div>
        <label class="opt-chk"><input type="checkbox" id="adm-show-adm" ${ov.show_admin_on_leaderboard ? 'checked' : ''}> Show Admin on public Leaderboard</label>
      </div>
      <div class="card">
        <div class="card-head"><h3 class="card-title">👥 All User Details &amp; Live Ranks</h3>
          <div style="display:flex;gap:7px;flex-wrap:wrap;"><input id="adm-search" class="admin-input" style="width:190px;" placeholder="Search name/email..." value="${esc(admSearch)}"><select id="adm-sort"><option value="rank">Rank</option><option value="solved">Solved</option><option value="hard">Pro Solved</option><option value="streak">Streak</option><option value="active">Last Active</option></select></div>
        </div>
        <div id="adm-users"></div>
      </div>`;
    $('adm-sort').value = admSort;
    $('adm-sort').onchange = e => { admSort = e.target.value; loadAdminUsers(); };
    $('adm-search').oninput = e => { admSearch = e.target.value.trim(); loadAdminUsers(); };
    $('adm-ann-save').onclick = async () => { const r = await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ announcement: $('adm-ann').value.trim() }) }); serverAnnouncement.announcement = r.announcement; updateChrome(); toast('Saved ✓'); };
    $('adm-show-adm').onchange = async e => { await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ show_admin_on_leaderboard: e.target.checked }) }); toast('Updated ✓'); };
    $('adm-seed').onclick = async () => { const r = await api('/api/admin/demo/seed', { method: 'POST', body: '{}' }); toast(`Added ${r.added} sample students`); renderAdmin(); };
    const clr = $('adm-clear'); if (clr) clr.onclick = async () => { await api('/api/admin/demo', { method: 'DELETE' }); renderAdmin(); };
    loadAdminUsers();
  } catch (e) { root.innerHTML = `<div class="form-error">${esc(e.message)}</div>`; }
}
async function loadAdminUsers() {
  const data = await api('/api/admin/users?' + new URLSearchParams({ sort: admSort, q: admSearch }).toString());
  const slot = $('adm-users'); if (!slot) return;
  slot.innerHTML = `<div class="table-wrap"><table class="data-table"><thead><tr><th>Rank</th><th>Name &amp; Email</th><th>College / Target</th><th>Solved</th><th>B/C/P</th><th>Streak</th><th>XP</th><th>Active</th></tr></thead><tbody>${data.users.map(u => `<tr class="clickable" data-au="${u.id}"><td><span class="rank-badge r${u.rank <= 3 ? u.rank : ''}">#${u.rank}</span></td><td><div class="u-cell"><span class="avatar" style="background:${avatarBg(u.name)}">${esc(initials(u.name))}</span><div><div class="u-cell-name">${esc(u.name)} ${u.role === 'admin' ? '<span class="mini-tag admin">ADMIN</span>' : ''} ${u.is_demo ? '<span class="mini-tag demo">DEMO</span>' : ''}</div><div class="u-cell-sub">${esc(u.email)}</div></div></div></td><td class="cx">${esc([u.college, u.target_company].filter(Boolean).join(' · ') || '—')}</td><td><b>${u.solved_count}</b>/${TOTAL_PROBLEMS}</td><td><span class="diff-pills"><span class="dp e">${u.easy_count}</span><span class="dp m">${u.medium_count}</span><span class="dp h">${u.hard_count}</span></span></td><td>🔥 ${u.current_streak}d</td><td><b style="color:var(--accent-2);">${u.xp.toLocaleString()}</b></td><td class="cx">${fmtTimeAgo(u.last_active_at)}</td></tr>`).join('')}</tbody></table></div>`;
  slot.querySelectorAll('[data-au]').forEach(tr => tr.onclick = () => openAdminUser(+tr.dataset.au));
}
async function openAdminUser(uid) {
  openModal('admin-user-modal'); $('adm-u-body').innerHTML = '<div class="cx">Loading…</div>';
  try {
    const { user: u } = await api(`/api/admin/users/${uid}`);
    $('adm-u-name').textContent = `${u.name} (Rank #${u.rank})`;
    $('adm-u-meta').textContent = `${u.email} · Joined ${fmt(u.created_at)}`;
    $('adm-u-body').innerHTML = `<div class="kpi-grid"><div class="kpi-card"><div class="kpi-top"><span>XP</span><span>⚡</span></div><div class="kpi-val">${u.stats.xp.toLocaleString()}</div></div><div class="kpi-card"><div class="kpi-top"><span>Solved</span><span>✅</span></div><div class="kpi-val">${u.stats.solved_count}/${TOTAL_PROBLEMS}</div></div><div class="kpi-card"><div class="kpi-top"><span>Streak</span><span>🔥</span></div><div class="kpi-val">${u.stats.current_streak}d</div></div><div class="kpi-card"><div class="kpi-top"><span>OA Best</span><span>🖥️</span></div><div class="kpi-val">${u.stats.oa_best_pct ? u.stats.oa_best_pct + '%' : '—'}</div></div></div>
      <div style="display:flex;gap:8px;margin-bottom:12px;"><input id="adm-rpw" type="password" class="admin-input" placeholder="Temporary password (min 6)"><button class="btn sm" id="adm-rpw-btn">Reset PW</button>${u.role !== 'admin' ? '<button class="btn danger sm" id="adm-del-btn">Delete</button>' : ''}</div>
      <div class="topic-mini-grid">${u.topics.filter(t => t.solved > 0).map(t => `<div class="topic-mini"><div class="topic-mini-top"><span>${esc(t.name)}</span><b>${t.solved}/${t.total}</b></div><div class="bar sm"><div class="bar-fill" style="width:${Math.round(t.solved / Math.max(1, t.total) * 100)}%"></div></div></div>`).join('') || '<div class="cx">No solved topics yet.</div>'}</div>`;
    $('adm-rpw-btn').onclick = async () => { await api(`/api/admin/users/${uid}/reset-password`, { method: 'POST', body: JSON.stringify({ new_password: $('adm-rpw').value }) }); toast('Password reset ✓'); };
    const db = $('adm-del-btn'); if (db) db.onclick = async () => { if (!confirm('Delete this user?')) return; await api(`/api/admin/users/${uid}`, { method: 'DELETE' }); closeModal('admin-user-modal'); renderAdmin(); };
  } catch (e) { $('adm-u-body').innerHTML = `<div class="form-error">${esc(e.message)}</div>`; }
}

/* ================= C++ STL Pattern Library, Quiz, Interview, OA, Insights ================= */
function patStats() {
  const s = {};
  TOPICS.forEach(t => t.rows.forEach(r => M(r).t.forEach(x => { const o = s[x] || (s[x] = { n: 0, sv: 0, cs: 0, cn: 0 }); o.n++; if (solved(r[1])) { o.sv++; const c = g(r[1]).c; if (c !== undefined) { o.cs += c; o.cn++; } } })));
  return s;
}
function renderLibrary() {
  const s = patStats(), root = $('view-library');
  let h = `<div class="intro">All reusable DSA patterns with clean <b>C++17 + STL</b> templates. Click “Practice” to filter matching problems.</div>`;
  GROUP_ORDER.forEach(gr => {
    const items = PATTERNS.filter(p => p[1] === gr); if (!items.length) return;
    h += `<h3 class="lib-group">${esc(gr)}</h3>`;
    items.forEach(p => {
      const o = s[p[0]] || { n: 0, sv: 0 };
      h += `<details class="lib-card"><summary><span>${esc(p[0])}</span><span class="lib-prog">${o.sv}/${o.n} solved</span></summary><div class="lib-body"><div><b>How to recognise:</b> ${esc(p[2])}</div><div class="cx">Time ${esc(p[3])} · Space ${esc(p[4])}</div>${p[5] ? `<pre class="cpp-pre">${esc(p[5])}</pre>` : ''}${o.n ? `<button class="btn primary sm" data-practice="${esc(p[0])}">Practice ${o.n} problems →</button>` : ''}</div></details>`;
    });
  });
  root.innerHTML = h;
  root.querySelectorAll('[data-practice]').forEach(b => b.onclick = () => { pState.pattern = b.dataset.practice; pState.sheet = 'all'; pState.page = 1; showView('problems'); });
}

let qz = null;
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function renderQuiz() {
  const root = $('view-quiz');
  if (!qz) qz = { order: shuffle(QUIZ.map((_, i) => i)), i: 0, score: 0, picked: null };
  const st_ = prefs.quiz || { right: 0, total: 0 }, acc = st_.total ? Math.round(st_.right / st_.total * 100) : 0;
  if (qz.i >= qz.order.length) {
    root.innerHTML = `<div class="quiz-card"><h3>Round complete 🎉</h3><p>Score: <b>${qz.score}/${qz.order.length}</b> · All-time accuracy: ${acc}%</p><button class="btn primary" id="qz-r">New Round</button></div>`;
    $('qz-r').onclick = () => { qz = null; renderQuiz(); }; return;
  }
  const q = QUIZ[qz.order[qz.i]];
  if (!qz.opts || qz.optsFor !== qz.i) { qz.opts = shuffle([q[1]].concat(q[2])); qz.optsFor = qz.i; qz.picked = null; }
  root.innerHTML = `<div class="intro">Pick the optimal technique (+2 XP per right answer). Accuracy: <b>${acc}%</b> (${st_.right}/${st_.total}).</div><div class="quiz-card"><div class="cx">Question ${qz.i + 1} of ${qz.order.length} · Score ${qz.score}</div><p class="qtext">${esc(q[0])}</p><div class="qopts">${qz.opts.map(o => `<button class="qopt ${qz.picked ? (o === q[1] ? 'right' : (o === qz.picked ? 'wrong' : '')) : ''}" data-o="${esc(o)}" ${qz.picked ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>${qz.picked ? `<div class="qexp"><b>${qz.picked === q[1] ? '✅ Correct!' : '❌ Answer: ' + esc(q[1])}</b> ${esc(q[3])}</div><button class="btn primary" id="qz-n">Next →</button>` : ''}</div>`;
  root.querySelectorAll('.qopt').forEach(b => b.onclick = () => { qz.picked = b.dataset.o; if (qz.picked === q[1]) qz.score++; prefs.quiz.total++; if (qz.picked === q[1]) prefs.quiz.right++; savePrefs(); renderQuiz(); });
  const nx = $('qz-n'); if (nx) nx.onclick = () => { qz.i++; renderQuiz(); };
}

let iv = null, ivTimer = 0, ivCfg = { kind: 'r1', tier: '12', unsolved: true, blind: true, mins: 45 };
const ROUNDS = { r1: ['Easy', 'Medium'], r2: ['Medium', 'Medium'], r3: ['Medium', 'Hard'], full: ['Easy', 'Medium', 'Medium', 'Medium', 'Medium', 'Hard'] };
function renderInterview() {
  const root = $('view-interview');
  let h = `<div class="intro">Simulate a real interview round in blind mode with a live countdown.</div><div class="iv-form"><label>Round<select id="iv-k"><option value="r1">Round 1 · Basic + Core</option><option value="r2">Round 2 · 2 × Core</option><option value="r3">Round 3 · Core + Pro</option><option value="full">Full loop · 6 Qs</option></select></label><label>Minutes<input id="iv-m" type="number" min="5" max="180" value="${ivCfg.mins}"></label><label class="chk"><input id="iv-b" type="checkbox" ${ivCfg.blind ? 'checked' : ''}> Blind mode</label><button class="btn primary" id="iv-s">🎲 Start Round</button></div>`;
  if (iv) {
    h += `<div style="display:flex;justify-content:space-between;margin-bottom:10px;"><b>⏱ <span id="iv-t"></span></b><button class="btn sm" id="iv-rv">${iv.revealed ? 'Hide patterns' : 'Reveal patterns'}</button></div>`;
    h += iv.rows.map((r, i) => `<div class="iv-card"><div style="display:flex;justify-content:space-between;align-items:center;"><div><b>#${i + 1} ${esc(r[2])}</b> <span class="diff-pill ${r[4]}">${diffLabel(r[4])}</span></div><button class="btn sm" data-open-ws="${r[1]}">Open C++ Workspace →</button></div>${(iv.revealed || !ivCfg.blind) ? `<div class="cx" style="margin-top:5px;">Patterns: ${M(r).t.join(', ')}</div>` : `<div class="cx" style="margin-top:5px;">Pattern hidden — verbalize brute → bottleneck → C++ STL optimal!</div>`}</div>`).join('');
  }
  root.innerHTML = h;
  $('iv-k').value = ivCfg.kind;
  $('iv-s').onclick = () => {
    ivCfg.kind = $('iv-k').value; ivCfg.mins = Math.max(5, +$('iv-m').value || 45); ivCfg.blind = $('iv-b').checked;
    const picked = [], used = new Set();
    ROUNDS[ivCfg.kind].forEach(d => { const pool = ALL_ROWS.filter(r => r[4] === d && !used.has(r[1]) && M(r).r <= 2); if (pool.length) { const x = pool[Math.floor(Math.random() * pool.length)]; used.add(x[1]); picked.push(x); } });
    iv = { rows: picked, revealed: false, end: Date.now() + ivCfg.mins * 60000 };
    clearInterval(ivTimer);
    ivTimer = setInterval(() => { const el = $('iv-t'); if (!el || !iv) return; const l = Math.max(0, Math.round((iv.end - Date.now()) / 1000)); el.textContent = `${String(Math.floor(l / 60)).padStart(2, '0')}:${String(l % 60).padStart(2, '0')}`; }, 1000);
    renderInterview();
  };
  const rv = $('iv-rv'); if (rv) rv.onclick = () => { iv.revealed = !iv.revealed; renderInterview(); };
  root.querySelectorAll('[data-open-ws]').forEach(b => b.onclick = () => openWorkspace(b.dataset.openWs));
}

function renderInsights() {
  const root = $('view-insights'), s = patStats(), conf = [0, 0, 0, 0, 0, 0], mist = MISTAKES.map(() => 0);
  ALL_ROWS.forEach(r => { const x = g(r[1]); if (x.c !== undefined) conf[x.c]++; if (x.e) MISTAKES.forEach((_, k) => { if (x.e & (1 << k)) mist[k]++; }); });
  const cmax = Math.max(1, ...conf), mmax = Math.max(1, ...mist);
  const weak = Object.keys(s).filter(k => s[k].cn >= 2).map(k => [k, s[k].cs / s[k].cn]).sort((a, b) => a[1] - b[1]).slice(0, 6);
  const fresh = Object.keys(s).filter(k => s[k].sv === 0 && s[k].n >= 2).sort((a, b) => s[b].n - s[a].n).slice(0, 10);
  root.innerHTML = `<div class="intro">Personal analytics from your C++ problem submissions, confidence ratings &amp; mistake tags.</div>
    <div class="ins-grid">
      <div class="ins-card"><h4>Confidence Distribution</h4>${conf.map((v, i) => `<div class="irow"><span>${CONF_ICON[i]} ${esc(CONF[i])}</span><span class="ibar"><span class="ibar-fill" style="width:${Math.round(v / cmax * 100)}%"></span></span><b>${v}</b></div>`).join('')}</div>
      <div class="ins-card"><h4>Mistake Types</h4>${mist.map((v, k) => `<div class="irow"><span>${esc(MISTAKES[k])}</span><span class="ibar"><span class="ibar-fill warn" style="width:${Math.round(v / mmax * 100)}%"></span></span><b>${v}</b></div>`).join('')}</div>
      <div class="ins-card"><h4>Weakest Patterns</h4>${weak.length ? weak.map(w => `<div class="irow"><span>${esc(w[0])}</span><span class="ibar"><span class="ibar-fill warn" style="width:${Math.round(w[1] / 5 * 100)}%"></span></span><b>${w[1].toFixed(1)}</b></div>`).join('') : '<div class="cx">Rate 2+ solved problems in a pattern to rank it.</div>'}</div>
      <div class="ins-card"><h4>Patterns Not Started</h4><div style="display:flex;gap:6px;flex-wrap:wrap;">${fresh.map(k => `<span class="pattern-chip">${esc(k)} · ${s[k].n}</span>`).join('')}</div></div>
    </div>`;
}

let oa = null, oaTimer = 0;
function renderOA() {
  const root = $('view-oa');
  if (!oa) {
    root.innerHTML = `<div class="intro">Timed predict-the-output tests in C, C++, Python, Java &amp; JS — boosts your Leaderboard XP!</div><div class="oa-grid">${OA_META.filter(m => !m.locked && OA_DATA[m.id] && OA_DATA[m.id].length).map(m => {
      const r = (prefs.oa.results || {})[m.id];
      return `<div class="oa-card"><div class="oa-card-top"><b>${esc(m.title)}</b><span class="badge ok">${m.n} Qs · ${m.mins}m</span></div><div class="cx">${esc(m.desc)}</div><div class="cx" style="margin-top:6px;">${r ? `Best score: <b>${r.best}/${r.n}</b> (${r.attempts} attempt${r.attempts > 1 ? 's' : ''})` : 'Not attempted yet'}</div><button class="btn primary sm" style="margin-top:10px;" data-oas="${m.id}">${r ? 'Retake Test' : '▶ Start Test'}</button></div>`;
    }).join('')}</div>`;
    root.querySelectorAll('[data-oas]').forEach(b => b.onclick = () => {
      const id = +b.dataset.oas, meta = OA_META.find(x => x.id === id), qs = OA_DATA[id];
      if (!qs || !qs.length) return;
      oa = { id, meta, order: shuffle(qs.map((_, i) => i)), i: 0, score: 0, picked: null, answers: [], end: Date.now() + meta.mins * 60000, done: false };
      clearInterval(oaTimer); oaTimer = setInterval(() => { const el = $('oa-clk'); if (el && oa && !oa.done) { const l = Math.max(0, Math.round((oa.end - Date.now()) / 1000)); el.textContent = `${String(Math.floor(l / 60)).padStart(2, '0')}:${String(l % 60).padStart(2, '0')}`; } }, 1000);
      renderOA();
    });
    return;
  }
  const qs = OA_DATA[oa.id];
  if (oa.done) {
    root.innerHTML = `<div class="quiz-card"><h3>${esc(oa.meta.title)} Complete</h3><p>Scored <b>${oa.score}/${qs.length}</b> (${Math.round(oa.score / qs.length * 100)}%)</p><button class="btn primary" id="oa-bk">← Back</button></div>`;
    $('oa-bk').onclick = () => { oa = null; renderOA(); }; return;
  }
  const q = qs[oa.order[oa.i]];
  root.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:10px;"><button class="btn sm" id="oa-q">← Exit</button><span class="cx">Q ${oa.i + 1}/${qs.length} · Score ${oa.score}</span><b>⏱ <span id="oa-clk"></span></b></div>
    <div class="quiz-card"><div class="cx" style="color:var(--accent-2);font-weight:700;">${esc(q.lang)} · ${esc(q.topic)}</div><pre class="oa-code">${esc(q.code)}</pre>
    <div class="qopts">${q.options.map((o, i) => `<button class="qopt ${oa.picked !== null ? (i === q.correct ? 'right' : (i === oa.picked ? 'wrong' : '')) : ''}" data-oo="${i}" ${oa.picked !== null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
    ${oa.picked !== null ? `<div class="qexp"><b>${oa.picked === q.correct ? '✅ Correct' : '❌ ' + esc(q.options[q.correct])}</b> ${esc(q.explain)}</div><button class="btn primary" id="oa-nx">${oa.i + 1 < qs.length ? 'Next →' : 'Finish'}</button>` : ''}</div>`;
  $('oa-q').onclick = () => { oa = null; renderOA(); };
  root.querySelectorAll('[data-oo]').forEach(b => b.onclick = () => { oa.picked = +b.dataset.oo; if (oa.picked === q.correct) oa.score++; renderOA(); });
  const nx = $('oa-nx'); if (nx) nx.onclick = () => {
    if (oa.i + 1 < qs.length) { oa.i++; oa.picked = null; renderOA(); }
    else {
      oa.done = true; clearInterval(oaTimer);
      const r = prefs.oa.results[oa.id] || { best: 0, attempts: 0 };
      r.attempts++; r.last = oa.score; r.best = Math.max(r.best, oa.score); r.n = qs.length; r.at = Date.now();
      prefs.oa.results[oa.id] = r; savePrefs(); renderOA();
    }
  };
}

/* ================= Modals & Auth ================= */
function openModal(id) { $(id).hidden = false; }
function closeModal(id) { $(id).hidden = true; }
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
document.querySelectorAll('.modal-backdrop').forEach(bg => bg.addEventListener('click', e => { if (e.target === bg) bg.hidden = true; }));
document.querySelectorAll('[data-toggle-pw]').forEach(b => b.addEventListener('click', () => { const i = $(b.dataset.togglePw); i.type = i.type === 'password' ? 'text' : 'password'; }));

function setAuthMode(m) {
  authMode = m;
  document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.authMode === m));
  const reg = m === 'register';
  $('auth-modal-title').textContent = reg ? 'Create Account' : 'Welcome back';
  $('auth-name-wrap').hidden = !reg; $('auth-extra-wrap').hidden = !reg; $('auth-name').required = reg;
  $('auth-submit-btn').textContent = reg ? 'Create Account & Sync' : 'Sign In';
  $('auth-error').hidden = true;
}
function openAuthModal(m = 'login') { if (!serverOnline) return toast('Run server.py to enable Auth & Sync'); setAuthMode(m); openModal('auth-modal'); }
$('auth-open-btn').onclick = () => openAuthModal('login');
document.querySelectorAll('[data-open-auth]').forEach(b => b.onclick = () => openAuthModal(b.dataset.openAuth));
document.querySelectorAll('.auth-tab').forEach(t => t.onclick = () => setAuthMode(t.dataset.authMode));

function applySignedInUser(u) {
  currentUser = u; P = u.progress || {};
  prefs = Object.assign(JSON.parse(JSON.stringify(DEFAULT_PREFS)), u.prefs || {});
  lsSet(KEY, JSON.stringify(P)); lsSet(PREF_KEY, JSON.stringify(prefs));
  applyTheme(prefs.theme); setSyncBadge('ok', '☁ Synced'); updateChrome();
}

$('auth-form').onsubmit = async e => {
  e.preventDefault(); $('auth-error').hidden = true;
  try {
    const body = authMode === 'register'
      ? { name: $('auth-name').value.trim(), email: $('auth-email').value.trim(), password: $('auth-password').value, college: $('auth-college').value.trim(), target_company: $('auth-target').value.trim(), progress: $('auth-merge').checked ? P : {}, prefs }
      : { email: $('auth-email').value.trim(), password: $('auth-password').value, merge_progress: $('auth-merge').checked && Object.keys(P).length > 0, progress: P, prefs };
    const data = await api(authMode === 'register' ? '/api/auth/register' : '/api/auth/login', { method: 'POST', body: JSON.stringify(body) });
    applySignedInUser(data.user); closeModal('auth-modal'); $('auth-form').reset(); toast(`Welcome, ${currentUser.name}!`); showView(currentView);
  } catch (err) { $('auth-error').textContent = err.message; $('auth-error').hidden = false; }
};

function openProfileModal() {
  if (!currentUser) return openAuthModal('login');
  $('profile-email-sub').textContent = currentUser.email;
  $('prof-name').value = currentUser.name; $('prof-college').value = currentUser.college || '';
  $('prof-target').value = currentUser.target_company || ''; $('prof-goal').value = currentUser.daily_goal || 3;
  $('prof-role').value = currentUser.role === 'admin' ? 'Administrator' : 'Student';
  $('prof-bio').value = currentUser.bio || ''; $('prof-cur-pw').value = ''; $('prof-new-pw').value = '';
  $('profile-error').hidden = true; openModal('profile-modal');
}
$('user-pill').onclick = openProfileModal;
$('profile-form').onsubmit = async e => {
  e.preventDefault();
  try {
    const pl = { name: $('prof-name').value.trim(), college: $('prof-college').value.trim(), target_company: $('prof-target').value.trim(), daily_goal: +$('prof-goal').value || 3, bio: $('prof-bio').value.trim() };
    if ($('prof-new-pw').value) { pl.current_password = $('prof-cur-pw').value; pl.new_password = $('prof-new-pw').value; }
    const data = await api('/api/auth/profile', { method: 'PUT', body: JSON.stringify(pl) });
    currentUser = data.user; updateChrome(); closeModal('profile-modal'); toast('Profile saved ✓');
  } catch (err) { $('profile-error').textContent = err.message; $('profile-error').hidden = false; }
};
$('logout-btn').onclick = async () => { try { await api('/api/auth/logout', { method: 'POST', body: '{}' }); } catch (e) {} currentUser = null; closeModal('profile-modal'); updateChrome(); showView(currentView === 'admin' ? 'problems' : currentView); toast('Signed out'); };

function openAdminLogin() {
  if (!serverOnline) return toast('Run server.py to access Admin Section');
  if (currentUser && currentUser.role === 'admin') return showView('admin');
  $('admin-login-error').hidden = true; $('admin-login-form').reset(); openModal('admin-login-modal');
}
$('footer-admin-btn').onclick = openAdminLogin;
$('admin-login-form').onsubmit = async e => {
  e.preventDefault(); $('admin-login-error').hidden = true;
  try {
    const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: $('admin-email').value.trim(), password: $('admin-password').value }) });
    if (!data.user || data.user.role !== 'admin') throw new Error('Administrator access required.');
    applySignedInUser(data.user); closeModal('admin-login-modal'); $('admin-login-form').reset(); toast('Admin Console Unlocked 🛡️'); showView('admin');
  } catch (err) { $('admin-login-error').textContent = err.message; $('admin-login-error').hidden = false; }
};

/* ================= Focus Timer ================= */
let focusSecs = 25 * 60, focusIv = 0, focusRun = false;
function paintFocus() { $('focus-time').textContent = `${String(Math.floor(focusSecs / 60)).padStart(2, '0')}:${String(focusSecs % 60).padStart(2, '0')}`; $('focus-start').textContent = focusRun ? 'Pause' : 'Start'; }
$('focus-btn').onclick = () => $('focus-widget').hidden = !$('focus-widget').hidden;
$('focus-close').onclick = () => $('focus-widget').hidden = true;
document.querySelectorAll('[data-focus-min]').forEach(b => b.onclick = () => { clearInterval(focusIv); focusRun = false; focusSecs = +b.dataset.focusMin * 60; paintFocus(); });
$('focus-start').onclick = () => { if (focusRun) { clearInterval(focusIv); focusRun = false; paintFocus(); return; } focusRun = true; paintFocus(); focusIv = setInterval(() => { if (--focusSecs <= 0) { clearInterval(focusIv); focusRun = false; focusSecs = 0; toast('⏱ Focus session done!'); } paintFocus(); }, 1000); };
$('focus-reset').onclick = () => { clearInterval(focusIv); focusRun = false; focusSecs = 25 * 60; paintFocus(); };

/* ================= Keyboard Shortcuts ================= */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { document.querySelectorAll('.modal-backdrop').forEach(m => m.hidden = true); closeSidebar(); return; }
  const tag = (document.activeElement?.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  if (e.key === 't' || e.key === 'T') { applyTheme(prefs.theme === 'dark' ? 'light' : 'dark'); savePrefs(); }
  if (e.key === '/') { e.preventDefault(); if (currentView !== 'problems') showView('problems'); $('p-search')?.focus(); }
});

/* ================= Boot ================= */
async function init() {
  applyTheme(prefs.theme || 'dark');
  paintFocus();
  try { const h = await api('/api/health'); serverOnline = !!(h && h.ok); } catch (e) { serverOnline = false; }
  if (serverOnline) {
    try { serverAnnouncement = await api('/api/announcement'); } catch (e) {}
    try { const me = await api('/api/auth/me'); if (me && me.user) applySignedInUser(me.user); } catch (e) {}
  }
  updateChrome();
  showView('problems'); // Opens directly on the reference 2-column DSA Practice Set!
}
init();
