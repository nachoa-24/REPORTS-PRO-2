"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import {
  calculateEdge, calculateKelly, calculateSuggestedSizing,
  calculateUnrealizedROI, DEFAULT_KELLY
} from "@/lib/kelly";
import { storage } from "@/lib/storage";
import {
  extractSlugsFromUrl, resolveMarket, fetchClobPair
} from "@/lib/polymarket";
import type {
  Report, User, Profile, Update, KellyCfg, RiskProfile,
  Side, Status, Outcome, Access, FvUpdate, Article, StoredUser
} from "@/lib/types";
import { ADMIN_EMAIL, ADMIN_PASS, capitalize, formatDate, timeAgo } from "@/lib/utils";
import ImageCropper from "@/components/ImageCropper";
import ProfileDropdown from "@/components/ProfileDropdown";
import QuantiaLogo from "@/components/QuantiaLogo";
import {
  Avatar, ThemeIcon, Crown, GoogleSvg,
  IconGrid, IconDoc, IconChat, IconBook, IconUp, IconList, IconCog, IconEye, IconUsers
} from "@/components/Icons";

/* =================== SEED =================== */
const SEED_REPORT: Report = {
  id: "rpt_seed_001",
  marketUrl: "https://polymarket.com/event/will-bitcoin-hit-150k-by-end-of-2026",
  eventSlug: "will-bitcoin-hit-150k-by-end-of-2026",
  marketSlug: null,
  tokenIdYes: null, tokenIdNo: null,
  livePriceYes: null, livePriceNo: null,
  title: "Will Bitcoin hit $150K by end of 2026?",
  category: "Crypto", side: "YES",
  entryPrice: 0.42, currentPrice: 0.42, fairValue: 0.58,
  resolutionDate: "2026-12-31",
  thesis: "Macro tailwinds combined with post-halving supply dynamics, sustained ETF inflows and structural institutional adoption support a meaningfully higher probability of BTC reaching $150K than the market is currently pricing.\n\nWe estimate fair probability at ~58% versus market price of 42%, implying material edge.",
  risks:  "• Resolution source ambiguity if exchanges diverge.\n• Liquidity risk on Polymarket near resolution.\n• Position concentration — size accordingly with Kelly caps.\n• Macro shocks could compress crypto multiples.",
  imageDataUrl: "", access: "Free", status: "Published", outcome: "Open",
  createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3, lastPriceUpdate: 0,
  fvUpdates: []
};
const SEED_UPDATE: Update = {
  id: "upd_seed_001",
  author: ADMIN_EMAIL,
  authorName: "Admin",
  avatar: "",
  text: "Welcome to Quantia Club. New analyses and FV updates go live here as we identify mispricings on Polymarket.",
  ts: Date.now() - 1000 * 60 * 60 * 24 * 2
};
const SEED_ARTICLE: Article = {
  id: "art_seed_001",
  title: "Sizing positions on prediction markets: a primer on Kelly",
  category: "Trading",
  imageDataUrl: "",
  body: "Position sizing is the silent edge of every serious trader.\n\nWhen you hold a probabilistic view that diverges from the market, the question is not just whether to take the trade — it is how much to risk. Fractional Kelly remains the cleanest framework for this on prediction markets because it directly maps your edge to capital allocation.\n\nIn future articles we will cover risk-adjusted Kelly, drawdown control and bankroll segmentation.",
  status: "Published",
  createdAt: Date.now() - 1000 * 60 * 60 * 24
};

type Route =
  | "dashboard" | "reports" | "advanced" | "advancedEdit"
  | "updates"   | "upload"   | "manage" | "kelly" | "users";

