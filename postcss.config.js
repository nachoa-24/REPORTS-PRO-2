"use client";

import type {
  Report, User, Profile, Update, KellyCfg, RiskProfile,
  StoredUser, Article
} from "./types";
import { DEFAULT_KELLY } from "./kelly";

const KEYS = {
  USERS:    "quantia_users",
  SESSION:  "quantia_session",
  REPORTS:  "quantia_reports",
  RISK:     "quantia_risk",
  BANKROLL: "quantia_bankroll",
  KELLY:    "quantia_kelly_settings",
  THEME:    "quantia_theme",
  UPDATES:  "quantia_updates",
  ARTICLES: "quantia_articles",
  PROFILE:  "quantia_profile_"
} as const;

const safe = {
  get<T>(key: string, fallback: T): T {
    if (typeof window === "undefined") return fallback;
    try {
      const raw = localStorage.getItem(key);
      if (raw == null) return fallback;
      return JSON.parse(raw) as T;
    } catch { return fallback; }
  },
  set(key: string, val: unknown) {
    if (typeof window === "undefined") return;
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  },
  raw(key: string): string | null {
    if (typeof window === "undefined") return null;
    try { return localStorage.getItem(key); } catch { return null; }
  },
  rawSet(key: string, val: string) {
    if (typeof window === "undefined") return;
    try { localStorage.setItem(key, val); } catch {}
  },
  remove(key: string) {
    if (typeof window === "undefined") return;
    try { localStorage.removeItem(key); } catch {}
  }
};

export const storage = {
  // Reports
  getReports: (): Report[] => safe.get<Report[]>(KEYS.REPORTS, []),
  setReports: (r: Report[]) => safe.set(KEYS.REPORTS, r),

  // Updates
  getUpdates: (): Update[] => safe.get<Update[]>(KEYS.UPDATES, []),
  setUpdates: (u: Update[]) => safe.set(KEYS.UPDATES, u),

  // Articles
  getArticles: (): Article[] => safe.get<Article[]>(KEYS.ARTICLES, []),
  setArticles: (a: Article[]) => safe.set(KEYS.ARTICLES, a),

  // Users
  getUsers: (): StoredUser[] => safe.get<StoredUser[]>(KEYS.USERS, []),
  setUsers: (u: StoredUser[]) => safe.set(KEYS.USERS, u),
  upsertUser: (u: StoredUser) => {
    const list = safe.get<StoredUser[]>(KEYS.USERS, []);
    const i = list.findIndex(x => x.email === u.email);
    if (i >= 0) list[i] = u; else list.push(u);
    safe.set(KEYS.USERS, list);
  },
  patchUser: (email: string, patch: Partial<StoredUser>) => {
    const list = safe.get<StoredUser[]>(KEYS.USERS, []);
    const i = list.findIndex(x => x.email === email);
    if (i >= 0) {
      list[i] = { ...list[i], ...patch };
      safe.set(KEYS.USERS, list);
    }
  },

  // Session
  getSession: (): User | null => safe.get<User | null>(KEYS.SESSION, null),
  setSession: (u: User) => safe.set(KEYS.SESSION, u),
  clearSession: () => safe.remove(KEYS.SESSION),

  // Risk + bankroll (current session — these mirror the user's profile)
  getRisk: (): RiskProfile => (safe.raw(KEYS.RISK) as RiskProfile) || "balanced",
  setRisk: (r: RiskProfile) => safe.rawSet(KEYS.RISK, r),
  getBankroll: (): number => parseFloat(safe.raw(KEYS.BANKROLL) || "0") || 0,
  setBankroll: (b: number) => safe.rawSet(KEYS.BANKROLL, String(b)),

  // Kelly cfg
  getKelly: (): KellyCfg => ({ ...DEFAULT_KELLY, ...safe.get<Partial<KellyCfg>>(KEYS.KELLY, {}) }),
  setKelly: (k: KellyCfg) => safe.set(KEYS.KELLY, k),

  // Theme
  getTheme: (): "light" | "dark" => (safe.raw(KEYS.THEME) === "dark" ? "dark" : "light"),
  setTheme: (t: "light" | "dark") => safe.rawSet(KEYS.THEME, t),

  // Profile (per email)
  getProfile: (email: string): Profile => {
    const def: Profile = { firstName: "", lastName: "", name: email.split("@")[0], avatar: "" };
    const p = safe.get<Profile>(KEYS.PROFILE + email, def);
    // backfill name field from first/last if needed
    const name = (p.firstName || p.lastName)
      ? `${p.firstName || ""} ${p.lastName || ""}`.trim()
      : (p.name || def.name);
    return { ...def, ...p, name };
  },
  setProfile: (email: string, p: Profile) => safe.set(KEYS.PROFILE + email, p)
};
