/**
 * Routes added with the redesign: messages, settings, teachings and the extra
 * Studio operations. Admin paths are already behind authenticateToken, which
 * routes.ts mounts on /api/admin before this module registers.
 */
import type { Express, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import {
  announcements,
  comments,
  insertMessageSchema,
  insertTeachingSchema,
  isLive,
  messages,
  sermons,
  settings,
  siteSettingsSchema,
  subscribers,
  teachings,
  users,
  type SiteSettings,
} from "@shared/schema";
import { db } from "./db";
import { emailService } from "./email";
import type { AuthedRequest } from "./auth";

type Handler = (req: AuthedRequest, res: Response) => Promise<unknown>;

/** Turns validation and database errors into JSON responses. */
function handle(label: string, handler: Handler) {
  return async (req: Request, res: Response) => {
    try {
      await handler(req as AuthedRequest, res);
    } catch (error) {
      if (error instanceof z.ZodError) {
        const issue = error.issues[0];
        return res.status(400).json({ error: `${issue.path.join(".") || "input"}: ${issue.message}` });
      }
      console.error(`${label} failed:`, error);
      res.status(500).json({ error: `${label} failed` });
    }
  };
}

const notFound = (res: Response) => res.status(404).json({ error: "Not found" });

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function teachingSlug(title: string): Promise<string> {
  const base = slugify(title) || "teaching";
  let slug = base;
  for (let n = 1; ; n++) {
    const [clash] = await db.select({ id: teachings.id }).from(teachings).where(eq(teachings.slug, slug));
    if (!clash) return slug;
    slug = `${base}-${n}`;
  }
}

export async function readSettings(): Promise<SiteSettings> {
  const [row] = await db.select().from(settings).where(eq(settings.key, "site"));
  return siteSettingsSchema.parse(row?.value ?? {});
}

// A small in-memory throttle so the public forms cannot be used to flood the inbox.
const recent = new Map<string, number[]>();
function throttled(ip: string, limit = 5, windowMs = 10 * 60_000): boolean {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > limit;
}

export function registerContentRoutes(app: Express) {
  // ---------- public ----------
  app.get(
    "/api/settings",
    handle("Loading settings", async (_req, res) => res.json(await readSettings())),
  );

  app.post(
    "/api/contact",
    handle("Sending your message", async (req, res) => {
      if (throttled(req.ip ?? "unknown")) {
        return res.status(429).json({ error: "Too many messages. Please try again in a few minutes." });
      }
      const data = insertMessageSchema.parse(req.body);
      const [saved] = await db.insert(messages).values(data).returning();
      try {
        await emailService.sendAdminMessageNotification(saved);
      } catch (error) {
        console.error("Message notification failed:", error);
      }
      res.status(201).json({ ok: true });
    }),
  );

  app.get(
    "/api/teachings",
    handle("Loading teachings", async (_req, res) => {
      const rows = await db.select().from(teachings).orderBy(desc(teachings.publishAt), desc(teachings.createdAt));
      res.json(rows.filter((t) => isLive(t)));
    }),
  );

  app.get(
    "/api/teachings/:slug",
    handle("Loading the teaching", async (req, res) => {
      const [row] = await db.select().from(teachings).where(eq(teachings.slug, req.params.slug));
      if (!row || !isLive(row)) return notFound(res);
      await db
        .update(teachings)
        .set({ viewCount: sql`${teachings.viewCount} + 1` })
        .where(eq(teachings.id, row.id));
      res.json(row);
    }),
  );

  // ---------- Studio: sermons ----------
  app.get(
    "/api/admin/sermons",
    handle("Loading sermons", async (_req, res) => {
      res.json(await db.select().from(sermons).orderBy(desc(sermons.date)));
    }),
  );

  // ---------- Studio: teachings ----------
  app.get(
    "/api/admin/teachings",
    handle("Loading teachings", async (_req, res) => {
      res.json(await db.select().from(teachings).orderBy(desc(teachings.updatedAt)));
    }),
  );

  app.post(
    "/api/admin/teachings",
    handle("Saving the teaching", async (req, res) => {
      const data = insertTeachingSchema.parse(req.body);
      const [row] = await db
        .insert(teachings)
        .values({
          ...data,
          publishAt: data.publishAt ?? (data.status === "published" ? new Date() : null),
          slug: await teachingSlug(data.title),
        })
        .returning();
      res.status(201).json(row);
    }),
  );

  app.put(
    "/api/admin/teachings/:id",
    handle("Saving the teaching", async (req, res) => {
      const data = insertTeachingSchema.parse(req.body);
      const [current] = await db
        .select({ publishAt: teachings.publishAt })
        .from(teachings)
        .where(eq(teachings.id, req.params.id));
      if (!current) return notFound(res);
      // The editor sends no date for drafts and published pieces; keep the original one.
      const now = new Date();
      const earlier = current.publishAt && current.publishAt <= now ? current.publishAt : null;
      const publishAt =
        data.status === "scheduled"
          ? (data.publishAt ?? null)
          : (data.publishAt ?? earlier ?? (data.status === "published" ? now : null));
      const [row] = await db
        .update(teachings)
        .set({ ...data, publishAt, updatedAt: now })
        .where(eq(teachings.id, req.params.id))
        .returning();
      return row ? res.json(row) : notFound(res);
    }),
  );

  app.delete(
    "/api/admin/teachings/:id",
    handle("Deleting the teaching", async (req, res) => {
      const rows = await db.delete(teachings).where(eq(teachings.id, req.params.id)).returning();
      return rows.length ? res.json({ ok: true }) : notFound(res);
    }),
  );

  // ---------- Studio: comments ----------
  app.get(
    "/api/admin/comments",
    handle("Loading comments", async (_req, res) => {
      const rows = await db
        .select({ comment: comments, sermonTitle: sermons.title, sermonSlug: sermons.slug })
        .from(comments)
        .innerJoin(sermons, eq(comments.sermonId, sermons.id))
        .orderBy(desc(comments.createdAt));
      res.json(rows.map((r) => ({ ...r.comment, sermonTitle: r.sermonTitle, sermonSlug: r.sermonSlug })));
    }),
  );

  app.put(
    "/api/admin/comments/:id",
    handle("Updating the comment", async (req, res) => {
      const { status, reply } = z
        .object({
          status: z.enum(["pending", "approved", "rejected"]).optional(),
          reply: z.string().trim().max(2000).nullable().optional(),
        })
        .parse(req.body);
      const patch: Partial<typeof comments.$inferInsert> = {};
      if (status) {
        patch.approved = status === "approved";
        patch.rejected = status === "rejected";
      }
      if (reply !== undefined) {
        patch.reply = reply || null;
        patch.repliedAt = reply ? new Date() : null;
      }
      const [row] = await db.update(comments).set(patch).where(eq(comments.id, req.params.id)).returning();
      return row ? res.json(row) : notFound(res);
    }),
  );

  // ---------- Studio: messages and prayer requests ----------
  app.get(
    "/api/admin/messages",
    handle("Loading messages", async (_req, res) => {
      res.json(await db.select().from(messages).orderBy(desc(messages.createdAt)));
    }),
  );

  app.put(
    "/api/admin/messages/:id",
    handle("Updating the message", async (req, res) => {
      const { status } = z.object({ status: z.enum(["unread", "read", "archived"]) }).parse(req.body);
      const [row] = await db.update(messages).set({ status }).where(eq(messages.id, req.params.id)).returning();
      return row ? res.json(row) : notFound(res);
    }),
  );

  app.delete(
    "/api/admin/messages/:id",
    handle("Deleting the message", async (req, res) => {
      const rows = await db.delete(messages).where(eq(messages.id, req.params.id)).returning();
      return rows.length ? res.json({ ok: true }) : notFound(res);
    }),
  );

  // ---------- Studio: announcements ----------
  app.get(
    "/api/admin/announcements",
    handle("Loading announcements", async (_req, res) => {
      res.json(await db.select().from(announcements).orderBy(desc(announcements.publishedAt)));
    }),
  );

  app.put(
    "/api/admin/pins",
    handle("Saving pins", async (req, res) => {
      const { ids } = z.object({ ids: z.array(z.string()).max(3, "Only three can be pinned") }).parse(req.body);
      await db.transaction(async (tx) => {
        await tx.update(announcements).set({ pinned: false, pinOrder: 0 }).where(eq(announcements.pinned, true));
        for (let i = 0; i < ids.length; i++) {
          await tx.update(announcements).set({ pinned: true, pinOrder: i }).where(eq(announcements.id, ids[i]));
        }
      });
      res.json({ ok: true });
    }),
  );

  // ---------- Studio: broadcast ----------
  app.post(
    "/api/admin/broadcast",
    handle("Sending the email", async (req, res) => {
      const { subject, body } = z
        .object({ subject: z.string().trim().min(1).max(160), body: z.string().trim().min(1).max(10000) })
        .parse(req.body);
      const list = await db
        .select()
        .from(subscribers)
        .where(and(eq(subscribers.status, "active")));
      const sent = await emailService.sendBroadcast(subject, body, list);
      res.json({ sent, total: list.length });
    }),
  );

  // ---------- Studio: settings and team (admin role) ----------
  app.put(
    "/api/admin/settings",
    handle("Saving settings", async (req, res) => {
      if (req.user?.role !== "admin") return res.status(403).json({ error: "Admin access required" });
      const value = siteSettingsSchema.parse(req.body);
      await db
        .insert(settings)
        .values({ key: "site", value })
        .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
      res.json(value);
    }),
  );

  const role = z.enum(["admin", "editor", "viewer"]);
  const password = z.string().min(8, "Use at least 8 characters").max(200);

  app.post(
    "/api/admin/users",
    handle("Adding the team member", async (req, res) => {
      const data = z
        .object({ username: z.string().trim().min(2).max(60), email: z.string().trim().email(), password, role })
        .parse(req.body);
      const [clash] = await db.select({ id: users.id }).from(users).where(eq(users.email, data.email));
      if (clash) return res.status(400).json({ error: "That email already has an account" });
      const [row] = await db
        .insert(users)
        .values({ ...data, password: await bcrypt.hash(data.password, 10) })
        .returning();
      res.status(201).json({ id: row.id, username: row.username, email: row.email, role: row.role });
    }),
  );

  app.put(
    "/api/admin/users/:id",
    handle("Updating the team member", async (req, res) => {
      const data = z.object({ role: role.optional(), password: password.optional() }).parse(req.body);
      if (data.role && req.params.id === req.user?.id && data.role !== "admin") {
        return res.status(400).json({ error: "You cannot remove your own admin role" });
      }
      const patch: Partial<typeof users.$inferInsert> = {};
      if (data.role) patch.role = data.role;
      if (data.password) patch.password = await bcrypt.hash(data.password, 10);
      const [row] = await db.update(users).set(patch).where(eq(users.id, req.params.id)).returning();
      return row ? res.json({ id: row.id, username: row.username, email: row.email, role: row.role }) : notFound(res);
    }),
  );

  app.delete(
    "/api/admin/users/:id",
    handle("Removing the team member", async (req, res) => {
      if (req.params.id === req.user?.id) return res.status(400).json({ error: "You cannot remove yourself" });
      const rows = await db.delete(users).where(eq(users.id, req.params.id)).returning();
      return rows.length ? res.json({ ok: true }) : notFound(res);
    }),
  );

  // ---------- Studio: own password ----------
  app.put(
    "/api/admin/password",
    handle("Changing your password", async (req, res) => {
      const data = z.object({ current: z.string().min(1), next: password }).parse(req.body);
      const [me] = await db.select().from(users).where(eq(users.id, req.user!.id));
      if (!me || !(await bcrypt.compare(data.current, me.password))) {
        return res.status(400).json({ error: "Your current password is not right" });
      }
      await db.update(users).set({ password: await bcrypt.hash(data.next, 10) }).where(eq(users.id, me.id));
      res.json({ ok: true });
    }),
  );
}
