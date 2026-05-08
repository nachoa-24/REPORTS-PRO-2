@tailwind base;
@tailwind components;
@tailwind utilities;

/* ========== LIGHT (default) ========== */
:root, [data-theme="light"]{
  --bg-0:#f6f7fb;
  --bg-1:#ffffff;
  --bg-2:#f1f3f9;
  --bg-3:#e8ecf3;
  --bg-card:rgba(255,255,255,0.85);
  --bg-glass:rgba(255,255,255,0.6);
  --bg-sidebar:linear-gradient(180deg,rgba(255,255,255,0.92),rgba(246,247,251,0.92));
  --bg-topbar:rgba(255,255,255,0.75);
  --bg-input:rgba(255,255,255,0.9);
  --bg-input-focus:rgba(99,102,241,0.04);
  --bg-metric:rgba(99,102,241,0.04);
  --bg-modal:linear-gradient(180deg,#ffffff,#f8f9fc);
  --bg-overlay:rgba(20,24,40,0.45);
  --border:rgba(15,23,42,0.08);
  --border-strong:rgba(15,23,42,0.12);
  --text-0:#0b1220;
  --text-1:#1f2a44;
  --text-2:#5b6478;
  --text-3:#8a92a6;
  --accent:#4f46e5;
  --accent-2:#0ea5e9;
  --accent-grad:linear-gradient(135deg,#4f46e5 0%,#0ea5e9 100%);
  --accent-glow:0 0 40px rgba(79,70,229,0.18);
  --gold:#b8870a;
  --gold-soft:#f5d77a;
  --gold-grad:linear-gradient(135deg,#caa446 0%,#f5d77a 100%);
  --gold-glow:0 0 24px rgba(202,164,70,0.35);
  --green:#16a34a;
  --green-soft:#dcfce7;
  --red:#dc2626;
  --red-soft:#fee2e2;
  --amber:#d97706;
  --shadow-card:0 8px 28px -12px rgba(15,23,42,0.18),0 1px 0 rgba(255,255,255,0.5) inset;
  --shadow-card-hover:0 18px 40px -16px rgba(15,23,42,0.25);
  --bg-radial:
    radial-gradient(900px 600px at 10% -10%,rgba(99,102,241,0.10),transparent 60%),
    radial-gradient(800px 600px at 100% 0%,rgba(14,165,233,0.07),transparent 60%),
    radial-gradient(900px 700px at 50% 100%,rgba(99,102,241,0.05),transparent 70%);
}

/* ========== DARK ========== */
[data-theme="dark"]{
  --bg-0:#070910;
  --bg-1:#0b0e17;
  --bg-2:#10141f;
  --bg-3:#161b29;
  --bg-card:rgba(20,24,36,0.6);
  --bg-glass:rgba(255,255,255,0.03);
  --bg-sidebar:linear-gradient(180deg,rgba(11,14,23,0.92),rgba(7,9,16,0.92));
  --bg-topbar:rgba(7,9,16,0.6);
  --bg-input:rgba(255,255,255,0.03);
  --bg-input-focus:rgba(124,92,255,0.05);
  --bg-metric:rgba(255,255,255,0.02);
  --bg-modal:linear-gradient(180deg,rgba(22,27,41,0.96),rgba(11,14,23,0.96));
  --bg-overlay:rgba(3,5,10,0.7);
  --border:rgba(255,255,255,0.06);
  --border-strong:rgba(255,255,255,0.1);
  --text-0:#f5f7fb;
  --text-1:#c4cad8;
  --text-2:#8a92a6;
  --text-3:#5b6478;
  --accent:#7c5cff;
  --accent-2:#22d3ee;
  --accent-grad:linear-gradient(135deg,#7c5cff 0%,#22d3ee 100%);
  --accent-glow:0 0 40px rgba(124,92,255,0.35);
  --gold:#fcd34d;
  --gold-soft:#facc15;
  --gold-grad:linear-gradient(135deg,#facc15 0%,#fde68a 100%);
  --gold-glow:0 0 30px rgba(250,204,21,0.35);
  --green:#22c55e;
  --green-soft:rgba(34,197,94,0.12);
  --red:#ef4444;
  --red-soft:rgba(239,68,68,0.12);
  --amber:#f59e0b;
  --shadow-card:0 10px 40px -10px rgba(0,0,0,0.6),0 1px 0 rgba(255,255,255,0.03) inset;
  --shadow-card-hover:0 20px 40px -10px rgba(0,0,0,0.5),var(--accent-glow);
  --bg-radial:
    radial-gradient(800px 500px at 10% -10%,rgba(124,92,255,0.18),transparent 60%),
    radial-gradient(700px 500px at 100% 0%,rgba(34,211,238,0.12),transparent 60%),
    radial-gradient(900px 700px at 50% 100%,rgba(124,92,255,0.08),transparent 70%);
}

html, body {
  background: var(--bg-0);
  color: var(--text-0);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  transition: background-color .35s ease, color .35s ease;
}
body { overflow-x: hidden; min-height: 100vh; }
body::before {
  content: "";
  position: fixed;
  inset: 0;
  background: var(--bg-radial);
  pointer-events: none;
  z-index: 0;
}
::selection { background: rgba(79,70,229,0.25); color: var(--text-0); }

/* Scrollbar */
::-webkit-scrollbar{width:10px;height:10px;}
::-webkit-scrollbar-track{background:transparent;}
::-webkit-scrollbar-thumb{background:rgba(127,127,127,0.2);border-radius:10px;}
::-webkit-scrollbar-thumb:hover{background:rgba(127,127,127,0.35);}

/* ========== Buttons ========== */
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 11px 18px; border-radius: 12px;
  font-weight: 600; font-size: 13px;
  border: 1px solid transparent;
  white-space: nowrap;
  transition: all .2s;
  cursor: pointer;
}
.btn-primary { background: var(--accent-grad); color: #fff; box-shadow: 0 8px 24px -8px rgba(79,70,229,0.45); }
.btn-primary:hover { transform: translateY(-1px); box-shadow: 0 12px 32px -8px rgba(79,70,229,0.55); }
.btn-ghost { background: var(--bg-input); border-color: var(--border-strong); color: var(--text-0); }
.btn-ghost:hover { background: var(--bg-2); }
.btn-outline { border-color: var(--border-strong); color: var(--text-0); background: transparent; }
.btn-outline:hover { background: var(--bg-input); }
.btn-danger { background: var(--red-soft); color: var(--red); border-color: rgba(220,38,38,0.25); }
.btn-danger:hover { background: rgba(220,38,38,0.18); }
.btn-gold { background: var(--gold-grad); color: #3d2a04; box-shadow: 0 8px 24px -8px rgba(202,164,70,0.45); font-weight: 700; }
.btn-block { width: 100%; }
.btn-lg { padding: 14px 20px; font-size: 14px; }
.btn:disabled { opacity: .5; cursor: not-allowed; }

/* ========== Inputs ========== */
.input, .textarea, .select {
  width: 100%;
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 12px 14px;
  color: var(--text-0);
  font-size: 14px;
  transition: all .2s;
  font-family: inherit;
}
.textarea { resize: vertical; min-height: 80px; }
.input:focus, .textarea:focus, .select:focus {
  outline: none;
  border-color: var(--accent);
  background: var(--bg-input-focus);
  box-shadow: 0 0 0 4px rgba(79,70,229,0.12);
}
.select {
  appearance: none;
  background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='%238a92a6' viewBox='0 0 16 16'%3e%3cpath d='M8 11L3 6h10z'/%3e%3c/svg%3e");
  background-repeat: no-repeat;
  background-position: right 14px center;
  padding-right: 36px;
  cursor: pointer;
}
.input[disabled], .input[readonly] { opacity: .85; cursor: not-allowed; }

/* ========== Cards / panels ========== */
.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  backdrop-filter: blur(10px);
  box-shadow: var(--shadow-card);
}

/* ========== Badges ========== */
.badge {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 5px 10px; border-radius: 999px;
  font-size: 11px; font-weight: 600; letter-spacing: .04em;
  background: rgba(79,70,229,0.08);
  border: 1px solid rgba(79,70,229,0.22);
  color: var(--accent);
}
[data-theme="dark"] .badge { background: rgba(124,92,255,0.1); border-color: rgba(124,92,255,0.25); color: #c4b5fd; }
.badge.live { background: rgba(22,163,74,0.1); border-color: rgba(22,163,74,0.25); color: var(--green); }
.badge.live::before { content:""; width:6px; height:6px; border-radius:50%; background: currentColor; box-shadow: 0 0 8px currentColor; animation: pulse 2s infinite; }
@keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:.4;} }
.badge.admin { background: rgba(217,119,6,0.1); border-color: rgba(217,119,6,0.25); color: var(--amber); }
[data-theme="dark"] .badge.admin { background: rgba(245,158,11,0.1); border-color: rgba(245,158,11,0.25); color: #fcd34d; }
.badge.draft { background: rgba(100,116,139,0.1); border-color: rgba(100,116,139,0.25); color: var(--text-2); }
.badge.published { background: rgba(22,163,74,0.1); border-color: rgba(22,163,74,0.25); color: var(--green); }
.badge.closed { background: rgba(79,70,229,0.08); border-color: rgba(79,70,229,0.22); color: var(--accent); }
.badge.yes { background: rgba(22,163,74,0.1); border-color: rgba(22,163,74,0.25); color: var(--green); }
.badge.no  { background: rgba(220,38,38,0.1); border-color: rgba(220,38,38,0.25); color: var(--red); }
.badge.premium {
  background: var(--gold-grad);
  color: #3d2a04;
  border-color: transparent;
  box-shadow: var(--gold-glow);
  font-weight: 700;
}
.badge.free { background: transparent; border-color: var(--border-strong); color: var(--text-2); }

/* ========== Report card ========== */
.report-card {
  position: relative;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 18px;
  backdrop-filter: blur(10px);
  transition: all .25s;
  cursor: pointer;
  display: flex; flex-direction: column;
  min-height: 260px;
  box-shadow: var(--shadow-card);
  overflow: hidden;
}
.report-card:hover { border-color: var(--accent); transform: translateY(-3px); box-shadow: var(--shadow-card-hover); }
.report-card.premium {
  border-color: rgba(202,164,70,0.35);
  background: linear-gradient(180deg, rgba(245,215,122,0.04), var(--bg-card));
  box-shadow: 0 10px 30px -12px rgba(202,164,70,0.25), 0 0 0 1px rgba(202,164,70,0.08) inset;
}
.report-card.premium:hover {
  border-color: rgba(202,164,70,0.6);
  box-shadow: 0 20px 40px -10px rgba(202,164,70,0.35), var(--gold-glow);
}
.report-card.premium::after {
  content: ""; position: absolute; top: 0; right: 0; width: 120px; height: 120px;
  background: radial-gradient(circle at top right, rgba(245,215,122,0.18), transparent 70%);
  pointer-events: none;
}

.metric-box {
  background: var(--bg-metric);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px;
}
.flash-up   { animation: flashUp   .8s ease; }
.flash-down { animation: flashDown .8s ease; }
@keyframes flashUp   { 0% { color: var(--green); text-shadow: 0 0 12px var(--green); } 100% { color: var(--text-0); text-shadow: none; } }
@keyframes flashDown { 0% { color: var(--red);   text-shadow: 0 0 12px var(--red);   } 100% { color: var(--text-0); text-shadow: none; } }

.roi-pill {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 8px; border-radius: 999px;
  font-size: 11px; font-weight: 700;
  font-family: 'JetBrains Mono', monospace;
}
.roi-pill.up   { background: var(--green-soft); color: var(--green); }
.roi-pill.down { background: var(--red-soft);   color: var(--red); }
.roi-pill.flat { background: var(--bg-input);   color: var(--text-2); }

/* ========== Sidebar nav ========== */
.nav-item {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 12px; border-radius: 10px;
  color: var(--text-1); font-weight: 500; font-size: 13px;
  transition: all .15s; margin-bottom: 2px; border: 1px solid transparent;
  cursor: pointer;
}
.nav-item:hover { background: var(--bg-input); color: var(--text-0); }
.nav-item.active {
  background: linear-gradient(90deg, rgba(79,70,229,0.14), rgba(79,70,229,0.02));
  color: var(--text-0);
  border-color: rgba(79,70,229,0.22);
}
[data-theme="dark"] .nav-item.active {
  background: linear-gradient(90deg, rgba(124,92,255,0.18), rgba(124,92,255,0.04));
  border-color: rgba(124,92,255,0.25);
}

/* ========== Auth ========== */
.auth-card {
  background: var(--bg-modal);
  border: 1px solid var(--border-strong);
  border-radius: 24px;
  padding: 40px 36px;
  backdrop-filter: blur(20px);
  box-shadow: 0 30px 80px -20px rgba(15,23,42,0.18);
  animation: fadeInUp .6s ease;
}
@keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
.divider { display: flex; align-items: center; gap: 12px; margin: 18px 0; color: var(--text-3); font-size: 11px; text-transform: uppercase; letter-spacing: .12em; }
.divider::before, .divider::after { content: ""; flex: 1; height: 1px; background: var(--border-strong); }

.google-btn {
  width: 100%; display: flex; align-items: center; justify-content: center; gap: 10px;
  padding: 12px 16px; border-radius: 12px;
  background: #fff; color: #1f1f1f; font-weight: 600; font-size: 13px;
  transition: all .2s;
  border: 1px solid transparent;
}
.google-btn:hover { transform: translateY(-1px); box-shadow: 0 8px 20px -6px rgba(255,255,255,0.15); }

.auth-msg { margin-top: 12px; padding: 10px 12px; border-radius: 10px; font-size: 12px; background: var(--red-soft); border: 1px solid rgba(220,38,38,0.25); color: var(--red); }
.auth-msg.success { background: var(--green-soft); border-color: rgba(22,163,74,0.25); color: var(--green); }

/* ========== Modal ========== */
.modal-overlay {
  position: fixed; inset: 0; z-index: 100;
  background: var(--bg-overlay);
  backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center;
  padding: 24px;
  animation: fadeIn .2s ease;
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.modal {
  width: 100%; max-width: 820px; max-height: 90vh;
  background: var(--bg-modal);
  border: 1px solid var(--border-strong);
  border-radius: 20px;
  overflow: hidden;
  display: flex; flex-direction: column;
  box-shadow: 0 30px 80px -10px rgba(15,23,42,0.35);
  animation: scaleIn .25s ease;
}
@keyframes scaleIn { from { opacity: 0; transform: scale(.96); } to { opacity: 1; transform: scale(1); } }

/* ========== Misc ========== */
.brand-mark {
  width: 40px; height: 40px; border-radius: 12px;
  background: var(--accent-grad);
  display: grid; place-items: center;
  font-weight: 800; color: #fff; font-size: 18px;
  box-shadow: var(--accent-glow);
}
.fetch-status {
  margin-top: 8px; padding: 10px 12px; border-radius: 10px; font-size: 11.5px;
  background: rgba(14,165,233,0.08); border: 1px solid rgba(14,165,233,0.22); color: var(--accent-2);
}
.fetch-status.ok   { background: rgba(22,163,74,0.08); border-color: rgba(22,163,74,0.22); color: var(--green); }
.fetch-status.warn { background: rgba(217,119,6,0.08); border-color: rgba(217,119,6,0.22); color: var(--amber); }
.fetch-status.err  { background: rgba(220,38,38,0.08); border-color: rgba(220,38,38,0.22); color: var(--red); }
.fetch-status pre  { white-space: pre-wrap; font-family: 'JetBrains Mono', monospace; font-size: 11px; line-height: 1.55; margin: 0; }
.empty {
  text-align: center; padding: 60px 20px;
  background: var(--bg-card); border: 1px dashed var(--border-strong); border-radius: 16px;
  color: var(--text-2);
}
.empty h4 { color: var(--text-0); font-size: 15px; margin-bottom: 6px; }

/* ========== Risk tabs ========== */
.risk-tabs { display: flex; gap: 8px; background: var(--bg-input); padding: 4px; border-radius: 12px; margin-bottom: 16px; }
.risk-tab { flex: 1; padding: 10px; border-radius: 9px; font-weight: 600; font-size: 12px; color: var(--text-2); transition: all .2s; cursor: pointer; }
.risk-tab.active { background: var(--accent-grad); color: #fff; box-shadow: 0 4px 14px -4px rgba(79,70,229,0.5); }
.risk-tab:hover:not(.active) { color: var(--text-0); }

/* ========== Avatar ========== */
.avatar {
  border-radius: 50%;
  background: var(--accent-grad);
  display: grid; place-items: center;
  color: #fff; font-weight: 700;
  background-size: cover; background-position: center;
  flex-shrink: 0; overflow: hidden;
}

.theme-toggle {
  width: 36px; height: 36px; border-radius: 10px;
  display: grid; place-items: center;
  background: var(--bg-input); border: 1px solid var(--border); color: var(--text-1);
  cursor: pointer; transition: all .2s;
}
.theme-toggle:hover { color: var(--text-0); border-color: var(--border-strong); transform: translateY(-1px); }

.crown { display: inline-grid; place-items: center; width: 16px; height: 16px; }

/* ========== Premium report card upgrades ========== */
.report-card {
  position: relative;
  isolation: isolate;
}
.report-card::before {
  content: ""; position: absolute; inset: 0; border-radius: 16px;
  padding: 1px;
  background: linear-gradient(135deg, rgba(79,70,229,0.0), rgba(14,165,233,0.0));
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  pointer-events: none;
  transition: background .35s ease;
  z-index: 0;
}
.report-card:hover::before {
  background: linear-gradient(135deg, rgba(79,70,229,0.55), rgba(14,165,233,0.55));
}
.report-card.premium::before { background: linear-gradient(135deg, rgba(202,164,70,0.45), rgba(245,215,122,0.0)); }
.report-card.premium:hover::before { background: linear-gradient(135deg, rgba(202,164,70,0.85), rgba(245,215,122,0.55)); }
.report-card > * { position: relative; z-index: 1; }

.terminal-dot {
  display: inline-block; width: 6px; height: 6px; border-radius: 50%;
  background: var(--green); box-shadow: 0 0 8px currentColor;
  animation: pulse 2s infinite; margin-right: 6px;
}
.terminal-dot.closed { background: var(--text-3); animation: none; box-shadow: none; }

.tradingat {
  display: flex; align-items: baseline; gap: 8px;
  background: linear-gradient(135deg, rgba(79,70,229,0.07), rgba(14,165,233,0.04));
  border: 1px solid rgba(79,70,229,0.15);
  border-radius: 12px; padding: 8px 12px;
}
[data-theme="dark"] .tradingat {
  background: linear-gradient(135deg, rgba(124,92,255,0.12), rgba(34,211,238,0.06));
  border-color: rgba(124,92,255,0.22);
}
.tradingat .label { font-size: 9.5px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--text-3); }
.tradingat .value { font-family: 'JetBrains Mono', monospace; font-size: 22px; font-weight: 800; letter-spacing: -.02em; color: var(--text-0); }

.metric-stat {
  display: flex; flex-direction: column; gap: 2px;
  padding: 10px 12px; border-radius: 10px;
  background: var(--bg-metric); border: 1px solid var(--border);
}
.metric-stat .label { font-size: 9.5px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--text-3); }
.metric-stat .value { font-family: 'JetBrains Mono', monospace; font-size: 14px; font-weight: 700; color: var(--text-0); }
.metric-stat .value.green { color: var(--green); }
.metric-stat .value.red   { color: var(--red); }

/* ========== FV Update timeline ========== */
.fv-timeline { position: relative; padding-left: 18px; }
.fv-timeline::before {
  content: ""; position: absolute; left: 5px; top: 4px; bottom: 4px;
  width: 2px; background: linear-gradient(to bottom, var(--accent), transparent);
}
.fv-timeline-item { position: relative; padding-bottom: 16px; }
.fv-timeline-item::before {
  content: ""; position: absolute; left: -17px; top: 4px;
  width: 12px; height: 12px; border-radius: 50%;
  background: var(--accent-grad);
  box-shadow: 0 0 0 3px var(--bg-card);
}
.fv-pill { display: inline-flex; align-items: center; gap: 6px; font-family: 'JetBrains Mono', monospace; font-weight: 700; font-size: 12px; padding: 3px 8px; border-radius: 6px; }
.fv-pill.up { color: var(--green); background: var(--green-soft); }
.fv-pill.down { color: var(--red); background: var(--red-soft); }
.badge.fvupdated { background: linear-gradient(135deg, rgba(79,70,229,0.18), rgba(14,165,233,0.12)); border-color: rgba(79,70,229,0.35); color: var(--accent); }
[data-theme="dark"] .badge.fvupdated { color: #c4b5fd; }

/* ========== Article cards ========== */
.article-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  transition: all .25s;
  display: flex; flex-direction: column;
  box-shadow: var(--shadow-card);
}
.article-card:hover { transform: translateY(-3px); border-color: var(--accent); box-shadow: var(--shadow-card-hover); }
.article-card .img {
  width: 100%; aspect-ratio: 16/9; background-size: cover; background-position: center;
  background-color: var(--bg-2);
}
.article-card .body { padding: 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }

/* ========== Users chart ========== */
.users-chart {
  display: flex; align-items: flex-end; gap: 4px; height: 120px;
  padding: 12px; border-radius: 12px;
  background: var(--bg-metric); border: 1px solid var(--border);
}
.users-chart .bar {
  flex: 1; background: var(--accent-grad);
  border-radius: 4px 4px 0 0;
  min-height: 2px; opacity: .85;
  transition: opacity .2s;
  position: relative;
}
.users-chart .bar:hover { opacity: 1; }
.users-chart .bar[data-empty="1"] { background: var(--border-strong); opacity: .35; }

/* ========== Wordmark / brand text ========== */
.brand-wordmark { display: flex; flex-direction: column; line-height: 1; }
.brand-wordmark .top { font-size: 16px; font-weight: 800; letter-spacing: -.01em; color: var(--text-0); }
.brand-wordmark .sub { font-size: 9.5px; font-weight: 700; letter-spacing: .22em; color: var(--text-3); margin-top: 4px; }

/* Disabled google button */
.google-btn.disabled {
  background: var(--bg-input); color: var(--text-3); cursor: not-allowed; opacity: .8;
  border: 1px dashed var(--border-strong);
}
.google-btn.disabled:hover { transform: none; box-shadow: none; }