/* =================== ROOT COMPONENT =================== */
export default function App() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile>({ firstName: "", lastName: "", name: "", avatar: "" });
  const [reports, setReports] = useState<Report[]>([]);
  const [updates, setUpdates] = useState<Update[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [users, setUsers] = useState<StoredUser[]>([]);
  const [risk, setRisk] = useState<RiskProfile>("balanced");
  const [bankroll, setBankroll] = useState<number>(0);
  const [kelly, setKelly] = useState<KellyCfg>(DEFAULT_KELLY);
  const [route, setRoute] = useState<Route>("dashboard");
  const [preview, setPreview] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authMsg, setAuthMsg] = useState<{ kind: "err" | "ok"; text: string } | null>(null);
  const [openReportId, setOpenReportId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [openArticleId, setOpenArticleId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  /* ---- bootstrap ---- */
  useEffect(() => {
    if (!mounted) return;
    setTheme(storage.getTheme());
    let r = storage.getReports();
    if (!r.length) { r = [SEED_REPORT]; storage.setReports(r); }
    setReports(r);
    let u = storage.getUpdates();
    if (!u.length) { u = [SEED_UPDATE]; storage.setUpdates(u); }
    setUpdates(u);
    let a = storage.getArticles();
    if (!a.length) { a = [SEED_ARTICLE]; storage.setArticles(a); }
    setArticles(a);
    setUsers(storage.getUsers());
    setRisk(storage.getRisk());
    setBankroll(storage.getBankroll());
    setKelly(storage.getKelly());
    const sess = storage.getSession();
    if (sess) {
      setUser(sess);
      setProfile(storage.getProfile(sess.email));
    }
  }, [mounted]);

  /* ---- theme apply ---- */
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("data-theme", theme);
    storage.setTheme(theme);
  }, [theme, mounted]);

  /* ---- live price refresh every 60s (skips historical reports) ---- */
  const refreshAllPrices = useCallback(async () => {
    if (!user) return;
    const list = storage.getReports();
    if (!list.length) return;
    let changed = false;

    for (const r of list) {
      if (r.isHistorical) continue;          // never override manual data
      if (r.status === "Closed") continue;   // closed reports are frozen
      try {
        if ((!r.tokenIdYes || !r.tokenIdNo) && r.marketUrl) {
          try {
            const resolved = await resolveMarket(r.marketUrl);
            r.tokenIdYes = resolved.yes.tokenId || r.tokenIdYes;
            r.tokenIdNo  = resolved.no.tokenId  || r.tokenIdNo;
            r.marketSlug = resolved.marketSlug || r.marketSlug;
            r.eventSlug  = resolved.eventSlug || r.eventSlug;
            if (resolved.yes.gammaPrice != null) r.livePriceYes = resolved.yes.gammaPrice;
            if (resolved.no.gammaPrice  != null) r.livePriceNo  = resolved.no.gammaPrice;
            changed = true;
          } catch {}
        }
        const pair = await fetchClobPair(r.tokenIdYes, r.tokenIdNo);
        if (pair.yes != null) r.livePriceYes = pair.yes;
        if (pair.no  != null) r.livePriceNo  = pair.no;
        const newPrice = r.side === "YES" ? r.livePriceYes : r.livePriceNo;
        if (newPrice != null && Math.abs(newPrice - r.currentPrice) > 1e-6) {
          (r as any)._prevPrice = r.currentPrice;
          r.currentPrice = newPrice;
          r.lastPriceUpdate = Date.now();
          changed = true;
        } else if (newPrice != null && !r.lastPriceUpdate) {
          r.lastPriceUpdate = Date.now();
          changed = true;
        }
      } catch {}
    }

    if (changed) {
      storage.setReports(list);
      setReports([...list]);
      setTimeout(() => {
        const cur = storage.getReports();
        cur.forEach((x: any) => { delete x._prevPrice; });
        storage.setReports(cur);
      }, 1000);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const t1 = setTimeout(refreshAllPrices, 1500);
    const t2 = setInterval(refreshAllPrices, 60_000);
    return () => { clearTimeout(t1); clearInterval(t2); };
  }, [user, refreshAllPrices]);

  /* ---- auth ---- */
  function doLogin(email: string, pass: string) {
    setAuthMsg(null);
    const e = email.trim().toLowerCase();
    if (!e || !pass) { setAuthMsg({ kind: "err", text: "Please enter email and password." }); return; }
    if (e === ADMIN_EMAIL && pass === ADMIN_PASS) {
      const u: User = { email: e, role: "admin", firstName: "Admin", lastName: "", name: "Admin" };
      storage.setSession(u);
      // ensure admin appears in stored users
      const list = storage.getUsers();
      const idx = list.findIndex(x => x.email === e);
      const now = Date.now();
      if (idx < 0) {
        list.push({
          email: e, pass: ADMIN_PASS, firstName: "Admin", lastName: "",
          role: "admin", createdAt: now, lastLogin: now,
          riskProfile: storage.getRisk(), bankroll: storage.getBankroll()
        });
      } else {
        list[idx].lastLogin = now;
      }
      storage.setUsers(list);
      setUsers(list);
      setUser(u);
      setProfile(storage.getProfile(e));
      return;
    }
    const found = storage.getUsers().find(x => x.email === e && x.pass === pass);
    if (!found) { setAuthMsg({ kind: "err", text: "Invalid credentials." }); return; }
    storage.patchUser(e, { lastLogin: Date.now() });
    const refreshed = storage.getUsers();
    setUsers(refreshed);
    const su = refreshed.find(x => x.email === e)!;
    const u: User = { email: e, role: su.role, firstName: su.firstName, lastName: su.lastName, name: `${su.firstName} ${su.lastName}`.trim() };
    storage.setSession(u);
    setUser(u);
    if (su.riskProfile) { setRisk(su.riskProfile); storage.setRisk(su.riskProfile); }
    if (su.bankroll != null) { setBankroll(su.bankroll); storage.setBankroll(su.bankroll); }
    setProfile(storage.getProfile(e));
  }
  function doRegister(firstName: string, lastName: string, email: string, pass: string) {
    setAuthMsg(null);
    const e = email.trim().toLowerCase();
    const fn = firstName.trim();
    const ln = lastName.trim();
    if (!fn || !ln) { setAuthMsg({ kind: "err", text: "First and last name are required." }); return; }
    if (!e || !pass) { setAuthMsg({ kind: "err", text: "Please enter email and password." }); return; }
    if (pass.length < 6) { setAuthMsg({ kind: "err", text: "Password must be at least 6 characters." }); return; }
    if (e === ADMIN_EMAIL) { setAuthMsg({ kind: "err", text: "This email is reserved." }); return; }
    const list = storage.getUsers();
    if (list.find(x => x.email === e)) { setAuthMsg({ kind: "err", text: "An account with that email already exists." }); return; }
    const now = Date.now();
    const su: StoredUser = {
      email: e, pass, firstName: fn, lastName: ln, role: "user",
      createdAt: now, lastLogin: now, riskProfile: "balanced", bankroll: 0
    };
    list.push(su);
    storage.setUsers(list);
    setUsers(list);
    storage.setProfile(e, { firstName: fn, lastName: ln, name: `${fn} ${ln}`, avatar: "" });
    const u: User = { email: e, role: "user", firstName: fn, lastName: ln, name: `${fn} ${ln}` };
    storage.setSession(u);
    setUser(u);
    setProfile(storage.getProfile(e));
  }
  function doLogout() {
    storage.clearSession(); setUser(null); setPreview(false); setProfileOpen(false);
  }

  /* ---- helpers ---- */
  const isAdmin = !!(user?.role === "admin" && !preview);
  function persistReports(next: Report[]) { storage.setReports(next); setReports(next); }
  function persistUpdates(next: Update[]) { storage.setUpdates(next); setUpdates(next); }
  function persistArticles(next: Article[]) { storage.setArticles(next); setArticles(next); }

  /* =================== RENDER =================== */
  if (!mounted) return null;

  if (!user) {
    return (
      <AuthScreen
        mode={authMode}
        msg={authMsg}
        onSwitch={(m) => { setAuthMode(m); setAuthMsg(null); }}
        onLogin={doLogin}
        onRegister={doRegister}
        theme={theme}
        onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
      />
    );
  }

  const opened = openReportId ? reports.find(r => r.id === openReportId) || null : null;
  const openedArticle = openArticleId ? articles.find(a => a.id === openArticleId) || null : null;

  return (
    <div className="relative z-[1] grid min-h-screen grid-cols-1 md:grid-cols-[240px_1fr]">
      <Sidebar
        isAdmin={isAdmin}
        route={route}
        onNavigate={(r) => { setRoute(r); setSidebarOpen(false); }}
        user={user}
        profile={profile}
        onLogout={doLogout}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="flex min-w-0 flex-col">
        <Topbar
          title={routeTitle(route)}
          isAdmin={isAdmin}
          showPreviewToggle={user.role === "admin"}
          previewOn={preview}
          onTogglePreview={() => setPreview(!preview)}
          theme={theme}
          onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
          profile={profile}
          onProfile={() => setProfileOpen(v => !v)}
          onMenu={() => setSidebarOpen(true)}
          profileDropdown={profileOpen ? (
            <ProfileDropdown
              user={user}
              profile={profile}
              risk={risk}
              bankroll={bankroll}
              onSaveProfile={(p) => {
                setProfile(p);
                storage.setProfile(user.email, p);
                storage.patchUser(user.email, { firstName: p.firstName, lastName: p.lastName, avatar: p.avatar });
                setUsers(storage.getUsers());
                setUser({ ...user, firstName: p.firstName, lastName: p.lastName, name: p.name });
                storage.setSession({ ...user, firstName: p.firstName, lastName: p.lastName, name: p.name });
              }}
              onSetRisk={(r) => { setRisk(r); storage.setRisk(r); storage.patchUser(user.email, { riskProfile: r }); setUsers(storage.getUsers()); }}
              onSetBankroll={(b) => { setBankroll(b); storage.setBankroll(b); storage.patchUser(user.email, { bankroll: b }); setUsers(storage.getUsers()); }}
              onLogout={doLogout}
              onClose={() => setProfileOpen(false)}
            />
          ) : null}
        />
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-7 max-md:p-5">
          {route === "dashboard" && (
            <Dashboard
              reports={reports} updates={updates} risk={risk} kelly={kelly}
              bankroll={bankroll} profile={profile} isAdmin={isAdmin}
              onOpen={(id) => setOpenReportId(id)}
              onNavigate={(r) => setRoute(r)}
            />
          )}
          {route === "reports" && (
            <ReportsList reports={reports} risk={risk} kelly={kelly} bankroll={bankroll}
                         onOpen={(id) => setOpenReportId(id)} />
          )}
          {route === "advanced" && (
            <AdvancedTrading
              isAdmin={isAdmin}
              articles={articles}
              onOpen={(id) => setOpenArticleId(id)}
              onNew={() => { setEditingArticleId(null); setRoute("advancedEdit"); }}
              onEdit={(id) => { setEditingArticleId(id); setRoute("advancedEdit"); }}
              onDelete={(id) => { if (confirm("Delete this article?")) persistArticles(articles.filter(a => a.id !== id)); }}
            />
          )}
          {route === "advancedEdit" && isAdmin && (
            <ArticleEditor
              editing={editingArticleId ? articles.find(a => a.id === editingArticleId) || null : null}
              onCancel={() => { setEditingArticleId(null); setRoute("advanced"); }}
              onSave={(a) => {
                const next = [...articles];
                const i = next.findIndex(x => x.id === a.id);
                if (i >= 0) next[i] = a; else next.unshift(a);
                persistArticles(next);
                setEditingArticleId(null);
                setRoute("advanced");
              }}
            />
          )}
          {route === "updates" && (
            <UpdatesPage isAdmin={isAdmin} updates={updates} profile={profile} userEmail={user.email}
              onPost={(text) => {
                const u: Update = {
                  id: "upd_" + Date.now(),
                  author: user.email,
                  authorName: profile.name || user.name || "Admin",
                  avatar: profile.avatar || "",
                  text, ts: Date.now()
                };
                persistUpdates([u, ...updates]);
              }}
              onDelete={(id) => persistUpdates(updates.filter(u => u.id !== id))}
            />
          )}
          {route === "upload" && isAdmin && (
            <UploadPage
              editing={editingId ? reports.find(r => r.id === editingId) || null : null}
              onCancel={() => { setEditingId(null); setRoute("manage"); }}
              onSave={(r) => {
                const next = [...reports];
                const idx = next.findIndex(x => x.id === r.id);
                if (idx >= 0) next[idx] = r; else next.unshift(r);
                persistReports(next);
                setEditingId(null);
                setRoute("manage");
              }}
              onDelete={(id) => {
                if (!confirm("Delete this report?")) return;
                persistReports(reports.filter(x => x.id !== id));
                setEditingId(null);
                setRoute("manage");
              }}
            />
          )}
          {route === "manage" && isAdmin && (
            <ManagePage reports={reports}
              onOpen={(id) => setOpenReportId(id)}
              onEdit={(id) => { setEditingId(id); setRoute("upload"); }}
              onNew={() => { setEditingId(null); setRoute("upload"); }}
              onDelete={(id) => {
                if (!confirm("Delete this report?")) return;
                persistReports(reports.filter(x => x.id !== id));
              }}
            />
          )}
          {route === "kelly" && isAdmin && (
            <KellyPage kelly={kelly}
              onChange={(k) => { setKelly(k); storage.setKelly(k); }}
              onReset={() => { setKelly(DEFAULT_KELLY); storage.setKelly(DEFAULT_KELLY); }} />
          )}
          {route === "users" && isAdmin && (
            <UsersPage users={users} />
          )}
        </main>
      </div>

      {opened && (
        <ReportModal
          report={opened}
          isAdmin={isAdmin}
          risk={risk} kelly={kelly} bankroll={bankroll}
          onClose={() => setOpenReportId(null)}
          onUpdateFv={(reportId, newFv, comment) => {
            const list = storage.getReports();
            const i = list.findIndex(x => x.id === reportId);
            if (i < 0) return;
            const r = list[i];
            const updates = r.fvUpdates || [];
            updates.unshift({ ts: Date.now(), oldFv: r.fairValue, newFv, comment });
            list[i] = { ...r, fairValue: newFv, fvUpdates: updates };
            storage.setReports(list);
            setReports([...list]);
          }}
        />
      )}
      {openedArticle && (
        <ArticleModal article={openedArticle} onClose={() => setOpenArticleId(null)} />
      )}
    </div>
  );
}

/* =================== ROUTE TITLE =================== */
function routeTitle(r: Route): string {
  switch (r) {
    case "dashboard":    return "Dashboard";
    case "reports":      return "All Reports";
    case "advanced":     return "Advanced Trading";
    case "advancedEdit": return "Advanced Trading — Editor";
    case "updates":      return "Admin Updates";
    case "upload":       return "Upload New Analysis";
    case "manage":       return "Manage Reports";
    case "kelly":        return "Kelly Settings";
    case "users":        return "Users";
  }
}

