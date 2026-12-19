import { Link } from "wouter";
import { Headline } from "@/components/motion";

export default function NotFound() {
  return (
    <main className="px-page min-h-[60vh] flex flex-col items-center justify-center gap-7 text-center py-24">
      <span className="eyebrow">404</span>
      <Headline text="This path leads nowhere." className="h-page m-0" />
      <p className="m-0 text-[var(--o-mute)]">“Ask for the old paths, where is the good way.” Jeremiah 6:16</p>
      <Link href="/" className="chip">(return home)</Link>
    </main>
  );
}
