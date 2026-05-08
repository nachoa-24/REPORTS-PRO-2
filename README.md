export type Side = "YES" | "NO";

export type RiskProfile = "conservative" | "balanced" | "aggressive";

export type Status = "Draft" | "Published" | "Closed";
export type Outcome = "Open" | "Won" | "Lost" | "Invalid";
export type Access = "Free" | "Premium";

export interface KellyCfg {
  conservative: { mult: number; cap: number };
  balanced:     { mult: number; cap: number };
  aggressive:   { mult: number; cap: number };
}

/** A single FV revision in the report's history. */
export interface FvUpdate {
  ts: number;
  oldFv: number;
  newFv: number;
  comment: string;
}

export interface Report {
  id: string;
  marketUrl: string;
  eventSlug: string | null;
  marketSlug: string | null;
  tokenIdYes: string | null;
  tokenIdNo: string | null;
  livePriceYes: number | null;
  livePriceNo: number | null;
  title: string;
  category: string;
  side: Side;

  /** Locked at publish time (or set manually for historical reports). */
  entryPrice: number;
  /** Latest live price for the SELECTED side. */
  currentPrice: number;
  /** Quantia FV expressed for the SELECTED side. */
  fairValue: number;
  /** Optional manual exit/resolution price for closed/historical reports. */
  exitPrice?: number | null;
  /** Optional manual realized ROI for historical reports. */
  realizedROI?: number | null;

  resolutionDate: string;
  /** Optional manual closed date for historical reports (timestamp). */
  closedAt?: number | null;

  thesis: string;
  risks: string;
  imageDataUrl: string;
  access: Access;
  status: Status;
  outcome: Outcome;

  /** Whether this is a historical / manually-entered report. */
  isHistorical?: boolean;

  /** Publication date (timestamp). For historical reports admin can backdate this. */
  createdAt: number;
  lastPriceUpdate: number;

  /** FV revision history. */
  fvUpdates?: FvUpdate[];
}

export interface User {
  email: string;
  role: "admin" | "user";
  firstName?: string;
  lastName?: string;
  /** Legacy display name. */
  name?: string;
}

export interface Profile {
  firstName: string;
  lastName: string;
  /** Display name = firstName + lastName when present. */
  name: string;
  avatar: string; // base64 data URL
}

export interface StoredUser {
  email: string;
  pass: string;
  firstName: string;
  lastName: string;
  role: "admin" | "user";
  avatar?: string;
  riskProfile?: RiskProfile;
  bankroll?: number;
  createdAt: number;
  lastLogin?: number;
}

export interface Update {
  id: string;
  author: string;
  authorName: string;
  avatar: string;
  text: string;
  ts: number;
}

/** Educational/blog-style article published by admin. */
export interface Article {
  id: string;
  title: string;
  category: string;
  imageDataUrl: string;
  body: string;
  status: "Draft" | "Published";
  createdAt: number;
}
