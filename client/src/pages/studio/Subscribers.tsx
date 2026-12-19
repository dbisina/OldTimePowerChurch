import { useState } from "react";
import { motion } from "framer-motion";
import { Download, Mail, Plus } from "lucide-react";
import type { Subscriber } from "@shared/schema";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/hooks/use-toast";
import { Empty, Field, Pager, Pill, Shell, usePaged } from "./ui";
import { act, DAY_LABEL, dateInput, downloadCsv, send, shortDate, useAdmin } from "./lib";

export default function Subscribers() {
  const { data = [], isLoading } = useAdmin<Subscriber[]>("/api/admin/subscribers");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [day, setDay] = useState("");
  const [dialog, setDialog] = useState<"add" | "broadcast" | null>(null);
  const [form, setForm] = useState({ name: "", email: "", day: "", subject: "", body: "" });
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...patch }));

  const active = data.filter((s) => s.status === "active").length;
  const thisWeek = data.filter((s) => s.subscribedAt && Date.now() - +new Date(s.subscribedAt) < 7 * 86_400_000).length;
  const rows = data
    .filter((s) => (!q || `${s.name} ${s.email}`.toLowerCase().includes(q.toLowerCase())) && (!status || s.status === status) && (!source || s.source === source) && (!day || s.preferredServiceDay === day))
    .sort((a, b) => +new Date(b.subscribedAt ?? 0) - +new Date(a.subscribedAt ?? 0));
  const { rows: shown, ...pager } = usePaged(rows, [q, status, source, day].join("|"));
  const sources = Array.from(new Set(data.map((s) => s.source).filter(Boolean))) as string[];

  const exportCsv = () =>
    downloadCsv(`subscribers-${dateInput(new Date())}.csv`, [
      ["Name", "Email", "Status", "Preferred service day", "Source", "Tags", "Subscribed"],
      ...rows.map((s) => [s.name, s.email, s.status, s.preferredServiceDay ?? "", s.source ?? "", (s.tags ?? []).join(" "), dateInput(s.subscribedAt)]),
    ]);

  const add = async () => {
    setBusy(true);
    const ok = await act(() => send("POST", "/api/admin/subscribers", { name: form.name.trim(), email: form.email.trim(), preferredServiceDay: form.day || null, source: "manual" }), "Subscriber added");
    setBusy(false);
    if (ok) {
      set({ name: "", email: "", day: "" });
      setDialog(null);
    }
  };

  const broadcast = async () => {
    if (!window.confirm(`Send this email to ${active} active subscribers? It cannot be recalled.`)) return;
    setBusy(true);
    const ok = await act(async () => {
      const result = await send<{ sent: number; total: number }>("POST", "/api/admin/broadcast", { subject: form.subject, body: form.body });
      toast({ title: `Sent to ${result.sent} of ${result.total}` });
    });
    setBusy(false);
    if (ok) {
      set({ subject: "", body: "" });
      setDialog(null);
    }
  };

  const remove = (s: Subscriber) => {
    if (window.confirm(`Remove ${s.email}? Their record is deleted for good.`)) void act(() => send("DELETE", `/api/admin/subscribers/${s.id}`), "Removed");
  };
  const setActive = (s: Subscriber, on: boolean) =>
    act(() => send("PUT", `/api/admin/subscribers/${s.id}`, { status: on ? "active" : "unsubscribed" }), on ? "Resubscribed" : "Unsubscribed");

  const select = (label: string, value: string, onChange: (v: string) => void, options: [string, string][]) => (
    <select aria-label={label} className="s-input !min-h-[34px] !w-auto !py-1 !text-xs" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}: All</option>
      {options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );

  return (
    <Shell
      crumb="Community"
      title="Subscribers"
      actions={
        <>
          <button type="button" className="s-btn" onClick={exportCsv}><Download className="h-3.5 w-3.5" /> CSV</button>
          <button type="button" className="s-btn" onClick={() => setDialog("broadcast")}><Mail className="h-3.5 w-3.5" /> Email everyone</button>
          <button type="button" className="s-btn s-primary" onClick={() => setDialog("add")}><Plus className="h-3.5 w-3.5" /> Add</button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3 min-[1181px]:grid-cols-4">
        {([["Total", data.length], ["Active", active], ["Unsubscribed", data.length - active], ["New this week", thisWeek]] as const).map(([label, n], i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="s-card flex flex-col gap-2 p-4">
            <span className="s-label">{label}</span>
            <span className="serif text-[40px] leading-none">{n}</span>
          </motion.div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2.5 py-4">
        <input type="search" aria-label="Search subscribers" className="s-input !w-auto min-w-[200px] flex-1" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
        {select("Status", status, setStatus, [["active", "Active"], ["unsubscribed", "Unsubscribed"]])}
        {select("Source", source, setSource, sources.map((s) => [s, s]))}
        {select("Service", day, setDay, Object.entries(DAY_LABEL))}
      </div>
      {!isLoading && !rows.length && <Empty>No subscribers match.</Empty>}
      {shown.map((s) => (
        <div key={s.id} className="row-hover flex items-center gap-3 border-b border-[var(--o-line)] py-2.5 text-[13px]">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate">{s.name}</span>
            <span className="truncate text-[var(--o-faint)]">{s.email}</span>
          </span>
          <span className="hide-sm w-[90px] text-[var(--o-mute)]">{DAY_LABEL[s.preferredServiceDay ?? ""] ?? "—"}</span>
          <span className="hide-sm w-[90px] capitalize text-[var(--o-mute)]">{s.source}</span>
          <span className="hide-sm w-[70px] text-[var(--o-mute)]">{shortDate(s.subscribedAt)}</span>
          <Pill status={s.status === "active" ? "published" : "expired"}>{s.status}</Pill>
          <DropdownMenu>
            <DropdownMenuTrigger aria-label={`More actions for ${s.email}`} className="h-8 px-2 text-lg text-[var(--o-mute)]">···</DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setActive(s, s.status !== "active")}>{s.status === "active" ? "Unsubscribe" : "Resubscribe"}</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => remove(s)} className="text-[var(--o-ember-ink)]">Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ))}
      <Pager {...pager} />

      <Dialog open={!!dialog} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle className="serif text-2xl font-normal">{dialog === "add" ? "Add a subscriber" : "Email every active subscriber"}</DialogTitle>
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void (dialog === "add" ? add() : broadcast()); }}>
            {dialog === "add" ? (
              <>
                <Field label="Name"><input required className="s-input" value={form.name} onChange={(e) => set({ name: e.target.value })} /></Field>
                <Field label="Email" hint="They get a welcome email"><input required type="email" className="s-input" value={form.email} onChange={(e) => set({ email: e.target.value })} /></Field>
                <Field label="Preferred service">
                  <select className="s-input" value={form.day} onChange={(e) => set({ day: e.target.value })}>
                    <option value="">No preference</option>
                    {Object.entries(DAY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                </Field>
              </>
            ) : (
              <>
                <Field label="Subject"><input required className="s-input" value={form.subject} onChange={(e) => set({ subject: e.target.value })} /></Field>
                <Field label="Message"><textarea required rows={8} className="s-input resize-y" value={form.body} onChange={(e) => set({ body: e.target.value })} /></Field>
              </>
            )}
            <button type="submit" disabled={busy} className="s-btn s-primary !h-[42px]">{busy ? "One moment…" : dialog === "add" ? "Add subscriber" : `Send to ${active}`}</button>
          </form>
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
