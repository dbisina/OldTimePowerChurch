import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { CHURCH, GATHERINGS } from "@/lib/church";

interface ConnectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ConnectModal({ open, onOpenChange }: ConnectModalProps) {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", email: "", serviceDay: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          preferredServiceDay: form.serviceDay || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({ title: "Welcome to the family", description: "Thank you for connecting with us." });
      setForm({ name: "", email: "", serviceDay: "" });
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Could not connect you",
        description: error instanceof Error && error.message ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="w-[calc(100vw-24px)] max-w-[440px] gap-5 rounded-none border-[var(--o-line2)] bg-[var(--o-card)] p-7"
        data-testid="modal-connect"
      >
        <span className="eyebrow">{CHURCH.name}</span>
        <DialogTitle className="serif text-[34px] leading-[1.05] font-normal">
          Walk with <em>us</em>
        </DialogTitle>
        <DialogDescription className="text-[13px] text-[var(--o-mute)]">
          Leave your name and we will keep you close: the weekly word and news of what is coming.
        </DialogDescription>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="field">
            <span>Name</span>
            <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="field">
            <span>Email</span>
            <input
              className="input"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Gathering you hope to join</span>
            <select
              className="input"
              value={form.serviceDay}
              onChange={(e) => setForm({ ...form, serviceDay: e.target.value })}
            >
              <option value="">Not sure yet</option>
              {GATHERINGS.map((g) => (
                <option key={g.key} value={g.key}>
                  {g.day} · {g.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={busy} className="btn-ember">
            {busy ? "Sending…" : "Stay close"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
