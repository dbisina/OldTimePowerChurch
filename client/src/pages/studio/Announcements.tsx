import { useEffect, useState } from "react";
import { useSearch } from "wouter";
import { motion, Reorder } from "framer-motion";
import { GripVertical, Plus } from "lucide-react";
import type { Announcement } from "@shared/schema";
import { toast } from "@/hooks/use-toast";
import { stripHtml } from "@/lib/church";
import { Empty, Field, Pill, Seg, Shell, Tabs, Toggle } from "./ui";
import { act, dateInput, send, shortDate, useAdmin } from "./lib";

type State = "live" | "scheduled" | "expired";
const stateOf = (a: Announcement): State =>
  a.expiresAt && +new Date(a.expiresAt) <= Date.now() ? "expired" : +new Date(a.publishedAt) > Date.now() ? "scheduled" : "live";

interface Form {
  id: string | null;
  title: string;
  type: "non_graphic" | "graphic";
  kind: "event" | "notice";
  contentHtml: string;
  graphicUrl: string;
  verse: string;
  publishedAt: string;
  expiresAt: string;
  pinned: boolean;
  showOnHome: boolean;
  sendEmail: boolean;
}

const blank = (): Form => ({ id: null, title: "", type: "non_graphic", kind: "notice", contentHtml: "", graphicUrl: "", verse: "", publishedAt: dateInput(new Date()), expiresAt: "", pinned: false, showOnHome: true, sendEmail: false });
const toForm = (a: Announcement): Form => ({
  id: a.id, title: a.title, type: a.type === "graphic" ? "graphic" : "non_graphic", kind: a.kind === "event" ? "event" : "notice",
  contentHtml: a.contentHtml ?? "", graphicUrl: a.graphicUrl ?? "", verse: a.verse ?? "", publishedAt: dateInput(a.publishedAt),
  expiresAt: a.expiresAt && new Date(a.expiresAt).getFullYear() < 2000 ? "" : dateInput(a.expiresAt), pinned: !!a.pinned, showOnHome: a.showOnHome, sendEmail: false,
});