/* =================== AUTH SCREEN =================== */
function AuthScreen(props: {
  mode: "login" | "register";
  msg: { kind: "err" | "ok"; text: string } | null;
  onSwitch: (m: "login" | "register") => void;
  onLogin: (e: string, p: string) => void;
  onRegister: (fn: string, ln: string, e: string, p: string) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const [firstName, setFirstName] = useState("");
  const [lastName,  setLastName]  = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");

  return (
    <div className="relative z-[1] flex min-h-screen items-center justify-center p-6">
      <button className="theme-toggle absolute right-5 top-5" onClick={props.onToggleTheme} aria-label="Toggle theme">
        <ThemeIcon dark={props.theme === "dark"} />
      </button>
      <div className="auth-card w-full max-w-[440px]">
        <div className="mb-7 flex items-center gap-3">
          <span style={{ color: "var(--text-0)" }}><QuantiaLogo size={40} /></span>
          <div className="brand-wordmark">
            <span className="top">Quantia Club</span>
            <span className="sub">MARKET REPORTS</span>
          </div>
        </div>

        {props.mode === "login" ? (
          <>
            <h2 className="mb-1.5 text-2xl font-bold tracking-tight">Welcome back</h2>
            <p className="mb-7 text-[13px]" style={{ color: "var(--text-2)" }}>Sign in to access your research terminal.</p>
          </>
        ) : (
          <>
            <h2 className="mb-1.5 text-2xl font-bold tracking-tight">Create your account</h2>
            <p className="mb-7 text-[13px]" style={{ color: "var(--text-2)" }}>Get private access to Quantia research.</p>
          </>
        )}

        {props.mode === "register" && (
          <div className="mb-3.5 grid grid-cols-2 gap-2">
            <Field label="First name">
              <input className="input" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Nacho" />
            </Field>
            <Field label="Last name">
              <input className="input" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Aguilar" />
            </Field>
          </div>
        )}

        <Field label="Email">
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@domain.com" />
        </Field>
        <Field label="Password">
          <input className="input" type="password" value={pass} onChange={(e) => setPass(e.target.value)}
                 placeholder={props.mode === "register" ? "Min 6 characters" : "••••••••"}
                 onKeyDown={(e) => {
                   if (e.key === "Enter") {
                     props.mode === "login" ? props.onLogin(email, pass) : props.onRegister(firstName, lastName, email, pass);
                   }
                 }} />
        </Field>
        <button className="btn btn-primary btn-block btn-lg"
                onClick={() => props.mode === "login" ? props.onLogin(email, pass) : props.onRegister(firstName, lastName, email, pass)}>
          {props.mode === "login" ? "Sign in" : "Create account"}
        </button>

        {props.msg && <div className={"auth-msg " + (props.msg.kind === "ok" ? "success" : "")}>{props.msg.text}</div>}

        <div className="divider">or</div>
        <button className="google-btn disabled" type="button" disabled>
          <GoogleSvg /> Google login coming soon
        </button>
        <div className="mt-4 text-center text-[13px]" style={{ color: "var(--text-2)" }}>
          {props.mode === "login" ? (
            <>Don&apos;t have an account?{" "}
              <a className="cursor-pointer font-semibold" style={{ borderBottom: "1px dashed var(--text-3)", color: "var(--text-0)" }}
                 onClick={() => props.onSwitch("register")}>Create one</a>
            </>
          ) : (
            <>Already have an account?{" "}
              <a className="cursor-pointer font-semibold" style={{ borderBottom: "1px dashed var(--text-3)", color: "var(--text-0)" }}
                 onClick={() => props.onSwitch("login")}>Sign in</a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3.5">
      <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text-2)" }}>{label}</label>
      {children}
    </div>
  );
}

/* =================== SIDEBAR =================== */
function Sidebar(props: {
  isAdmin: boolean;
  route: Route;
  onNavigate: (r: Route) => void;
  user: User;
  profile: Profile;
  onLogout: () => void;
  open: boolean;
  onClose: () => void;
}) {
  const { isAdmin, route, onNavigate, user, profile } = props;
  const Item = ({ r, label, icon }: { r: Route; label: string; icon: React.ReactNode }) => (
    <div className={"nav-item " + (route === r ? "active" : "")} onClick={() => onNavigate(r)}>
      {icon}<span>{label}</span>
    </div>
  );
  return (
    <>
      <aside
        className={`sticky top-0 z-10 flex h-screen flex-col border-r p-5 backdrop-blur-xl
          max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:w-[240px] max-md:transition-transform
          ${props.open ? "max-md:translate-x-0" : "max-md:-translate-x-full"}`}
        style={{ background: "var(--bg-sidebar)", borderColor: "var(--border)" }}
      >
        <div className="mb-7 flex items-center gap-3 px-1">
          <span style={{ color: "var(--text-0)" }}><QuantiaLogo size={36} /></span>
          <div className="brand-wordmark">
            <span className="top">Quantia Club</span>
            <span className="sub">MARKET REPORTS</span>
          </div>
        </div>
        <div className="px-3 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--text-3)" }}>Workspace</div>
        <Item r="dashboard" label="Dashboard" icon={<IconGrid />} />
        <Item r="reports"   label="All Reports" icon={<IconDoc />} />
        <Item r="updates"   label="Admin Updates" icon={<IconChat />} />
        <Item r="advanced"  label="Advanced Trading" icon={<IconBook />} />

        {isAdmin && (
          <>
            <div className="px-3 pb-2 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--text-3)" }}>Admin</div>
            <Item r="upload" label="Upload Analysis" icon={<IconUp />} />
            <Item r="manage" label="Manage Reports" icon={<IconList />} />
            <Item r="users"  label="Users" icon={<IconUsers />} />
            <Item r="kelly"  label="Kelly Settings" icon={<IconCog />} />
          </>
        )}

        <div className="mt-auto border-t pt-3" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center gap-2.5 rounded-lg p-2">
            <Avatar size={32} name={profile.name || user.email} url={profile.avatar} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] font-semibold" style={{ color: "var(--text-0)" }}>{profile.name || user.email}</div>
              <div className="text-[10px] uppercase tracking-[0.1em]" style={{ color: "var(--text-3)" }}>
                {isAdmin ? "Administrator" : "Member"}
              </div>
            </div>
          </div>
        </div>
      </aside>
      {props.open && <div className="fixed inset-0 z-[9] bg-black/40 md:hidden" onClick={props.onClose} />}
    </>
  );
}

/* =================== TOPBAR =================== */
function Topbar(props: {
  title: string;
  isAdmin: boolean;
  showPreviewToggle: boolean;
  previewOn: boolean;
  onTogglePreview: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  profile: Profile;
  onProfile: () => void;
  onMenu: () => void;
  profileDropdown: React.ReactNode;
}) {
  return (
    <header
      className="sticky top-0 z-[9] flex items-center justify-between gap-4 border-b px-7 py-4 backdrop-blur-xl max-md:px-5"
      style={{ background: "var(--bg-topbar)", borderColor: "var(--border)" }}
    >
      <div className="flex items-center gap-3">
        <button className="theme-toggle md:hidden" onClick={props.onMenu} aria-label="Open menu">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <h1 className="text-lg font-bold tracking-tight">{props.title}</h1>
      </div>
      <div className="relative flex items-center gap-2.5">
        <span className="badge live">LIVE</span>
        <span className={"badge " + (props.isAdmin ? "admin" : "")}>{props.isAdmin ? "Admin" : "Member"}</span>
        {props.showPreviewToggle && (
          <button className="btn btn-outline px-3 py-1.5 text-[11px]" onClick={props.onTogglePreview}>
            <IconEye />
            <span>{props.previewOn ? "Back to Admin" : "User Preview"}</span>
          </button>
        )}
        <button className="theme-toggle" onClick={props.onToggleTheme} aria-label="Toggle theme">
          <ThemeIcon dark={props.theme === "dark"} />
        </button>
        <button onClick={props.onProfile} aria-label="Profile">
          <Avatar size={32} name={props.profile.name || "U"} url={props.profile.avatar} />
        </button>
        {props.profileDropdown}
      </div>
    </header>
  );
}

/* =================== DASHBOARD =================== */
function Dashboard(props: {
  reports: Report[]; updates: Update[]; risk: RiskProfile; kelly: KellyCfg;
  bankroll: number; profile: Profile; isAdmin: boolean;
  onOpen: (id: string) => void;
  onNavigate: (r: Route) => void;
}) {
  const open = props.reports.filter(r => r.status === "Published" && r.outcome === "Open");
  const all  = props.reports.filter(r => r.status !== "Draft");
  const closed = all.filter(r => r.outcome !== "Open" || r.status === "Closed");
  const won = closed.filter(r => r.outcome === "Won").length;
  const hitRate = closed.length ? `${Math.round((won / closed.length) * 100)}%` : "—";
  const avgEdge = open.length ? `${(open.reduce((s, r) => s + calculateEdge(r.side, r.currentPrice, r.fairValue), 0) / open.length * 100).toFixed(1)}%` : "—";
  const last = [...all].sort((a, b) => b.createdAt - a.createdAt)[0];
  const lastTxt = last ? new Date(last.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—";
  const greetingName = props.profile.firstName || props.profile.name || "analyst";

  return (
    <>
      <PageHeader title={`Welcome back, ${greetingName}.`}
                  sub="Live overview of Quantia research and current open ideas."
                  right={props.isAdmin ? <button className="btn btn-primary" onClick={() => props.onNavigate("upload")}>+ New Analysis</button> : null} />

      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Open Ideas" value={String(open.length)} delta="active research" up />
        <Kpi label="Average Edge" value={avgEdge} delta="vs market price" />
        <Kpi label="Hit Rate" value={hitRate} delta="closed positions" />
        <Kpi label="Last Report" value={lastTxt} delta="latest publication" small />
      </div>

      <Section title="Latest Reports" right={<button className="btn btn-ghost" onClick={() => props.onNavigate("reports")}>View all</button>}>
        <ReportsGrid list={all.slice(0, 6)} risk={props.risk} kelly={props.kelly} bankroll={props.bankroll} onOpen={props.onOpen} emptyMsg="No published reports yet." />
      </Section>

      <Section title="Open Ideas">
        <ReportsGrid list={open} risk={props.risk} kelly={props.kelly} bankroll={props.bankroll} onOpen={props.onOpen} emptyMsg="No open ideas at the moment." />
      </Section>

      <Section title="Closed / Historical">
        <ReportsGrid list={closed} risk={props.risk} kelly={props.kelly} bankroll={props.bankroll} onOpen={props.onOpen} emptyMsg="No closed ideas yet." />
      </Section>

      <Section title="Admin Updates" right={<button className="btn btn-ghost" onClick={() => props.onNavigate("updates")}>View all</button>}>
        <UpdatesFeed items={props.updates.slice(0, 3)} canDelete={false} />
      </Section>
    </>
  );
}

function PageHeader({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 max-md:flex-col max-md:items-start">
      <div>
        <h2 className="mb-1 text-2xl font-bold tracking-tight">{title}</h2>
        {sub && <p className="text-[13px]" style={{ color: "var(--text-2)" }}>{sub}</p>}
      </div>
      {right}
    </div>
  );
}
function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <h3 className="text-base font-bold tracking-tight">{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}
function Kpi({ label, value, delta, up, small }: { label: string; value: string; delta?: string; up?: boolean; small?: boolean }) {
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--text-2)" }}>{label}</div>
      <div className={"font-mono font-bold tracking-tight " + (small ? "text-xl" : "text-[28px]")} style={{ color: "var(--text-0)" }}>{value}</div>
      {delta && (
        <div className={"mt-1.5 flex items-center gap-1 text-[12px]"} style={{ color: up ? "var(--green)" : "var(--text-2)" }}>
          {up ? "▲ " : ""}{delta}
        </div>
      )}
    </div>
  );
}

