import { useEffect, useState } from "react";
import { useSearch } from "wouter";
import { motion } from "framer-motion";
import { Music, Plus } from "lucide-react";
import type { WorshipPrayer } from "@shared/schema";
import { toast } from "@/hooks/use-toast";
import { youtubeId } from "@/lib/church";
import { Empty, Field, Seg, Shell, Tabs } from "./ui";
import { act, fromSeconds, send, toSeconds, useAdmin } from "./lib";

interface Form {
  id: string | null;
  title: string;
  category: "worship" | "prayer";
  videoUrl: string;
  start: string;
  end: string;
  lyrics: string;
  chordChart: string;
  attachments: string[];
}

const blank: Form = { id: null, title: "", category: "worship", videoUrl: "", start: "", end: "", lyrics: "", chordChart: "", attachments: [] };
const thumb = (url: string | null) => (youtubeId(url) ? `https://img.youtube.com/vi/${youtubeId(url)}/hqdefault.jpg` : null);

export default function Worship() {
  const search = useSearch();
  const { data = [], isLoading } = useAdmin<WorshipPrayer[]>("/api/worship-prayer");
  const [tab, setTab] = useState<"all" | "worship" | "prayer">("all");
  const [form, setForm] = useState<Form | null>(null);
  const [link, setLink] = useState("");
  const set = (patch: Partial<Form>) => setForm((prev) => (prev ? { ...prev, ...patch } : prev));

  useEffect(() => {
    if (search.includes("new")) setForm(blank);
  }, [search]);

  const rows = data.filter((w) => tab === "all" || w.category === tab);
  const edit = (w: WorshipPrayer) =>
    setForm({
      id: w.id, title: w.title, category: w.category === "prayer" ? "prayer" : "worship", videoUrl: w.videoUrl ?? "",
      start: fromSeconds(w.startSec), end: fromSeconds(w.endSec), lyrics: w.lyrics ?? "", chordChart: w.chordChart ?? "", attachments: w.attachments ?? [],
    });

  const save = async () => {
    if (!form?.title.trim()) return toast({ title: "Add a title", variant: "destructive" });
    const payload = {
      title: form.title.trim(), category: form.category, videoUrl: form.videoUrl.trim() || null,
      startSec: toSeconds(form.start), endSec: form.end ? toSeconds(form.end) : null,
      lyrics: form.lyrics || null, chordChart: form.chordChart || null, attachments: form.attachments,
    };
    const ok = await act(() => send(form.id ? "PUT" : "POST", form.id ? `/api/admin/worship-prayer/${form.id}` : "/api/admin/worship-prayer", payload), "Saved");
    if (ok) setForm(null);
  };

  const remove = async () => {
    if (!form?.id || !window.confirm(`Delete “${form.title}”? This cannot be undone.`)) return;
    if (await act(() => send("DELETE", `/api/admin/worship-prayer/${form.id}`), "Deleted")) setForm(null);
  };

  const addLink = () => {
    if (!/^https?:\/\//.test(link.trim())) return toast({ title: "Links start with https://" });
    set({ attachments: [...(form?.attachments ?? []), link.trim()] });
    setLink("");
  };

  const editor = form && (
    <motion.div key={form.id ?? "new"} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="s-label">{form.id ? "Edit" : "New item"}</span>
        <button type="button" className="text-xs text-[var(--o-mute)]" onClick={() => setForm(null)}>Close</button>
      </div>
      {thumb(form.videoUrl) && <img src={thumb(form.videoUrl)!} alt="" className="aspect-video rounded-lg object-cover" />}
      <Field label="Title"><input className="s-input" value={form.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Seg label="Category" value={form.category} onChange={(category) => set({ category })} options={[["worship", "Worship"], ["prayer", "Prayer"]]} />
      <Field label="YouTube link"><input type="url" className="s-input" value={form.videoUrl} onChange={(e) => set({ videoUrl: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Starts at"><input className="s-input" placeholder="0:00" value={form.start} onChange={(e) => set({ start: e.target.value })} /></Field>
        <Field label="Ends at"><input className="s-input" placeholder="4:30" value={form.end} onChange={(e) => set({ end: e.target.value })} /></Field>
      </div>
      <Field label="Lyrics" hint="Public domain or your own"><textarea rows={8} className="s-input resize-y" value={form.lyrics} onChange={(e) => set({ lyrics: e.target.value })} /></Field>
      <Field label="Chord chart"><textarea rows={5} className="s-input resize-y font-mono" value={form.chordChart} onChange={(e) => set({ chordChart: e.target.value })} /></Field>
      <div className="flex flex-col gap-1.5">
        <span className="s-label">Attachment links</span>
        {form.attachments.map((a) => (
          <span key={a} className="flex items-center gap-2 text-xs">
            <a href={a} target="_blank" rel="noopener noreferrer" className="lnk min-w-0 flex-1 truncate">{a}</a>
            <button type="button" className="s-danger" onClick={() => set({ attachments: form.attachments.filter((x) => x !== a) })}>Remove</button>
          </span>
        ))}
        <span className="flex gap-2">
          <input type="url" aria-label="Attachment link" className="s-input" placeholder="https://…" value={link} onChange={(e) => setLink(e.target.value)} />
          <button type="button" className="s-btn !h-[38px]" onClick={addLink}>Add</button>
        </span>
      </div>
      <button type="button" className="s-btn s-primary !h-[42px]" onClick={save}>Save</button>
      {form.id && <button type="button" className="s-btn s-danger" onClick={remove}>Delete</button>}
    </motion.div>
  );

  return (
    <Shell crumb="Content" title="Worship & prayer" rail={editor || undefined} focusRail={!!form} actions={<button type="button" className="s-btn s-primary" onClick={() => setForm(blank)}><Plus className="h-3.5 w-3.5" /> New item</button>}>
      <Tabs value={tab} onChange={setTab} options={(["all", "worship", "prayer"] as const).map((k) => [k, k === "all" ? "All" : k === "worship" ? "Worship" : "Prayer", data.filter((w) => k === "all" || w.category === k).length] as const)} />
      {!isLoading && !rows.length && <Empty>Nothing here yet.</Empty>}
      <div className="grid gap-3 pt-5 min-[640px]:grid-cols-2 min-[1181px]:grid-cols-3">
        {rows.map((w) => (
          <motion.button layout key={w.id} type="button" onClick={() => edit(w)} whileHover={{ y: -3 }} className={`s-card flex flex-col overflow-hidden text-left ${form?.id === w.id ? "!border-[var(--o-ink)]" : ""}`}>
            <span className="flex aspect-video items-center justify-center bg-[var(--o-chip)]">
              {thumb(w.videoUrl) ? <img src={thumb(w.videoUrl)!} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Music className="h-6 w-6 text-[var(--o-faint)]" />}
            </span>
            <span className="flex flex-col gap-1 p-3">
              <span className="s-label">{w.category}</span>
              <span className="serif text-lg leading-tight">{w.title}</span>
              <span className="text-[11px] text-[var(--o-faint)]">{[w.lyrics && "Lyrics", w.chordChart && "Chords", w.videoUrl && "Video"].filter(Boolean).join(" · ") || "Title only"}</span>
            </span>
          </motion.button>
        ))}
      </div>
    </Shell>
  );
}