export default function Announcements() {
  const search = useSearch();
  const { data = [], isLoading } = useAdmin<Announcement[]>("/api/admin/announcements");
  const [tab, setTab] = useState<"live" | "scheduled" | "expired" | "all">("live");
  const [kind, setKind] = useState<"all" | "event" | "notice" | "graphic">("all");
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [pins, setPins] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Form>) => setForm((prev) => (prev ? { ...prev, ...patch } : prev));

  useEffect(() => {
    if (search.includes("new")) setForm(blank());
  }, [search]);
  useEffect(() => {
    setPins(data.filter((a) => a.pinned).sort((a, b) => a.pinOrder - b.pinOrder).map((a) => a.id));
    // `data` is a fresh [] while loading, so key off the pinned ids and their order.
  }, [data.map((a) => `${a.id}:${a.pinned}:${a.pinOrder}`).join()]);

  const rows = data
    .filter((a) => (tab === "all" || stateOf(a) === tab) && (kind === "all" || (kind === "graphic" ? a.type === "graphic" : a.kind === kind)) && (!q || a.title.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));

  const savePins = (ids: string[]) => act(() => send("PUT", "/api/admin/pins", { ids }), "Pinned order saved");

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast({ title: "Please choose an image under 5 MB", variant: "destructive" });
    const body = new FormData();
    body.append("image", file);
    try {
      set({ graphicUrl: (await send<{ url: string }>("POST", "/api/upload-image", body)).url });
    } catch (error) {
      toast({ title: "Upload failed", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    }
  };

  const save = async (unpublish = false) => {
    if (!form?.title.trim() || !form.publishedAt) return toast({ title: "Add a title and a publish date", variant: "destructive" });
    if (form.type === "graphic" && !form.graphicUrl) return toast({ title: "Add the graphic first", variant: "destructive" });
    const sendEmail = !unpublish && !form.id && form.sendEmail;
    if (sendEmail && !window.confirm("Email this announcement to every active subscriber now?")) return;
    const { id, sendEmail: _ignored, ...fields } = form;
    // Publishing today uses the current time, so it does not sit "scheduled" until later in the day.
    const publishedAt = fields.publishedAt === dateInput(new Date()) ? new Date() : new Date(`${fields.publishedAt}T06:00`);
    const payload = {
      ...fields,
      title: fields.title.trim(),
      contentHtml: fields.contentHtml || null,
      graphicUrl: fields.type === "graphic" ? fields.graphicUrl : null,
      verse: fields.verse.trim() || null,
      publishedAt,
      expiresAt: fields.expiresAt ? new Date(`${fields.expiresAt}T23:59`) : null,
      // Unpublishing keeps the record with an expiry in the past, so it never shows.
      ...(unpublish ? { expiresAt: new Date(0), pinned: false } : {}),
      ...(id ? {} : { sendEmail }),
    };
    setBusy(true);
    const ok = await act(() => send(id ? "PUT" : "POST", id ? `/api/admin/announcements/${id}` : "/api/admin/announcements", payload), unpublish ? "Saved without publishing" : "Announcement saved");
    setBusy(false);
    if (ok) setForm(null);
  };

  const duplicate = (f: Form) => setForm({ ...f, id: null, title: `${f.title} (copy)`, publishedAt: dateInput(new Date()), expiresAt: "", pinned: false, sendEmail: false });
  const remove = async (f: Form) => {
    if (!f.id || !window.confirm(`Delete “${f.title}”? This cannot be undone.`)) return;
    if (await act(() => send("DELETE", `/api/admin/announcements/${f.id}`), "Deleted")) setForm(null);
  };

  const editor = form && (
    <motion.div key={form.id ?? "new"} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="s-label">{form.id ? "Edit announcement" : "New announcement"}</span>
        <button type="button" className="text-xs text-[var(--o-mute)]" onClick={() => setForm(null)}>Close</button>
      </div>
      <div className="s-card flex flex-col gap-2 p-4">
        {form.type === "graphic" && form.graphicUrl && <img src={form.graphicUrl} alt="" className="rounded-lg" />}
        <span className="s-label">{form.kind} · {shortDate(form.publishedAt)}</span>
        <span className="serif text-2xl leading-tight">{form.title || "Your title"}</span>
        <span className="line-clamp-4 text-[13px] text-[var(--o-mute)]">{stripHtml(form.contentHtml)}</span>
        {form.verse && <span className="serif italic text-sm text-[var(--o-ember-ink)]">{form.verse}</span>}
      </div>
      <Seg label="Format" value={form.type} onChange={(type) => set({ type })} options={[["non_graphic", "Text"], ["graphic", "Graphic"]]} />
      {form.type === "graphic" && (
        <Field label="Graphic" hint="Under 5 MB">
          <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="text-xs" onChange={(e) => upload(e.target.files?.[0])} />
        </Field>
      )}
      <Field label="Title"><input className="s-input" value={form.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Seg label="Kind" value={form.kind} onChange={(k) => set({ kind: k })} options={[["event", "Event"], ["notice", "Notice"]]} />
      <Field label="Message"><textarea rows={5} className="s-input resize-y" value={form.contentHtml} onChange={(e) => set({ contentHtml: e.target.value })} /></Field>
      <Field label="Scripture"><input className="s-input" placeholder="Psalm 122:1" value={form.verse} onChange={(e) => set({ verse: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Publish"><input type="date" className="s-input" value={form.publishedAt} onChange={(e) => set({ publishedAt: e.target.value })} /></Field>
        <Field label="Expires"><input type="date" className="s-input" value={form.expiresAt} onChange={(e) => set({ expiresAt: e.target.value })} /></Field>
      </div>
      <Toggle label="Pin to the top" hint="Up to three" on={form.pinned} onChange={(pinned) => (pinned && pins.filter((p) => p !== form.id).length >= 3 ? void toast({ title: "Three are already pinned" }) : set({ pinned }))} />
      <Toggle label="Show on Home" on={form.showOnHome} onChange={(showOnHome) => set({ showOnHome })} />
      {!form.id && <Toggle label="Email subscribers" hint="Sends as soon as you save" on={form.sendEmail} onChange={(sendEmail) => set({ sendEmail })} />}
      <button type="button" className="s-btn s-primary !h-[42px]" disabled={busy} onClick={() => save()}>{form.id ? "Update" : "Publish"}</button>
      <div className="flex gap-2">
        <button type="button" className="s-btn flex-1" disabled={busy} onClick={() => save(true)}>{form.id ? "Unpublish" : "Save without publishing"}</button>
        {form.id && <button type="button" className="s-btn" onClick={() => duplicate(form)}>Duplicate</button>}
        {form.id && <button type="button" className="s-btn s-danger" onClick={() => remove(form)}>Delete</button>}
      </div>
    </motion.div>
  );

  return (
    <Shell crumb="Content" title="Announcements" rail={editor || undefined} focusRail={!!form} actions={<button type="button" className="s-btn s-primary" onClick={() => setForm(blank())}><Plus className="h-3.5 w-3.5" /> New announcement</button>}>
      <Tabs
        value={tab}
        onChange={setTab}
        options={([["live", "Live"], ["scheduled", "Scheduled"], ["expired", "Expired & unpublished"], ["all", "All"]] as const).map(([k, l]) => [k, l, data.filter((a) => k === "all" || stateOf(a) === k).length] as const)}
      />
      <div className="flex flex-wrap items-center gap-2.5 py-4">
        <input type="search" aria-label="Search announcements" className="s-input !w-auto min-w-[200px] flex-1" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <Seg label="Type" value={kind} onChange={setKind} options={[["all", "All"], ["event", "Events"], ["notice", "Notices"], ["graphic", "Graphics"]]} />
      </div>
      {!!pins.length && (
        <div className="mb-5 flex flex-col gap-1.5">
          <span className="s-label">Pinned · drag to reorder</span>
          <Reorder.Group axis="y" values={pins} onReorder={setPins} className="flex flex-col gap-1.5">
            {pins.map((id) => (
              <Reorder.Item key={id} value={id} onDragEnd={() => savePins(pins)} className="s-card flex cursor-grab items-center gap-2.5 px-3 py-2 text-[13px]">
                <GripVertical className="h-4 w-4 text-[var(--o-faint)]" />
                <span className="serif flex-1 truncate text-base">{data.find((a) => a.id === id)?.title}</span>
                <button type="button" className="text-xs text-[var(--o-mute)]" onClick={() => savePins(pins.filter((p) => p !== id))}>Unpin</button>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        </div>
      )}
      {!isLoading && !rows.length && <Empty>Nothing here.</Empty>}
      {rows.map((a) => (
        <div key={a.id} className={`row-hover flex items-center gap-3 border-b border-[var(--o-line)] py-3 ${form?.id === a.id ? "bg-[var(--o-chip)]" : ""}`}>
          <button type="button" onClick={() => setForm(toForm(a))} className="flex min-w-0 flex-1 items-center gap-3 text-left">
            {a.graphicUrl && <img src={a.graphicUrl} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" />}
            <span className="flex min-w-0 flex-col gap-1">
              <span className="serif truncate text-lg">{a.title}</span>
              <span className="text-[11px] capitalize text-[var(--o-faint)]">{a.kind} · {shortDate(a.publishedAt)}{a.expiresAt && +new Date(a.expiresAt) > 0 ? ` to ${shortDate(a.expiresAt)}` : ""}</span>
            </span>
          </button>
          {!a.pinned && stateOf(a) === "live" && pins.length < 3 && <button type="button" className="hide-sm text-xs text-[var(--o-mute)]" onClick={() => savePins([...pins, a.id])}>Pin</button>}
          {a.pinned && <Pill status="pinned" />}
          <Pill status={stateOf(a)} />
        </div>
      ))}
    </Shell>
  );
}
