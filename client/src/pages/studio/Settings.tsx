import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { serviceDays, type ServiceDay, type SiteSettings, type User } from "@shared/schema";
import { useGatherings } from "@/lib/content";
import { toast } from "@/hooks/use-toast";
import { Field, Shell } from "./ui";
import { act, currentUser, DAY_LABEL, send, shortDate, signOut, useAdmin } from "./lib";

type Member = Omit<User, "password">;
const ROLES = [["admin", "Admin"], ["editor", "Editor"], ["viewer", "Viewer"]] as const;

function Block({ id, title, note, children }: { id: string; title: string; note: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-4 gap-4 border-t border-[var(--o-line)] py-7 first:border-0 first:pt-0 min-[1181px]:grid-cols-[220px_minmax(0,1fr)]">
      <div>
        <h2 className="serif text-[22px] leading-tight">{title}</h2>
        <p className="mt-1.5 text-xs text-[var(--o-faint)]">{note}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
    </section>
  );
}

export default function Settings() {
  const me = currentUser();
  const isAdmin = me?.role === "admin";
  const saved = useAdmin<SiteSettings>("/api/settings").data;
  const users = useAdmin<Member[]>("/api/admin/users", isAdmin).data ?? [];
  const gatherings = useGatherings();
  const [church, setChurch] = useState<SiteSettings | null>(null);
  const [invite, setInvite] = useState({ username: "", email: "", password: "", role: "editor" });
  const [password, setPassword] = useState({ current: "", next: "" });

  useEffect(() => {
    if (saved && !church)
      setChurch({
        ...saved,
        services: serviceDays.map((key) => {
          const g = gatherings.find((x) => x.key === key)!;
          return saved.services?.find((s) => s.key === key) ?? { key, name: g.name, hour: g.hour, minute: g.minute };
        }),
      });
  }, [saved, church, gatherings]);

  const set = (patch: Partial<SiteSettings>) => setChurch((prev) => (prev ? { ...prev, ...patch } : prev));
  const service = (key: ServiceDay, patch: Partial<SiteSettings["services"][number]>) =>
    set({ services: church!.services.map((s) => (s.key === key ? { ...s, ...patch } : s)) });

  const saveChurch = (e: FormEvent) => {
    e.preventDefault();
    void act(() => send("PUT", "/api/admin/settings", church), "Church details saved");
  };
  const addMember = async (e: FormEvent) => {
    e.preventDefault();
    if (await act(() => send("POST", "/api/admin/users", invite), "Account created")) setInvite({ username: "", email: "", password: "", role: "editor" });
  };
  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (await act(() => send("PUT", "/api/admin/password", password), "Password changed")) setPassword({ current: "", next: "" });
  };
  const resetPassword = (u: Member) => {
    const next = window.prompt(`New password for ${u.username} (8 characters or more). Tell them in person.`);
    if (next === null) return;
    if (next.length < 8) return void toast({ title: "Use at least 8 characters", variant: "destructive" });
    void act(() => send("PUT", `/api/admin/users/${u.id}`, { password: next }), "Password reset");
  };
  const removeMember = (u: Member) => {
    if (window.confirm(`Remove ${u.username}'s access?`)) void act(() => send("DELETE", `/api/admin/users/${u.id}`), "Removed");
  };

  return (
    <Shell crumb="Community" title="Settings">
      <nav aria-label="Sections" className="mb-6 flex gap-4 text-[13px] text-[var(--o-mute)]">
        {isAdmin && <a className="lnk" href="#church">Church</a>}
        {isAdmin && <a className="lnk" href="#team">Team</a>}
        <a className="lnk" href="#account">Account</a>
      </nav>

      {isAdmin && church && (
        <Block id="church" title="Church details" note="Shown on the site. Leave a box empty to hide it.">
          <form className="flex flex-col gap-3" onSubmit={saveChurch}>
            <div className="grid gap-3 min-[861px]:grid-cols-2">
              <Field label="Email"><input type="email" className="s-input" value={church.email} onChange={(e) => set({ email: e.target.value })} /></Field>
              <Field label="Phone"><input className="s-input" value={church.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
            </div>
            <Field label="Address"><input className="s-input" value={church.address} onChange={(e) => set({ address: e.target.value })} /></Field>
            <Field label="Live stream link"><input type="url" className="s-input" value={church.liveUrl} onChange={(e) => set({ liveUrl: e.target.value })} /></Field>
            <span className="s-label mt-2">Services · Lagos time</span>
            {church.services.map((s) => (
              <div key={s.key} className="grid grid-cols-[minmax(0,1fr)_120px] items-end gap-2">
                <Field label={DAY_LABEL[s.key]}><input required className="s-input" value={s.name} onChange={(e) => service(s.key, { name: e.target.value })} /></Field>
                <input
                  type="time"
                  required
                  aria-label={`${DAY_LABEL[s.key]} time`}
                  className="s-input"
                  value={`${String(s.hour).padStart(2, "0")}:${String(s.minute).padStart(2, "0")}`}
                  onChange={(e) => {
                    const [hour, minute] = e.target.value.split(":").map(Number);
                    if (Number.isFinite(hour) && Number.isFinite(minute)) service(s.key, { hour, minute });
                  }}
                />
              </div>
            ))}
            <button type="submit" className="s-btn s-primary self-start">Save church details</button>
          </form>
        </Block>
      )}

      {isAdmin && (
        <Block id="team" title="Team" note="Admins manage people and settings. Editors publish. Viewers only look.">
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center gap-2.5 border-b border-[var(--o-line)] pb-2.5 text-[13px]">
              <span className="flex min-w-[180px] flex-1 flex-col">
                <span>{u.username}{u.email === me?.email && " (you)"}</span>
                <span className="text-[var(--o-faint)]">{u.email} · last seen {shortDate(u.lastLogin)}</span>
              </span>
              <select aria-label={`Role for ${u.username}`} className="s-input !min-h-[30px] !w-auto !py-0.5 !text-xs" value={u.role} disabled={u.email === me?.email} onChange={(e) => act(() => send("PUT", `/api/admin/users/${u.id}`, { role: e.target.value }), "Role updated")}>
                {ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              {u.email !== me?.email && (
                <>
                  <button type="button" className="s-btn !h-[30px]" onClick={() => resetPassword(u)}>Reset password</button>
                  <button type="button" className="s-btn s-danger !h-[30px]" onClick={() => removeMember(u)}>Remove</button>
                </>
              )}
            </div>
          ))}
          <form className="s-card flex flex-col gap-2.5 p-3.5" onSubmit={addMember}>
            <span className="s-label">Add someone</span>
            <div className="grid gap-2 min-[861px]:grid-cols-2">
              <input required aria-label="Name" placeholder="Name" className="s-input" value={invite.username} onChange={(e) => setInvite({ ...invite, username: e.target.value })} />
              <input required type="email" aria-label="Email" placeholder="Email" className="s-input" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
              <input required minLength={8} type="password" aria-label="Temporary password" placeholder="Temporary password" autoComplete="new-password" className="s-input" value={invite.password} onChange={(e) => setInvite({ ...invite, password: e.target.value })} />
              <select aria-label="Role" className="s-input" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
                {ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            <button type="submit" className="s-btn s-primary self-start">Create account</button>
          </form>
        </Block>
      )}

      <Block id="account" title="Your account" note={me ? `${me.email} · ${me.role}` : ""}>
        <form className="flex flex-col gap-2.5" onSubmit={changePassword}>
          <div className="grid gap-2 min-[861px]:grid-cols-2">
            <Field label="Current password"><input required type="password" autoComplete="current-password" className="s-input" value={password.current} onChange={(e) => setPassword({ ...password, current: e.target.value })} /></Field>
            <Field label="New password"><input required minLength={8} type="password" autoComplete="new-password" className="s-input" value={password.next} onChange={(e) => setPassword({ ...password, next: e.target.value })} /></Field>
          </div>
          <span className="flex gap-2">
            <button type="submit" className="s-btn">Change password</button>
            <button type="button" className="s-btn s-danger" onClick={signOut}>Sign out</button>
          </span>
        </form>
      </Block>
    </Shell>
  );
}