/* =================== REPORTS GRID + CARD =================== */
function ReportsGrid(props: {
  list: Report[]; risk: RiskProfile; kelly: KellyCfg; bankroll: number;
  onOpen: (id: string) => void; emptyMsg: string;
}) {
  if (!props.list.length) {
    return <div className="empty"><h4>Nothing here yet</h4><div>{props.emptyMsg}</div></div>;
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {props.list.map(r => (
        <ReportCard key={r.id} report={r} risk={props.risk} kelly={props.kelly} bankroll={props.bankroll} onOpen={() => props.onOpen(r.id)} />
      ))}
    </div>
  );
}

function ReportCard({ report: r, risk, kelly, bankroll, onOpen }: {
  report: Report; risk: RiskProfile; kelly: KellyCfg; bankroll: number; onOpen: () => void;
}) {
  const edge = calculateEdge(r.side, r.currentPrice, r.fairValue);
  const k = calculateKelly(r.side, r.currentPrice, r.fairValue);
  const sizing = calculateSuggestedSizing(k, risk, kelly);
  const sizeUsd = bankroll > 0 ? ` · $${(sizing / 100 * bankroll).toFixed(0)}` : "";
  const roi = r.realizedROI != null
    ? r.realizedROI
    : calculateUnrealizedROI(r.entryPrice, r.currentPrice, r.side);
  const prev = (r as any)._prevPrice as number | undefined;
  const flashClass = prev != null
    ? (r.currentPrice > prev ? "flash-up" : r.currentPrice < prev ? "flash-down" : "")
    : "";
  const isPremium = r.access === "Premium";
  const roiCls = roi > 0 ? "up" : roi < 0 ? "down" : "flat";
  const roiSign = roi > 0 ? "+" : "";
  const isClosed = r.status === "Closed" || r.outcome !== "Open";
  const hasFvUpdates = (r.fvUpdates && r.fvUpdates.length > 0);

  return (
    <div className={"report-card " + (isPremium ? "premium" : "")} onClick={onOpen}>
      <div className="mb-2 flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <span className={"terminal-dot " + (isClosed ? "closed" : "")} />
          <div className="text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--text-3)" }}>{r.category || "General"}</div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {isPremium && <span className="badge premium"><Crown /> PREMIUM</span>}
          {hasFvUpdates && <span className="badge fvupdated">FV Updated</span>}
          <span className={"badge " + (r.side === "YES" ? "yes" : "no")}>{r.side}</span>
          <span className={"badge " + (r.outcome === "Open" ? "published" : r.outcome === "Won" ? "yes" : r.outcome === "Lost" ? "no" : "closed")}>{r.outcome}</span>
        </div>
      </div>

      <div className="tradingat mb-3">
        <span className="label">Trading at</span>
        <span className={"value " + flashClass}>{(r.currentPrice * 100).toFixed(1)}%</span>
        <span className={"roi-pill " + roiCls + " ml-auto"}>{roiSign}{(roi * 100).toFixed(1)}% {r.realizedROI != null ? "Realized" : "ROI"}</span>
      </div>

      <h4 className="mb-3 line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight" style={{ color: "var(--text-0)" }}>{r.title}</h4>

      <div className="mb-3.5 grid grid-cols-3 gap-2">
        <div className="metric-stat"><div className="label">Entry</div><div className="value">{(r.entryPrice * 100).toFixed(0)}¢</div></div>
        <div className="metric-stat"><div className="label">Quantia FV</div><div className="value">{(r.fairValue * 100).toFixed(0)}¢</div></div>
        <div className="metric-stat"><div className="label">Edge</div><div className={"value " + (edge >= 0 ? "green" : "red")}>{(edge * 100).toFixed(1)}%</div></div>
      </div>

      <div className="mt-auto flex items-center justify-between gap-2.5 border-t pt-3" style={{ borderColor: "var(--border)" }}>
        <div className="text-[11px]" style={{ color: "var(--text-2)" }}>
          Size: <strong className="font-mono">{sizing.toFixed(2)}%</strong>{sizeUsd} · Res. {formatDate(r.resolutionDate)}
        </div>
        <button className="btn btn-outline px-2.5 py-1.5 text-[11px]" onClick={(e) => { e.stopPropagation(); onOpen(); }}>View</button>
      </div>
    </div>
  );
}

/* =================== REPORTS LIST PAGE =================== */
function ReportsList({ reports, risk, kelly, bankroll, onOpen }: {
  reports: Report[]; risk: RiskProfile; kelly: KellyCfg; bankroll: number; onOpen: (id: string) => void;
}) {
  const all = reports.filter(r => r.status !== "Draft");
  return (
    <>
      <PageHeader title="All Reports" sub={`${all.length} report${all.length === 1 ? "" : "s"} available in the terminal.`} />
      <ReportsGrid list={all} risk={risk} kelly={kelly} bankroll={bankroll} onOpen={onOpen} emptyMsg="No reports published yet." />
    </>
  );
}

