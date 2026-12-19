import { useState } from "react";
import { Link } from "wouter";
import { Plus } from "lucide-react";
import type { Teaching } from "@shared/schema";
import { img } from "@/lib/church";
import { Empty, Pill, Shell, Tabs } from "./ui";
import { act, send, shortDate, useAdmin } from "./lib";

export default function Teachings() {
  const { data = [], isLoading } = useAdmin<Teaching[]>("/api/admin/teachings");
  const [tab, setTab] = useState<"all" | "draft" | "scheduled" | "published">("all");
  const rows = data.filter((t) => tab === "all" || t.status === tab);

  const remove = (t: Teaching) => {
    if (window.confirm(`Delete “${t.title}”? This cannot be undone.`)) void act(() => send("DELETE", `/api/admin/teachings/${t.id}`), "Deleted");
  };

  return (
    <Shell crumb="Content" title="Scripture teachings" actions={<Link href="/teachings/new" className="s-btn s-primary"><Plus className="h-3.5 w-3.5" /> New teaching</Link>}>
      <Tabs
        value={tab}
        onChange={setTab}
        options={(["all", "draft", "scheduled", "published"] as const).map((k) => [k, k === "all" ? "All" : k === "draft" ? "Drafts" : k === "scheduled" ? "Scheduled" : "Published", data.filter((t) => k === "all" || t.status === k).length] as const)}
      />
      {!isLoading && !rows.length && <Empty>Nothing written here yet.</Empty>}
      {rows.map((t) => (
        <div key={t.id} className="row-hover flex items-center gap-3.5 border-b border-[var(--o-line)] py-3">
          <Link href={`/teachings/${t.id}`} className="flex min-w-0 flex-1 items-center gap-3.5">
            <img src={t.coverUrl || img("reading")} alt="" loading="lazy" className="h-[52px] w-[80px] shrink-0 rounded-md object-cover" />
            <span className="flex min-w-0 flex-col gap-1">
              <span className="serif truncate text-lg">{t.title}</span>
              <span className="truncate text-[11px] text-[var(--o-faint)]">{t.kind} · {t.author}{t.ref ? ` · ${t.ref}` : ""} · edited {shortDate(t.updatedAt)}</span>
            </span>
          </Link>
          <span className="hide-sm text-xs tabular-nums text-[var(--o-faint)]">{t.viewCount} reads</span>
          <Pill status={t.status} />
          <button type="button" className="s-danger text-xs" onClick={() => remove(t)}>Delete</button>
        </div>
      ))}
    </Shell>
  );
}
