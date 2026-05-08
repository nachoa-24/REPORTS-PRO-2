"use client";

import { useEffect, useRef, useState } from "react";
import type { Profile, RiskProfile, User } from "@/lib/types";
import { capitalize } from "@/lib/utils";

interface Props {
  user: User;
  profile: Profile;
  risk: RiskProfile;
  bankroll: number;
  onSaveProfile: (p: Profile) => void;
  onSetRisk: (r: RiskProfile) => void;
  onSetBankroll: (b: number) => void;
  onLogout: () => void;
  onClose: () => void;
}

export default function ProfileDropdown(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [firstName, setFirstName] = useState(props.profile.firstName || "");
  const [lastName,  setLastName]  = useState(props.profile.lastName || "");
  const [avatar,    setAvatar]    = useState(props.profile.avatar || "");
  const [risk,      setRisk]      = useState<RiskProfile>(props.risk);
  const [bankroll,  setBankroll]  = useState<string>(props.bankroll ? String(props.bankroll) : "");

  // Close on outside click
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) props.onClose();
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [props]);

  function onAvatarFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => setAvatar(ev.target?.result as string);
    reader.readAsDataURL(f);
  }

  function save() {
    const name = `${firstName} ${lastName}`.trim() || props.user.email.split("@")[0];
    props.onSaveProfile({ firstName, lastName, name, avatar });
    props.onSetRisk(risk);
    props.onSetBankroll(parseFloat(bankroll) || 0);
    props.onClose();
  }

  return (
    <div ref={ref}
         className="absolute right-0 top-[52px] z-50 w-[360px] max-w-[92vw] rounded-2xl border p-5 shadow-2xl"
         style={{ background: "var(--bg-modal)", borderColor: "var(--border-strong)" }}
         onClick={(e) => e.stopPropagation()}>
      <div className="mb-4 flex items-center gap-3">
        <div className="avatar"
             style={{ width: 52, height: 52, fontSize: 22, backgroundImage: avatar ? `url(${avatar})` : undefined }}>
          {!avatar && (firstName || props.user.email).charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-bold" style={{ color: "var(--text-0)" }}>
            {`${firstName} ${lastName}`.trim() || props.user.email}
          </div>
          <div className="truncate text-[11px]" style={{ color: "var(--text-2)" }}>{props.user.email}</div>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1 block text-[11px]" style={{ color: "var(--text-2)" }}>First name</label>
          <input className="input" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Nacho" />
        </div>
        <div>
          <label className="mb-1 block text-[11px]" style={{ color: "var(--text-2)" }}>Last name</label>
          <input className="input" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Aguilar" />
        </div>
      </div>

      <div className="mb-3">
        <label className="mb-1 block text-[11px]" style={{ color: "var(--text-2)" }}>Email</label>
        <input className="input" type="email" value={props.user.email} disabled />
      </div>

      <div className="mb-3">
        <label className="mb-1 block text-[11px]" style={{ color: "var(--text-2)" }}>Avatar</label>
        <input className="input" type="file" accept="image/*" onChange={onAvatarFile} />
      </div>

      <div className="mb-3">
        <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em]" style={{ color: "var(--text-3)" }}>Risk profile</label>
        <div className="risk-tabs" style={{ marginBottom: 0 }}>
          {(["conservative", "balanced", "aggressive"] as RiskProfile[]).map(p => (
            <button key={p} type="button" className={"risk-tab " + (risk === p ? "active" : "")} onClick={() => setRisk(p)}>{capitalize(p)}</button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-[11px]" style={{ color: "var(--text-2)" }}>Account capital (USD)</label>
        <input className="input" type="number" min={0} step={100} value={bankroll}
               onChange={(e) => setBankroll(e.target.value)} placeholder="e.g. 10000" />
      </div>

      <div className="flex gap-2">
        <button className="btn btn-primary flex-1" onClick={save}>Save</button>
        <button className="btn btn-ghost" onClick={props.onLogout}>Sign out</button>
      </div>
    </div>
  );
}
