import { Thumb } from "@/components/Thumb";
import { useMemo, useState } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { Check, FileText, Play, Plus, Search } from "lucide-react";
import type { Sermon } from "@shared/schema";
import { thumbSources } from "@/lib/church";
import { passagesOf } from "@/lib/scripture";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Empty, Pager, Pill, Seg, Shell, Tabs, usePaged } from "./ui";
import { act, DAY_LABEL, send, shortDate, useAdmin, useIsPhone } from "./lib";

// Passages listed on a sermon, or else those written in its text.
const refsOf = (s: Sermon) => passagesOf(s).filter(Boolean);
const hasRefs = (s: Sermon) => refsOf(s).length > 0;
const VIEWS = {
  all: () => true,
  draft: (s: Sermon) => s.status === "draft",
  scheduled: (s: Sermon) => s.status === "scheduled",
  nooutline: (s: Sermon) => !s.outline,
  noscripture: (s: Sermon) => !hasRefs(s),
} satisfies Record<string, (s: Sermon) => boolean>;
type View = keyof typeof VIEWS;

const SAVED_KEY = "studio-saved-views";
interface Filters {
  view: View;
  q: string;
  day: "all" | "sun" | "tue" | "fri";
  preacher: string;
  range: string;
  video: boolean;
  outline: boolean;
}
const NONE: Filters = { view: "all", q: "", day: "all", preacher: "", range: "", video: false, outline: false };