/* =================== REPORT MODAL =================== */
function ReportModal({ report: r, isAdmin, risk, kelly, bankroll, onClose, onUpdateFv }: {
  report: Report; isAdmin: boolean; risk: RiskProfile; kelly: KellyCfg; bankroll: number;
  onClose: () => void;
  onUpdateFv: (id: string, newFv: number, comment: string) => void;
}) {
  const edge = calculateEdge(r.side, r.currentPrice, r.fairValue);
  const k = calculateKelly(r.side, r.currentPrice, r.fairValue);
  const sizing = calculateSuggestedSizing(k, risk, kelly);
  const sizeUsd = bankroll > 0 ? ` (~$${(sizing / 100 * bankroll).toFixed(0)})` : "";
  const roi = r.realizedROI != null ? r.realizedROI : calculateUnrealizedROI(r.entryPrice, r.currentPrice, r.side);
  const isPremium = r.access === "Premium";

  const [fvInput, setFvInput] = useState<string>(String(r.fairValue));
  const [fvComment, setFvComment] = useState<string>("");

  function applyFv() {
    const newFv = parseFloat(fvInput);
    if (!Number.isFinite(newFv) || newFv < 0 || newFv > 1) { alert("FV must be between 0 and 1."); return; }
    if (Math.abs(newFv - r.fairValue) < 1e-9) { alert("FV unchanged."); return; }
    if (!fvComment.trim()) { alert("A comment is required when changing FV."); return; }
    onUpdateFv(r.id, newFv, fvComment.trim());
    setFvComment("");
  }

  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="flex items-center justify-between gap-4 border-b px-6 py-5" style={{ borderColor: "var(--border)" }}>
          <h3 className="text-lg font-bold tracking-tight">Research Report</h3>
          <button className="theme-toggle" onClick={onClose} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-5 h-[200px] w-full rounded-2xl border bg-cover bg-center"
               style={{ borderColor: "var(--border)", backgroundImage: r.imageDataUrl ? `url(${r.imageDataUrl})` : "linear-gradient(135deg,#e8e9f3,#dde0ef)" }}>
          </div>
          <div className="mb-2 flex items-center gap-2 text-[22px] font-bold tracking-tight" style={{ color: "var(--text-0)" }}>
            {isPremium && <Crown />} {r.title}
          </div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="badge">{r.category || "General"}</span>
            <span className={"badge " + (r.side === "YES" ? "yes" : "no")}>Side: {r.side}</span>
            <span className={"badge " + (r.outcome === "Open" ? "published" : r.outcome === "Won" ? "yes" : r.outcome === "Lost" ? "no" : "closed")}>{r.outcome}</span>
            {isPremium && <span className="badge premium"><Crown /> PREMIUM</span>}
            {(r.fvUpdates?.length ?? 0) > 0 && <span className="badge fvupdated">FV Updated · {r.fvUpdates!.length}</span>}
            {r.isHistorical && <span className="badge closed">Historical</span>}
            {r.marketUrl && <a className="text-[12px]" style={{ color: "var(--accent-2)", borderBottom: "1px dashed currentColor" }}
                              href={r.marketUrl} target="_blank" rel="noopener noreferrer">Open on Polymarket ↗</a>}
          </div>

          <div className="mb-4 flex flex-wrap items-baseline gap-2.5">
            <div className="text-[12px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--text-2)" }}>Trading at</div>
            <div className="font-mono text-[26px] font-bold" style={{ color: "var(--text-0)" }}>{(r.currentPrice * 100).toFixed(1)}%</div>
            <div className={"roi-pill " + (roi > 0 ? "up" : roi < 0 ? "down" : "flat")}>{roi > 0 ? "+" : ""}{(roi * 100).toFixed(1)}% {r.realizedROI != null ? "Realized" : "Unrealized"} ROI</div>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <DetailMetric label="Entry" value={`${(r.entryPrice * 100).toFixed(0)}¢`} />
            <DetailMetric label="Quantia FV" value={`${(r.fairValue * 100).toFixed(0)}¢`} />
            <DetailMetric label="Edge" value={`${(edge * 100).toFixed(1)}%`} cls={edge >= 0 ? "text-[var(--green)]" : "text-[var(--red)]"} />
            <DetailMetric label="Kelly Sizing" value={`${sizing.toFixed(2)}%${sizeUsd}`} />
          </div>
          <div className="mb-4 text-[12px]" style={{ color: "var(--text-2)" }}>
            Resolution: <span className="font-mono" style={{ color: "var(--text-0)" }}>{formatDate(r.resolutionDate)}</span>
            {r.closedAt && <> · Closed: <span className="font-mono" style={{ color: "var(--text-0)" }}>{formatDate(r.closedAt)}</span></>}
            {" · "} Last price update: <span className="font-mono">{r.lastPriceUpdate ? new Date(r.lastPriceUpdate).toLocaleTimeString() : "—"}</span>
          </div>

          <DetailSection title="Thesis"><p className="whitespace-pre-wrap text-[13.5px] leading-relaxed" style={{ color: "var(--text-1)" }}>{r.thesis || "—"}</p></DetailSection>
          <DetailSection title="Risks"><p className="whitespace-pre-wrap text-[13.5px] leading-relaxed" style={{ color: "var(--text-1)" }}>{r.risks || "—"}</p></DetailSection>

          {(r.fvUpdates?.length ?? 0) > 0 && (
            <DetailSection title="FV Updates">
              <div className="fv-timeline">
                {r.fvUpdates!.map((u, i) => {
                  const delta = (u.newFv - u.oldFv) * 100;
                  return (
                    <div key={i} className="fv-timeline-item">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[13px] font-bold" style={{ color: "var(--text-0)" }}>
                          {(u.oldFv * 100).toFixed(0)}% → {(u.newFv * 100).toFixed(0)}%
                        </span>
                        <span className={"fv-pill " + (delta >= 0 ? "up" : "down")}>{delta >= 0 ? "+" : ""}{delta.toFixed(1)} pts</span>
                        <span className="text-[11px]" style={{ color: "var(--text-3)" }}>{formatDate(u.ts)} · {new Date(u.ts).toLocaleTimeString()}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-[13px] leading-relaxed" style={{ color: "var(--text-1)" }}>{u.comment}</p>
                    </div>
                  );
                })}
              </div>
            </DetailSection>
          )}

          {isAdmin && (
            <DetailSection title="Update FV">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[160px_1fr_auto]">
                <input className="input" type="number" min={0} max={1} step={0.001} value={fvInput} onChange={(e) => setFvInput(e.target.value)} placeholder="New FV (0–1)" />
                <input className="input" type="text" value={fvComment} onChange={(e) => setFvComment(e.target.value)} placeholder="Comment is required" />
                <button className="btn btn-primary" onClick={applyFv}>Save FV update</button>
              </div>
              <div className="mt-1.5 text-[11px]" style={{ color: "var(--text-3)" }}>Saved as a public timeline entry visible to all users.</div>
            </DetailSection>
          )}

          <div className="mt-6 rounded-2xl border p-3.5 text-[11.5px] leading-relaxed"
               style={{ background: "rgba(217,119,6,0.06)", borderColor: "rgba(217,119,6,0.22)", color: "var(--amber)" }}>
            <strong>Disclaimer.</strong> Quantia Club is independent research, not investment advice. Prediction markets carry substantial risk including total loss of capital. Sizing recommendations are based on the Kelly criterion adjusted for your selected risk profile and are illustrative only. You are solely responsible for your decisions.
          </div>
        </div>
        <div className="flex justify-end gap-2.5 border-t px-6 py-4" style={{ background: "var(--bg-2)", borderColor: "var(--border)" }}>
          {r.marketUrl && <a className="btn btn-outline" href={r.marketUrl} target="_blank" rel="noopener noreferrer">View on Polymarket</a>}
          <button className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
function DetailMetric({ label, value, cls }: { label: string; value: string; cls?: string }) {
  return (
    <div className="metric-box">
      <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-3)" }}>{label}</div>
      <div className={"font-mono text-lg font-semibold " + (cls || "")} style={{ color: cls ? undefined : "var(--text-0)" }}>{value}</div>
    </div>
  );
}
function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h5 className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--text-2)" }}>
        <span className="block h-3 w-[3px] rounded" style={{ background: "var(--accent-grad)" }} />
        {title}
      </h5>
      {children}
    </div>
  );
}

