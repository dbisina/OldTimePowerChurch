import { useState } from "react";
import { motion } from "framer-motion";
import { Download } from "lucide-react";
import type { Sermon } from "@shared/schema";
import { Empty, Seg, Shell } from "./ui";
import { dateInput, downloadCsv, useAdmin } from "./lib";

interface Data {
  totalViews: number;
  uniqueVisitors: number;
  topPages: { pagePath: string; pageType: string; views: number }[];
  viewsByDay: { date: string; views: number }[];
}

export default function Analytics() {
  const [range, setRange] = useState<"7" | "30" | "90">("30");
  const data = useAdmin<Data>("/api/admin/analytics").data;
  const live = useAdmin<{ active: number }>("/api/admin/analytics/active").data?.active;
  const sermons = useAdmin<Sermon[]>("/api/admin/sermons").data ?? [];

  const byDate = new Map((data?.viewsByDay ?? []).map((d) => [String(d.date).slice(0, 10), Number(d.views)]));
  const days = Array.from({ length: Number(range) }, (_, i) => {
    const date = new Date(Date.now() - (Number(range) - 1 - i) * 86_400_000);
    return { key: dateInput(date), date, views: byDate.get(dateInput(date)) ?? 0, service: [0, 2, 5].includes(date.getDay()) };
  });
  const max = Math.max(1, ...days.map((d) => d.views));
  const top = [...sermons].sort((a, b) => (b.viewCount ?? 0) - (a.viewCount ?? 0));
  const total = (key: "viewCount" | "likeCount" | "commentCount") => sermons.reduce((n, s) => n + (s[key] ?? 0), 0);

  const exportCsv = () =>
    downloadCsv(`analytics-${dateInput(new Date())}.csv`, [
      ["Date", "Page views"],
      ...days.map((d) => [d.key, d.views]),
      [],
      ["Sermon", "Views", "Amens", "Comments"],
      ...top.map((s) => [s.title, s.viewCount ?? 0, s.likeCount ?? 0, s.commentCount ?? 0]),
    ]);

  return (
    <Shell
      crumb={live ? `${live} on the site now` : "Community"}
      title="Analytics"
      actions={
        <>
          <Seg label="Range" value={range} onChange={setRange} options={[["7", "7 days"], ["30", "30 days"], ["90", "90 days"]]} />
          <button type="button" className="s-btn" onClick={exportCsv}><Download className="h-3.5 w-3.5" /> Export</button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3 min-[1181px]:grid-cols-5">
        {([["Page views", data?.totalViews], ["Visitors", data?.uniqueVisitors], ["Sermon views", total("viewCount")], ["Amens", total("likeCount")], ["Comments", total("commentCount")]] as const).map(([label, n]) => (
          <div key={label} className="s-card flex flex-col gap-2 p-4">
            <span className="s-label">{label}</span>
            <span className="serif text-[34px] leading-none">{Number(n ?? 0).toLocaleString()}</span>
          </div>
        ))}
      </div>

      <section className="mt-5 rounded-xl border border-[var(--o-line)] p-4">
        <div className="mb-4 flex justify-between text-sm font-medium">
          Page views by day <span className="text-xs font-normal text-[var(--o-faint)]">Service days in orange</span>
        </div>
        <div role="img" aria-label={`Page views over the last ${range} days`} className="flex h-[180px] items-end gap-px min-[861px]:gap-[3px]">
          {days.map((d) => (
            <motion.span
              key={d.key}
              title={`${d.date.toDateString()}: ${d.views}`}
              className={`min-w-0 flex-1 rounded-t-sm ${d.service ? "bg-[var(--o-ember)]" : "bg-[var(--o-line2)]"}`}
              initial={{ height: 2 }}
              animate={{ height: (d.views / max) * 178 + 2 }}
              transition={{ duration: 0.5 }}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-[var(--o-faint)]">
          <span>{days[0]?.key}</span>
          <span>{days[days.length - 1]?.key}</span>
        </div>
      </section>

      <div className="mt-5 grid items-start gap-4 min-[1181px]:grid-cols-[1.4fr_1fr]">
        <section className="rounded-xl border border-[var(--o-line)] p-4">
          <h2 className="mb-2 text-sm font-medium">By sermon</h2>
          {!top.length && <Empty>No sermons yet.</Empty>}
          {!!top.length && (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="s-label text-right">
                  <th className="py-2 text-left font-semibold">Sermon</th>
                  <th className="font-semibold">Views</th>
                  <th className="font-semibold">Amens</th>
                  <th className="font-semibold">Comments</th>
                </tr>
              </thead>
              <tbody>
                {top.slice(0, 12).map((s) => (
                  <tr key={s.id} className="border-t border-[var(--o-line)] text-right tabular-nums">
                    <td className="serif w-full max-w-0 truncate py-2.5 text-left text-base">{s.title}</td>
                    <td className="pl-3">{s.viewCount ?? 0}</td>
                    <td className="pl-3">{s.likeCount ?? 0}</td>
                    <td className="pl-3">{s.commentCount ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="rounded-xl border border-[var(--o-line)] p-4">
          <h2 className="mb-2 text-sm font-medium">Top pages</h2>
          {!data?.topPages?.length && <p className="text-[13px] text-[var(--o-mute)]">No visits recorded yet.</p>}
          {data?.topPages?.map((p) => (
            <div key={p.pagePath} className="flex justify-between gap-3 border-t border-[var(--o-line)] py-2 text-[13px]">
              <span className="truncate text-[var(--o-mute)]">{p.pagePath}</span>
              <span className="tabular-nums">{Number(p.views)}</span>
            </div>
          ))}
        </section>
      </div>
    </Shell>
  );
}