function loadSaved(): { name: string; filters: Filters }[] {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export default function Library() {
  const phone = useIsPhone();
  const [, navigate] = useLocation();
  const { data: sermons = [], isLoading } = useAdmin<Sermon[]>("/api/admin/sermons");
  const [f, setF] = useState<Filters>(NONE);
  const [selected, setSelected] = useState<string[]>([]);
  const [saved, setSaved] = useState(loadSaved);
  const set = (patch: Partial<Filters>) => setF((prev) => ({ ...prev, ...patch }));

  const preachers = useMemo(() => Array.from(new Set(sermons.map((s) => s.preacher))).sort(), [sermons]);
  const rows = useMemo(() => {
    const q = f.q.trim().toLowerCase();
    const after = f.range ? Date.now() - Number(f.range) * 86_400_000 : 0;
    return sermons
      .filter(
        (s) =>
          VIEWS[f.view](s) &&
          (f.day === "all" || s.serviceDay === f.day) &&
          (!f.preacher || s.preacher === f.preacher) &&
          (!after || +new Date(s.date) >= after) &&
          (!f.video || !!s.videoUrl) &&
          (!f.outline || !!s.outline) &&
          (!q || [s.title, ...refsOf(s), ...(s.tags ?? [])].join(" ").toLowerCase().includes(q)),
      )
      .sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }, [sermons, f]);

  const { rows: shown, ...pager } = usePaged(rows, JSON.stringify(f));
  const pageTicked = shown.length > 0 && shown.every((s) => selected.includes(s.id));
  const tickPage = () => setSelected((prev) => {
    const others = prev.filter((id) => !shown.some((s) => s.id === id));
    return pageTicked ? others : [...others, ...shown.map((s) => s.id)];
  });
  const chosen = sermons.filter((s) => selected.includes(s.id));
  const toggle = (id: string) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const forEach = async (list: Sermon[], work: (s: Sermon) => Promise<unknown>, done: string) => {
    await act(async () => {
      for (const s of list) await work(s);
    }, done);
    setSelected([]);
  };
  const update = (list: Sermon[], patch: object, done: string) => forEach(list, (s) => send("PUT", `/api/admin/sermons/${s.id}`, patch), done);
  const remove = (list: Sermon[]) => {
    const what = list.length === 1 ? `“${list[0].title}”` : `${list.length} sermons`;
    if (window.confirm(`Delete ${what}? Comments on it go too. This cannot be undone.`))
      void forEach(list, (s) => send("DELETE", `/api/admin/sermons/${s.id}`), "Deleted");
  };
  const notify = (list: Sermon[]) => {
    const drafts = list.filter((s) => s.status !== "published");
    if (!drafts.length) return window.alert("Subscribers are emailed when a sermon first goes live. These are already public.");
    if (window.confirm(`Publish ${drafts.length} sermon(s) and email every active subscriber?`))
      void update(drafts, { status: "published", notify: true }, "Published and emailed");
  };
  const addToSeries = (list: Sermon[]) => {
    const series = window.prompt("Series name");
    if (series?.trim()) void update(list, { series: series.trim() }, "Added to series");
  };
  const saveView = () => {
    const name = window.prompt("Name this view");
    if (!name?.trim()) return;
    const next = [...saved.filter((v) => v.name !== name.trim()), { name: name.trim(), filters: f }];
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    setSaved(next);
  };

  const rowMenu = (s: Sermon) => (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`More actions for ${s.title}`} className="h-8 px-2 text-lg text-[var(--o-mute)]">···</DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => navigate(`/sermons/${s.id}`)}>Edit</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => window.open(`${window.location.origin.replace("//admin.", "//")}/sermons/${s.slug}`, "_blank", "noopener")}>View on site</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => update([s], { featured: !s.featured }, s.featured ? "Removed from Home" : "Featured on Home")}>{s.featured ? "Stop featuring" : "Feature on Home"}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => update([s], { status: s.status === "draft" ? "published" : "draft" }, "Updated")}>{s.status === "draft" ? "Publish" : "Move to draft"}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => remove([s])} className="text-[var(--o-ember-ink)]">Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const cols = "grid grid-cols-[28px_minmax(0,2.6fr)_90px_70px_100px_56px_60px_36px] items-center gap-3 px-3.5 py-2.5";
  const box = (on: boolean) => `flex h-[18px] w-[18px] items-center justify-center rounded border border-[var(--o-line2)] ${on ? "bg-[var(--o-inv)] text-[var(--o-inv-ink)]" : ""}`;

  return (
    <Shell
      crumb="Content"
      title="Sermons"
      actions={
        <>
          {!phone && <Link href="/sermons/new?youtube" className="s-btn">Import from YouTube</Link>}
          <Link href="/sermons/new" className="s-btn s-primary"><Plus className="h-3.5 w-3.5" /> New sermon</Link>
        </>
      }
    >
      <div className="flex flex-col">
        <div className="flex items-end gap-5">
          <div className="min-w-0 flex-1">
            <Tabs
              value={f.view}
              onChange={(view) => set({ view })}
              options={([["all", "All"], ["draft", "Drafts"], ["scheduled", "Scheduled"], ["nooutline", "Missing outline"], ["noscripture", "No scripture"]] as const).map(([k, l]) => [k, l, sermons.filter(VIEWS[k]).length] as const)}
            />
          </div>
          <button type="button" onClick={saveView} className="whitespace-nowrap pb-3 text-[13px] text-[var(--o-faint)]">+ Save view</button>
        </div>
        {!!saved.length && (
          <div className="flex flex-wrap gap-1.5 pt-3">
            {saved.map((v) => (
              <span key={v.name} className="flex items-center rounded-full border border-[var(--o-line2)] text-xs">
                <button type="button" className="py-1 pl-3 pr-1.5" onClick={() => setF(v.filters)}>{v.name}</button>
                <button type="button" aria-label={`Remove view ${v.name}`} className="pr-2.5 text-[var(--o-faint)]" onClick={() => { const next = saved.filter((x) => x.name !== v.name); localStorage.setItem(SAVED_KEY, JSON.stringify(next)); setSaved(next); }}>×</button>
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 py-4">
          <label className="flex min-w-[220px] max-w-[360px] flex-1 items-center gap-2 rounded-lg border border-[var(--o-line2)] px-3">
            <Search className="h-3.5 w-3.5 text-[var(--o-mute)]" />
            <span className="sr-only">Search</span>
            <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Search title, passage or tag" className="h-8 min-w-0 flex-1 bg-transparent text-[13px] outline-none" />
          </label>
          <Seg label="Service" value={f.day} onChange={(day) => set({ day })} options={[["all", "All"], ["sun", "Sun"], ["tue", "Tue"], ["fri", "Fri"]]} />
          {!phone && (
            <>
              <select aria-label="Preacher" className="s-input !min-h-[34px] !w-auto !py-1 !text-xs" value={f.preacher} onChange={(e) => set({ preacher: e.target.value })}>
                <option value="">Preacher: All</option>
                {preachers.map((p) => <option key={p}>{p}</option>)}
              </select>
              <select aria-label="Date range" className="s-input !min-h-[34px] !w-auto !py-1 !text-xs" value={f.range} onChange={(e) => set({ range: e.target.value })}>
                <option value="">Any date</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last year</option>
              </select>
              <button type="button" aria-pressed={f.video} onClick={() => set({ video: !f.video })} className={`s-btn ${f.video ? "!border-[var(--o-ink)] bg-[var(--o-chip)]" : ""}`}>Has video</button>
              <button type="button" aria-pressed={f.outline} onClick={() => set({ outline: !f.outline })} className={`s-btn ${f.outline ? "!border-[var(--o-ink)] bg-[var(--o-chip)]" : ""}`}>Has outline</button>
            </>
          )}
          <button type="button" onClick={() => setF(NONE)} className="text-xs text-[var(--o-ember-ink)]">Clear all</button>
          <span className="ml-auto text-xs text-[var(--o-faint)]">Showing {rows.length} of {sermons.length}</span>
        </div>

        <AnimatePresence>
          {!!chosen.length && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-2.5 flex flex-wrap items-center gap-4 rounded-[10px] bg-[var(--o-inv)] px-3.5 py-2.5 text-xs text-[var(--o-inv-ink)]">
              <span className="font-semibold">{chosen.length} selected</span>
              <button type="button" onClick={() => update(chosen, { status: "published" }, "Published")}>Publish</button>
              <button type="button" onClick={() => update(chosen, { status: "draft" }, "Moved to draft")}>Move to draft</button>
              <button type="button" onClick={() => addToSeries(chosen)}>Add to series</button>
              <button type="button" onClick={() => notify(chosen)}>Notify subscribers</button>
              <button type="button" className="text-[#E5521A]" onClick={() => remove(chosen)}>Delete</button>
              <button type="button" className="ml-auto opacity-70" onClick={() => setSelected([])}>Cancel</button>
            </motion.div>
          )}
        </AnimatePresence>

        {!isLoading && !rows.length ? (
          <Empty>{sermons.length ? "Nothing matches these filters." : "No sermons yet."}</Empty>
        ) : phone ? (
          <div className="flex flex-col">
            {shown.map((s) => (
              <div key={s.id} className="flex items-center gap-3 border-b border-[var(--o-line)] py-3">
                <Link href={`/sermons/${s.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="block h-[52px] w-[80px] shrink-0 overflow-hidden rounded-md">
                    <Thumb sources={thumbSources(s)} title={s.title} className="h-full w-full object-cover" />
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="serif line-clamp-2 text-base leading-snug">{s.title}</span>
                    <span className="flex items-center gap-2 text-[11px] text-[var(--o-faint)]">{shortDate(s.date)} · {DAY_LABEL[s.serviceDay]} <Pill status={s.status} /></span>
                  </span>
                </Link>
                {rowMenu(s)}
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[var(--o-line)]">
            <div className="min-w-[820px]">
              <div className={`${cols} s-label border-b border-[var(--o-line)] bg-[var(--o-bg2)]`}>
                <button type="button" aria-label="Select all on this page" className={box(pageTicked)} onClick={tickPage}>
                  {pageTicked && <Check className="h-3 w-3" />}
                </button>
                <span>Title &amp; scripture</span><span>Service</span><span>Date</span><span>Status</span><span>Assets</span><span className="text-right">Views</span><span />
              </div>
              {shown.map((s) => (
                <div key={s.id} className={`${cols} row-hover border-b border-[var(--o-line)] text-[13px] last:border-0 ${selected.includes(s.id) ? "bg-[var(--o-chip)]" : ""}`}>
                  <button type="button" aria-pressed={selected.includes(s.id)} aria-label={`Select ${s.title}`} className={box(selected.includes(s.id))} onClick={() => toggle(s.id)}>
                    {selected.includes(s.id) && <Check className="h-3 w-3" />}
                  </button>
                  <Link href={`/sermons/${s.id}`} className="flex min-w-0 items-center gap-3">
                    <span className="block h-10 w-16 shrink-0 overflow-hidden rounded-md">
                      <Thumb sources={thumbSources(s)} title={s.title} className="h-full w-full object-cover" />
                    </span>
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="serif truncate text-base">{s.title}</span>
                      <span className="flex flex-wrap gap-1 text-[11px]">
                        {hasRefs(s) ? (
                          <>
                            {refsOf(s).slice(0, 2).map((r) => <span key={r} className="rounded-full border border-[var(--o-line2)] px-[7px] text-[var(--o-mute)]">{r}</span>)}
                            {refsOf(s).length > 2 && <span className="text-[var(--o-faint)]">+{refsOf(s).length - 2}</span>}
                          </>
                        ) : (
                          <span className="text-[var(--o-ember-ink)]">+ Add scripture</span>
                        )}
                      </span>
                    </span>
                  </Link>
                  <span className="text-[var(--o-mute)]">{DAY_LABEL[s.serviceDay]}</span>
                  <span className="tabular-nums text-[var(--o-mute)]">{shortDate(s.date)}</span>
                  <span><Pill status={s.status} /></span>
                  <span className="flex gap-2">
                    <FileText aria-label={s.outline ? "Has outline" : "No outline"} className={`h-3.5 w-3.5 ${s.outline ? "" : "opacity-25"}`} />
                    <Play aria-label={s.videoUrl ? "Has video" : "No video"} className={`h-3.5 w-3.5 ${s.videoUrl ? "fill-current" : "opacity-25"}`} />
                  </span>
                  <span className="text-right tabular-nums text-[var(--o-mute)]">{(s.viewCount ?? 0).toLocaleString()}</span>
                  {rowMenu(s)}
                </div>
              ))}
            </div>
          </div>
        )}
        <Pager {...pager} />
      </div>
    </Shell>
  );
}