/* =================== UPLOAD PAGE =================== */
function UploadPage(props: {
  editing: Report | null;
  onCancel: () => void;
  onSave: (r: Report) => void;
  onDelete: (id: string) => void;
}) {
  const r = props.editing;
  const [historical, setHistorical] = useState<boolean>(!!r?.isHistorical);

  const [marketUrl, setMarketUrl] = useState(r?.marketUrl || "");
  const [title,     setTitle]     = useState(r?.title || "");
  const [category,  setCategory]  = useState(r?.category || "");
  const [side,      setSide]      = useState<Side>(r?.side || "YES");
  const [fv,        setFv]        = useState<string>(r ? String(r.fairValue) : "");
  const [resolution,setResolution]= useState(r?.resolutionDate || "");
  const [thesis,    setThesis]    = useState(r?.thesis || "");
  const [risks,     setRisks]     = useState(r?.risks || "");
  const [access,    setAccess]    = useState<Access>(r?.access || "Free");
  const [status,    setStatus]    = useState<Status>(r?.status || "Draft");
  const [outcome,   setOutcome]   = useState<Outcome>(r?.outcome || "Open");
  const [imageDataUrl, setImageDataUrl] = useState(r?.imageDataUrl || "");

  // Detected from API (READ-ONLY for current price in normal mode)
  const [eventSlug,  setEventSlug]  = useState<string | null>(r?.eventSlug || null);
  const [marketSlug, setMarketSlug] = useState<string | null>(r?.marketSlug || null);
  const [tokenIdYes, setTokenIdYes] = useState<string | null>(r?.tokenIdYes || null);
  const [tokenIdNo,  setTokenIdNo]  = useState<string | null>(r?.tokenIdNo  || null);
  const [livePriceYes, setLivePriceYes] = useState<number | null>(r?.livePriceYes ?? null);
  const [livePriceNo,  setLivePriceNo]  = useState<number | null>(r?.livePriceNo  ?? null);

  // Historical-only manual fields
  const [manualEntry, setManualEntry] = useState<string>(r?.entryPrice != null ? String(r.entryPrice) : "");
  const [manualExit,  setManualExit]  = useState<string>(r?.exitPrice  != null ? String(r.exitPrice)  : "");
  const [manualROI,   setManualROI]   = useState<string>(r?.realizedROI != null ? String(r.realizedROI) : "");
  const [pubDate,     setPubDate]     = useState<string>(r?.createdAt ? new Date(r.createdAt).toISOString().slice(0, 10) : "");
  const [closedDate,  setClosedDate]  = useState<string>(r?.closedAt ? new Date(r.closedAt).toISOString().slice(0, 10) : "");

  const [fetchLog, setFetchLog] = useState<{ kind: "info" | "ok" | "warn" | "err"; lines: string[] } | null>(null);
  const [fetching, setFetching] = useState(false);

  const sidePrice = side === "YES" ? livePriceYes : livePriceNo;

  async function handleFetch() {
    setFetchLog({ kind: "info", lines: ["Resolving market via Vercel API route…"] });
    setFetching(true);
    try {
      const slugs = extractSlugsFromUrl(marketUrl);
      if (!slugs.eventSlug && !slugs.marketSlug) {
        setFetchLog({ kind: "err", lines: ["Could not extract slug from URL.", "Expected: polymarket.com/event/<event>[/<market>]"] });
        setFetching(false); return;
      }
      const lines: string[] = [];
      lines.push(`• Event slug : ${slugs.eventSlug || "—"}`);
      lines.push(`• Market slug: ${slugs.marketSlug || "—"}`);
      lines.push(`• Calling /api/polymarket…`);
      setFetchLog({ kind: "info", lines: [...lines] });

      const resolved = await resolveMarket(marketUrl);
      (resolved.debug?.attempts || []).forEach(a => lines.push("   - " + a));
      lines.push(`✓ Source: ${resolved.source}`);
      lines.push(`• Question: ${resolved.market.question || "—"}`);
      lines.push(`• Outcomes: ${JSON.stringify(resolved.market.outcomes)}`);
      lines.push(`• Token YES: ${resolved.yes.tokenId ? resolved.yes.tokenId.slice(0, 18) + "…" : "—"}  gamma=${resolved.yes.gammaPrice ?? "—"}`);
      lines.push(`• Token NO : ${resolved.no.tokenId ? resolved.no.tokenId.slice(0, 18) + "…" : "—"}  gamma=${resolved.no.gammaPrice ?? "—"}`);
      lines.push(`• Querying live CLOB prices…`);
      setFetchLog({ kind: "info", lines: [...lines] });

      const pair = await fetchClobPair(resolved.yes.tokenId, resolved.no.tokenId);
      const liveY = pair.yes ?? resolved.yes.gammaPrice;
      const liveN = pair.no  ?? resolved.no.gammaPrice;
      lines.push(`• CLOB YES: ${pair.yes ?? "n/a (using Gamma)"}`);
      lines.push(`• CLOB NO : ${pair.no  ?? "n/a (using Gamma)"}`);
      lines.push(`• Last updated: ${new Date().toLocaleTimeString()}`);
      lines.push(""); lines.push("✓ Form populated with live data.");
      setFetchLog({ kind: "ok", lines });

      setEventSlug(resolved.eventSlug);
      setMarketSlug(resolved.marketSlug || resolved.market.slug);
      setTokenIdYes(resolved.yes.tokenId);
      setTokenIdNo(resolved.no.tokenId);
      setLivePriceYes(liveY);
      setLivePriceNo(liveN);
      if (resolved.market.question && !title) setTitle(resolved.market.question);
      if (resolved.market.category && !category) setCategory(resolved.market.category);
      if (resolved.market.endDate && !resolution) setResolution(String(resolved.market.endDate).slice(0, 10));
      if (resolved.market.image && !imageDataUrl) setImageDataUrl(resolved.market.image);
    } catch (err: any) {
      const lines: string[] = [];
      lines.push(`✗ Failed: ${err?.message || "unknown"}`);
      (err?.debug?.attempts || []).forEach((a: string) => lines.push("   - " + a));
      lines.push("Try another URL, or check Vercel server logs.");
      setFetchLog({ kind: "err", lines });
    } finally { setFetching(false); }
  }

  async function handleSave(forced?: Status) {
    if (!title.trim()) { alert("Title is required."); return; }
    const fvNum = parseFloat(fv);
    if (!Number.isFinite(fvNum) || fvNum < 0 || fvNum > 1) { alert("Fair Value must be between 0 and 1."); return; }
    const existing = r;

    if (historical) {
      // Historical/closed report — manual values
      const entryNum = parseFloat(manualEntry);
      if (!Number.isFinite(entryNum) || entryNum < 0 || entryNum > 1) { alert("Entry price (0–1) is required for historical reports."); return; }
      const exitNum = manualExit !== "" ? parseFloat(manualExit) : NaN;
      const roiNum  = manualROI !== ""  ? parseFloat(manualROI)  : NaN;
      const realizedROI = Number.isFinite(roiNum) ? roiNum
                       : Number.isFinite(exitNum) ? (exitNum - entryNum) / entryNum
                       : 0;
      const created = pubDate ? new Date(pubDate).getTime() : (existing?.createdAt || Date.now());
      const closed  = closedDate ? new Date(closedDate).getTime() : (existing?.closedAt || Date.now());
      const newReport: Report = {
        id: existing?.id || ("rpt_" + Date.now()),
        marketUrl,
        eventSlug: eventSlug || null,
        marketSlug: marketSlug || null,
        tokenIdYes: tokenIdYes || null,
        tokenIdNo:  tokenIdNo  || null,
        livePriceYes: null, livePriceNo: null,
        title, category: category || "General", side,
        entryPrice: entryNum,
        currentPrice: Number.isFinite(exitNum) ? exitNum : entryNum,
        fairValue: fvNum,
        exitPrice: Number.isFinite(exitNum) ? exitNum : null,
        realizedROI,
        resolutionDate: resolution,
        closedAt: closed,
        thesis, risks,
        imageDataUrl,
        access, status: forced || (status === "Draft" ? "Closed" : status),
        outcome: outcome === "Open" ? "Won" : outcome,
        isHistorical: true,
        createdAt: created,
        lastPriceUpdate: 0,
        fvUpdates: existing?.fvUpdates || []
      };
      props.onSave(newReport);
      return;
    }

    if (!marketUrl.trim()) { alert("Market URL is required (live price comes from Polymarket)."); return; }

    let priceYes = livePriceYes, priceNo = livePriceNo;
    let _tokenY = tokenIdYes, _tokenN = tokenIdNo;
    let _evSlug = eventSlug, _mkSlug = marketSlug;
    let _img = imageDataUrl;
    if (priceYes == null && priceNo == null) {
      try {
        const resolved = await resolveMarket(marketUrl);
        _evSlug = resolved.eventSlug;
        _mkSlug = resolved.marketSlug || resolved.market.slug;
        _tokenY = resolved.yes.tokenId; _tokenN = resolved.no.tokenId;
        const pair = await fetchClobPair(_tokenY, _tokenN);
        priceYes = pair.yes ?? resolved.yes.gammaPrice;
        priceNo  = pair.no  ?? resolved.no.gammaPrice;
        if (!_img && resolved.market.image) _img = resolved.market.image;
      } catch {
        alert("Could not fetch live price from Polymarket. Click Fetch Live first.");
        return;
      }
    }
    const livePrice = side === "YES" ? priceYes : priceNo;
    if (livePrice == null) {
      alert("Live price for the selected side is unavailable. Click Fetch Live and try again.");
      return;
    }

    const newReport: Report = {
      id: existing?.id || ("rpt_" + Date.now()),
      marketUrl,
      eventSlug: _evSlug, marketSlug: _mkSlug,
      tokenIdYes: _tokenY, tokenIdNo: _tokenN,
      livePriceYes: priceYes, livePriceNo: priceNo,
      title, category: category || "General", side,
      entryPrice: existing?.entryPrice ?? livePrice,
      currentPrice: livePrice,
      fairValue: fvNum,
      exitPrice: null,
      realizedROI: null,
      resolutionDate: resolution,
      closedAt: null,
      thesis, risks,
      imageDataUrl: _img || "",
      access,
      status: forced || status,
      outcome,
      isHistorical: false,
      createdAt: existing?.createdAt || Date.now(),
      lastPriceUpdate: Date.now(),
      fvUpdates: existing?.fvUpdates || []
    };
    props.onSave(newReport);
  }

  const tradingAt = sidePrice != null ? `${(sidePrice * 100).toFixed(1)}%` : "—";

  return (
    <>
      <PageHeader title={r ? "Edit Analysis" : "Upload New Analysis"}
                  sub={r ? "Update an existing report." : "Live price is auto-detected from Polymarket. Toggle Historical to enter manual data for past closed trades."} />
      <div className="card max-w-[920px] p-6">
        {/* Historical toggle */}
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border p-3"
             style={{ borderColor: "var(--border)", background: historical ? "rgba(217,119,6,0.06)" : "var(--bg-metric)" }}>
          <div>
            <div className="text-[13px] font-semibold" style={{ color: "var(--text-0)" }}>Historical closed report</div>
            <div className="text-[11px]" style={{ color: "var(--text-2)" }}>
              When ON, manual entry/exit/ROI and backdated fields are allowed. When OFF, prices come from Polymarket live.
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={historical} onChange={(e) => setHistorical(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
            <span className="text-[12px] font-semibold" style={{ color: historical ? "var(--amber)" : "var(--text-2)" }}>{historical ? "ON" : "OFF"}</span>
          </label>
        </div>

        {/* URL + fetch (live mode) */}
        {!historical && (
          <div className="mb-4">
            <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text-2)" }}>Polymarket URL</label>
            <div className="flex gap-2">
              <input className="input" type="url" value={marketUrl} onChange={(e) => setMarketUrl(e.target.value)}
                     placeholder="https://polymarket.com/event/<event>/<market>" />
              <button className="btn btn-outline" onClick={handleFetch} disabled={fetching}>{fetching ? "Fetching…" : "Fetch Live"}</button>
            </div>
            {fetchLog && (
              <div className={"fetch-status " + fetchLog.kind} style={{ marginTop: 8 }}>
                <div className="mb-1.5 font-semibold">Polymarket API trace</div>
                <pre>{fetchLog.lines.join("\n")}</pre>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-baseline gap-3 rounded-xl border p-3" style={{ borderColor: "var(--border)", background: "var(--bg-metric)" }}>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--text-3)" }}>Trading at ({side})</span>
              <span className="font-mono text-2xl font-bold" style={{ color: "var(--text-0)" }}>{tradingAt}</span>
              {livePriceYes != null && <span className="badge yes">YES {(livePriceYes * 100).toFixed(1)}¢</span>}
              {livePriceNo  != null && <span className="badge no">NO {(livePriceNo  * 100).toFixed(1)}¢</span>}
              <span className="ml-auto text-[11px]" style={{ color: "var(--text-3)" }}>Auto-detected. Admin cannot edit price manually.</span>
            </div>
          </div>
        )}

        {historical && (
          <div className="mb-4">
            <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text-2)" }}>Polymarket URL (optional)</label>
            <input className="input" type="url" value={marketUrl} onChange={(e) => setMarketUrl(e.target.value)}
                   placeholder="https://polymarket.com/event/..." />
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FieldFull label="Market title">
            <input className="input" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Will X happen by Y?" />
          </FieldFull>

          <FieldFull label="Category">
            <input className="input" type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Crypto, Politics, Sports..." />
          </FieldFull>

          <FieldFull label="Recommended side">
            <select className="select" value={side} onChange={(e) => setSide(e.target.value as Side)}>
              <option value="YES">YES</option>
              <option value="NO">NO</option>
            </select>
          </FieldFull>

          <FieldFull label={`Fair value for ${side} (0–1)`}>
            <input className="input" type="number" min={0} max={1} step={0.001} value={fv}
                   onChange={(e) => setFv(e.target.value)} placeholder="e.g. 0.58" />
          </FieldFull>

          {historical && (
            <>
              <FieldFull label="Entry price (0–1)">
                <input className="input" type="number" min={0} max={1} step={0.001} value={manualEntry}
                       onChange={(e) => setManualEntry(e.target.value)} placeholder="e.g. 0.42" />
              </FieldFull>
              <FieldFull label="Exit / resolution price (0–1)">
                <input className="input" type="number" min={0} max={1} step={0.001} value={manualExit}
                       onChange={(e) => setManualExit(e.target.value)} placeholder="e.g. 0.91" />
              </FieldFull>
              <FieldFull label="Realized ROI (decimal, optional)">
                <input className="input" type="number" step={0.0001} value={manualROI}
                       onChange={(e) => setManualROI(e.target.value)} placeholder="0.85 = +85%" />
              </FieldFull>
              <FieldFull label="Published date">
                <input className="input" type="date" value={pubDate} onChange={(e) => setPubDate(e.target.value)} />
              </FieldFull>
              <FieldFull label="Closed date">
                <input className="input" type="date" value={closedDate} onChange={(e) => setClosedDate(e.target.value)} />
              </FieldFull>
            </>
          )}

          <FieldFull label="Resolution date">
            <input className="input" type="date" value={resolution} onChange={(e) => setResolution(e.target.value)} />
          </FieldFull>

          <FieldFull label="Access type">
            <select className="select" value={access} onChange={(e) => setAccess(e.target.value as Access)}>
              <option value="Free">Free</option>
              <option value="Premium">Premium</option>
            </select>
          </FieldFull>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text-2)" }}>Thesis</label>
            <textarea className="textarea" value={thesis} onChange={(e) => setThesis(e.target.value)} placeholder="Core argument…" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text-2)" }}>Risks</label>
            <textarea className="textarea" value={risks} onChange={(e) => setRisks(e.target.value)} placeholder="Key risks to monitor…" />
          </div>

          <FieldFull label="Status">
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
              <option value="Closed">Closed</option>
            </select>
          </FieldFull>

          <FieldFull label="Outcome">
            <select className="select" value={outcome} onChange={(e) => setOutcome(e.target.value as Outcome)}>
              <option value="Open">Open</option>
              <option value="Won">Won</option>
              <option value="Lost">Lost</option>
              <option value="Invalid">Invalid</option>
            </select>
          </FieldFull>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text-2)" }}>Image (drag, paste, or upload — then crop)</label>
            <ImageCropper value={imageDataUrl} onChange={setImageDataUrl} />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button className="btn btn-primary" onClick={() => handleSave(historical ? "Closed" : "Published")}>
            {historical ? "Save Historical Report" : "Publish Analysis"}
          </button>
          {!historical && <button className="btn btn-ghost" onClick={() => handleSave("Draft")}>Save Draft</button>}
          {r && <button className="btn btn-danger" onClick={() => props.onDelete(r.id)}>Delete</button>}
          <button className="btn btn-outline" onClick={props.onCancel}>Cancel</button>
        </div>
      </div>
    </>
  );
}
function FieldFull({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text-2)" }}>{label}</label>
      {children}
    </div>
  );
}

