/** Data access and small helpers shared by the Studio screens. */
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { authFetch, queryClient } from "@/lib/queryClient";
import { toast } from "@/hooks/use-toast";

export interface AdminUser {
  id?: string;
  username: string;
  email: string;
  role: string;
}

export function currentUser(): AdminUser | null {
  try {
    return JSON.parse(localStorage.getItem("adminUser") ?? "null") as AdminUser | null;
  } catch {
    return null;
  }
}

export function signOut() {
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminUser");
  queryClient.clear();
  window.location.assign("/login");
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    signOut();
    throw new Error("Please sign in again.");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data as T;
}

/** GET with the Studio token. */
export function useAdmin<T>(url: string, enabled = true) {
  return useQuery<T>({
    queryKey: ["studio", url],
    queryFn: async () => parse<T>(await authFetch(url)),
    enabled,
    staleTime: 30_000,
  });
}

export async function send<T = unknown>(method: string, url: string, body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  const res = await authFetch(url, {
    method,
    headers: body && !form ? { "Content-Type": "application/json" } : undefined,
    body: body ? (form ? body : JSON.stringify(body)) : undefined,
  });
  return parse<T>(res);
}

/** Run a change, say what happened, then refresh every list. */
export async function act(work: () => Promise<unknown>, done?: string): Promise<boolean> {
  try {
    await work();
    if (done) toast({ title: done });
    return true;
  } catch (error) {
    toast({
      title: "That did not work",
      description: error instanceof Error ? error.message : "Please try again.",
      variant: "destructive",
    });
    return false;
  } finally {
    await queryClient.invalidateQueries();
  }
}

export function useIsPhone(): boolean {
  const query = "(max-width: 860px)";
  const [phone, setPhone] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setPhone(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return phone;
}

export const DAY_LABEL: Record<string, string> = { sun: "Sunday", tue: "Tuesday", fri: "Friday" };

export function shortDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

/** "YYYY-MM-DD" in local time, for date inputs. */
export function dateInput(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** "YYYY-MM-DDTHH:mm" in local time, for datetime inputs. */
export function dateTimeInput(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export function toSeconds(value: string): number {
  const parts = value.trim().split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

export function fromSeconds(value: number | null | undefined): string {
  if (!value) return "";
  const h = Math.floor(value / 3600);
  const m = Math.floor((value % 3600) / 60);
  const s = String(value % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const cell = (value: string | number) => {
    let text = String(value);
    // Stop spreadsheet programs running a visitor's text as a formula.
    if (/^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