/* =================== MANAGE PAGE =================== */
function ManagePage(props: {
  reports: Report[];
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}) {
  const list = [...props.reports].sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <PageHeader title="Manage Reports"
                  sub={`${list.length} report${list.length === 1 ? "" : "s"} · drafts, published and historical.`}
                  right={<button className="btn btn-primary" onClick={props.onNew}>+ New Analysis</button>} />
      <div className="card overflow-hidden">
        {list.length === 0 ? (
          <div className="empty"><h4>No reports yet</h4><div>Click &quot;+ New Analysis&quot; to create your first one.</div></div>
        ) : (
          <div>
            <div className="grid grid-cols-[2fr_1fr_1fr_1fr_1.2fr_1.5fr] items-center gap-3 px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider max-md:hidden"
                 style={{ background: "var(--bg-input)", color: "var(--text-2)" }}>
              <div>Title</div><div>Category</div><div>Side</div><div>Edge / ROI</div><div>Status</div><div className="text-right">Actions</div>
            </div>
            {list.map(r => {
              const edge = calculateEdge(r.side, r.currentPrice, r.fairValue);
              const roi  = r.realizedROI;
              return (
                <div key={r.id} className="grid grid-cols-[2fr_1fr_1fr_1fr_1.2fr_1.5fr] items-center gap-3 px-5 py-3.5 text-[13px] max-md:grid-cols-1"
                     style={{ borderTop: "1px solid var(--border)" }}>
                  <div className="font-semibold" style={{ color: "var(--text-0)" }}>
                    {r.access === "Premium" && <Crown />} {r.title}
                    {r.isHistorical && <span className="badge closed ml-2">Historical</span>}
                  </div>
                  <div style={{ color: "var(--text-2)" }}>{r.category || "—"}</div>
                  <div><span className={"badge " + (r.side === "YES" ? "yes" : "no")}>{r.side}</span></div>
                  <div className="font-mono" style={{ color: roi != null ? (roi >= 0 ? "var(--green)" : "var(--red)") : (edge >= 0 ? "var(--green)" : "var(--red)") }}>
                    {roi != null ? `${(roi * 100).toFixed(1)}% ROI` : `${(edge * 100).toFixed(1)}%`}
                  </div>
                  <div><span className={"badge " + (r.status === "Published" ? "published" : r.status === "Draft" ? "draft" : "closed")}>{r.status}</span></div>
                  <div className="flex justify-end gap-1.5 max-md:justify-start">
                    <button className="btn btn-outline px-2.5 py-1.5 text-[11px]" onClick={() => props.onOpen(r.id)}>View</button>
                    <button className="btn btn-ghost px-2.5 py-1.5 text-[11px]" onClick={() => props.onEdit(r.id)}>Edit</button>
                    <button className="btn btn-danger px-2.5 py-1.5 text-[11px]" onClick={() => props.onDelete(r.id)}>Delete</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

/* =================== KELLY PAGE =================== */
function KellyPage({ kelly, onChange, onReset }: {
  kelly: KellyCfg; onChange: (k: KellyCfg) => void; onReset: () => void;
}) {
  function update(p: keyof KellyCfg, field: "mult" | "cap", value: number) {
    onChange({ ...kelly, [p]: { ...kelly[p], [field]: value } });
  }
  return (
    <>
      <PageHeader title="Kelly Settings" sub="Configure risk multipliers and max position caps for each profile."
                  right={<button className="btn btn-ghost" onClick={onReset}>Reset defaults</button>} />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {(["conservative", "balanced", "aggressive"] as const).map(p => (
          <div key={p} className="card p-5">
            <h4 className="mb-3 flex items-center gap-2 text-sm font-bold" style={{ color: "var(--text-0)" }}>
              <span className={"h-2 w-2 rounded-full " + (p === "conservative" ? "bg-[#0ea5e9]" : p === "balanced" ? "bg-[var(--accent)]" : "bg-[var(--amber)]")} />
              {capitalize(p)}
            </h4>
            <div className="mb-3">
              <label className="mb-1.5 block text-[12px]" style={{ color: "var(--text-2)" }}>Kelly multiplier</label>
              <input className="input" type="number" min={0} max={1} step={0.01}
                     value={kelly[p].mult}
                     onChange={(e) => update(p, "mult", parseFloat(e.target.value) || 0)} />
            </div>
            <div>
              <label className="mb-1.5 block text-[12px]" style={{ color: "var(--text-2)" }}>Max position cap (% bankroll)</label>
              <input className="input" type="number" min={0} max={100} step={0.1}
                     value={kelly[p].cap}
                     onChange={(e) => update(p, "cap", parseFloat(e.target.value) || 0)} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* =================== UPDATES PAGE =================== */
function UpdatesPage(props: {
  isAdmin: boolean; updates: Update[]; profile: Profile; userEmail: string;
  onPost: (text: string) => void; onDelete: (id: string) => void;
}) {
  const [text, setText] = useState("");
  return (
    <>
      <PageHeader title="Admin Updates" sub="General desk commentary and announcements. (FV revisions live inside each report.)" />
      {props.isAdmin && (
        <div className="card mb-4 max-w-[760px] p-4">
          <textarea className="textarea mb-2.5" placeholder="Share a general update or note…"
                    value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex justify-end">
            <button className="btn btn-primary" disabled={!text.trim()} onClick={() => { props.onPost(text.trim()); setText(""); }}>
              Publish update
            </button>
          </div>
        </div>
      )}
      <div className="max-w-[760px]">
        <UpdatesFeed items={props.updates} canDelete={props.isAdmin} onDelete={props.onDelete} />
      </div>
    </>
  );
}
function UpdatesFeed({ items, canDelete, onDelete }: { items: Update[]; canDelete: boolean; onDelete?: (id: string) => void }) {
  if (!items.length) {
    return <div className="empty"><h4>No updates yet</h4><div>Updates published by Quantia admin will appear here.</div></div>;
  }
  return (
    <div className="flex flex-col gap-3">
      {[...items].sort((a, b) => b.ts - a.ts).map(u => (
        <div key={u.id} className="card flex items-start gap-3 p-3.5">
          <Avatar size={36} name={u.authorName} url={u.avatar} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center gap-2 text-[11px]" style={{ color: "var(--text-3)" }}>
              <strong className="text-[12px] font-semibold" style={{ color: "var(--text-0)" }}>{u.authorName || "Admin"}</strong>
              <span className="badge admin px-1.5 py-0.5 text-[9px]">ADMIN</span>
              <span>·</span><span>{timeAgo(u.ts)}</span>
            </div>
            <div className="whitespace-pre-wrap break-words text-[13px] leading-relaxed" style={{ color: "var(--text-1)" }}>{u.text}</div>
          </div>
          {canDelete && onDelete && (
            <button className="btn btn-danger px-2.5 py-1 text-[11px]" onClick={() => onDelete(u.id)}>Delete</button>
          )}
        </div>
      ))}
    </div>
  );
}

/* =================== ADVANCED TRADING (articles) =================== */
function AdvancedTrading(props: {
  isAdmin: boolean;
  articles: Article[];
  onOpen: (id: string) => void;
  onNew: () => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const list = props.articles
    .filter(a => props.isAdmin || a.status === "Published")
    .sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <PageHeader title="Advanced Trading"
                  sub="Educational articles, frameworks and trading deep-dives published by Quantia."
                  right={props.isAdmin ? <button className="btn btn-primary" onClick={props.onNew}>+ New Article</button> : null} />
      {list.length === 0 ? (
        <div className="empty"><h4>No articles yet</h4><div>Educational pieces published by admin will appear here.</div></div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map(a => {
            const wpm = 220;
            const words = (a.body || "").trim().split(/\s+/).length;
            const minutes = Math.max(1, Math.round(words / wpm));
            return (
              <div key={a.id} className="article-card" onClick={() => props.onOpen(a.id)}>
                <div className="img" style={{ backgroundImage: a.imageDataUrl ? `url(${a.imageDataUrl})` : "linear-gradient(135deg,#e8e9f3,#dde0ef)" }} />
                <div className="body">
                  <div className="flex items-center gap-2">
                    <span className="badge">{a.category || "Trading"}</span>
                    {a.status !== "Published" && <span className="badge draft">{a.status}</span>}
                    <span className="ml-auto text-[11px]" style={{ color: "var(--text-3)" }}>{minutes} min read</span>
                  </div>
                  <h4 className="text-[15px] font-bold leading-snug" style={{ color: "var(--text-0)" }}>{a.title}</h4>
                  <p className="line-clamp-2 text-[12.5px] leading-relaxed" style={{ color: "var(--text-2)" }}>{a.body}</p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    <span className="text-[11px]" style={{ color: "var(--text-3)" }}>{formatDate(a.createdAt)}</span>
                    {props.isAdmin && (
                      <div className="flex gap-1.5">
                        <button className="btn btn-ghost px-2 py-1 text-[11px]" onClick={(e) => { e.stopPropagation(); props.onEdit(a.id); }}>Edit</button>
                        <button className="btn btn-danger px-2 py-1 text-[11px]" onClick={(e) => { e.stopPropagation(); props.onDelete(a.id); }}>Delete</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function ArticleEditor(props: {
  editing: Article | null;
  onCancel: () => void;
  onSave: (a: Article) => void;
}) {
  const a = props.editing;
  const [title, setTitle] = useState(a?.title || "");
  const [category, setCategory] = useState(a?.category || "Trading");
  const [body, setBody] = useState(a?.body || "");
  const [imageDataUrl, setImageDataUrl] = useState(a?.imageDataUrl || "");
  const [status, setStatus] = useState<"Draft" | "Published">(a?.status || "Draft");

  function save(forced?: "Draft" | "Published") {
    if (!title.trim()) { alert("Title is required."); return; }
    const out: Article = {
      id: a?.id || ("art_" + Date.now()),
      title, category, body, imageDataUrl,
      status: forced || status,
      createdAt: a?.createdAt || Date.now()
    };
    props.onSave(out);
  }

  return (
    <>
      <PageHeader title={a ? "Edit Article" : "New Article"} sub="Educational / trading deep-dive content." />
      <div className="card max-w-[920px] p-6">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <FieldFull label="Title">
            <input className="input" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Article title" />
          </FieldFull>
          <FieldFull label="Category">
            <input className="input" type="text" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Trading, Risk, Market structure…" />
          </FieldFull>
          <FieldFull label="Status">
            <select className="select" value={status} onChange={(e) => setStatus(e.target.value as any)}>
              <option value="Draft">Draft</option>
              <option value="Published">Published</option>
            </select>
          </FieldFull>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[12px]" style={{ color: "var(--text-2)" }}>Body</label>
            <textarea className="textarea" style={{ minHeight: 220 }} value={body} onChange={(e) => setBody(e.target.value)}
                      placeholder="Write your article here. Plain text with line breaks." />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[12px]" style={{ color: "var(--text-2)" }}>Featured image</label>
            <ImageCropper value={imageDataUrl} onChange={setImageDataUrl} />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button className="btn btn-primary" onClick={() => save("Published")}>Publish</button>
          <button className="btn btn-ghost" onClick={() => save("Draft")}>Save Draft</button>
          <button className="btn btn-outline" onClick={props.onCancel}>Cancel</button>
        </div>
      </div>
    </>
  );
}

function ArticleModal({ article: a, onClose }: { article: Article; onClose: () => void }) {
  const wpm = 220;
  const words = (a.body || "").trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / wpm));
  return (
    <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="flex items-center justify-between gap-4 border-b px-6 py-5" style={{ borderColor: "var(--border)" }}>
          <h3 className="text-lg font-bold tracking-tight">Advanced Trading</h3>
          <button className="theme-toggle" onClick={onClose} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-5 h-[220px] w-full rounded-2xl border bg-cover bg-center"
               style={{ borderColor: "var(--border)", backgroundImage: a.imageDataUrl ? `url(${a.imageDataUrl})` : "linear-gradient(135deg,#e8e9f3,#dde0ef)" }} />
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="badge">{a.category || "Trading"}</span>
            <span className="text-[12px]" style={{ color: "var(--text-3)" }}>{formatDate(a.createdAt)}</span>
            <span className="text-[12px]" style={{ color: "var(--text-3)" }}>· {minutes} min read</span>
          </div>
          <h2 className="mb-4 text-[24px] font-bold leading-tight tracking-tight" style={{ color: "var(--text-0)" }}>{a.title}</h2>
          <article className="whitespace-pre-wrap text-[14.5px] leading-relaxed" style={{ color: "var(--text-1)" }}>{a.body}</article>
        </div>
      </div>
    </div>
  );
}

/* =================== USERS PAGE (admin) =================== */
function UsersPage({ users }: { users: StoredUser[] }) {
  const today0 = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }, []);
  const sevenDaysAgo = today0 - 6 * 86_400_000;
  const total = users.length;
  const newToday = users.filter(u => u.createdAt >= today0).length;
  const new7d   = users.filter(u => u.createdAt >= sevenDaysAgo).length;
  const active  = users.filter(u => u.lastLogin && (Date.now() - u.lastLogin) < 30 * 86_400_000).length;
  const byRisk = {
    conservative: users.filter(u => (u.riskProfile || "balanced") === "conservative").length,
    balanced:     users.filter(u => (u.riskProfile || "balanced") === "balanced").length,
    aggressive:   users.filter(u => (u.riskProfile || "balanced") === "aggressive").length
  };

  // 14-day chart: bucket users by createdAt date
  const days: { label: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today0 - i * 86_400_000);
    const start = d.getTime();
    const end = start + 86_400_000;
    const count = users.filter(u => u.createdAt >= start && u.createdAt < end).length;
    days.push({ label: `${d.getMonth() + 1}/${d.getDate()}`, count });
  }
  const max = Math.max(1, ...days.map(d => d.count));

  return (
    <>
      <PageHeader title="Users" sub="Registered members of Quantia Club." />
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Kpi label="Total users" value={String(total)} />
        <Kpi label="New today" value={String(newToday)} up={newToday > 0} delta={newToday > 0 ? "vs yesterday" : ""} />
        <Kpi label="New (7 days)" value={String(new7d)} />
        <Kpi label="Active (30d)" value={String(active)} delta="logged in recently" />
      </div>

      <Section title="Sign-ups (last 14 days)">
        <div className="card p-4">
          <div className="users-chart">
            {days.map((d, i) => (
              <div key={i} className="bar"
                   data-empty={d.count === 0 ? "1" : "0"}
                   style={{ height: `${(d.count / max) * 100}%` }}
                   title={`${d.label}: ${d.count}`} />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px]" style={{ color: "var(--text-3)" }}>
            <span>{days[0].label}</span>
            <span>{days[Math.floor(days.length / 2)].label}</span>
            <span>{days[days.length - 1].label}</span>
          </div>
        </div>
      </Section>

      <Section title="By risk profile">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Kpi label="Conservative" value={String(byRisk.conservative)} />
          <Kpi label="Balanced"     value={String(byRisk.balanced)} />
          <Kpi label="Aggressive"   value={String(byRisk.aggressive)} />
        </div>
      </Section>

      <Section title="Members">
        <div className="card overflow-hidden">
          <div className="grid grid-cols-[1.5fr_2fr_1fr_1fr_1fr_1fr] items-center gap-3 px-5 py-3.5 text-[11px] font-semibold uppercase tracking-wider max-md:hidden"
               style={{ background: "var(--bg-input)", color: "var(--text-2)" }}>
            <div>Name</div><div>Email</div><div>Joined</div><div>Risk</div><div>Bankroll</div><div>Last login</div>
          </div>
          {users.length === 0 && <div className="empty"><h4>No users yet</h4><div>Members will appear here as they register.</div></div>}
          {[...users].sort((a, b) => b.createdAt - a.createdAt).map(u => (
            <div key={u.email}
                 className="grid grid-cols-[1.5fr_2fr_1fr_1fr_1fr_1fr] items-center gap-3 px-5 py-3.5 text-[13px] max-md:grid-cols-1"
                 style={{ borderTop: "1px solid var(--border)" }}>
              <div className="flex items-center gap-2">
                <Avatar size={28} name={u.firstName || u.email} url={u.avatar} />
                <span className="font-semibold" style={{ color: "var(--text-0)" }}>
                  {`${u.firstName} ${u.lastName}`.trim() || u.email.split("@")[0]}
                </span>
                {u.role === "admin" && <span className="badge admin">ADMIN</span>}
              </div>
              <div className="truncate" style={{ color: "var(--text-2)" }}>{u.email}</div>
              <div className="font-mono text-[12px]" style={{ color: "var(--text-2)" }}>{formatDate(u.createdAt)}</div>
              <div><span className="badge">{capitalize(u.riskProfile || "balanced")}</span></div>
              <div className="font-mono text-[12px]" style={{ color: "var(--text-2)" }}>{u.bankroll ? `$${(u.bankroll).toLocaleString()}` : "—"}</div>
              <div className="font-mono text-[12px]" style={{ color: "var(--text-2)" }}>{u.lastLogin ? timeAgo(u.lastLogin) : "—"}</div>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
