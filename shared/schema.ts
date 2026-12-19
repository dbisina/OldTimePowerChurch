import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Service days enum
export const serviceDays = ["sun", "tue", "fri"] as const;
export type ServiceDay = (typeof serviceDays)[number];

export const serviceDayNames: Record<ServiceDay, string> = {
  sun: "Saviour's Exaltation Service (Sunday)",
  tue: "Scripture Expository Service (Tuesday)",
  fri: "Spirit Empowerment Service (Friday)",
};

// Every table has row security on: the server's database role bypasses it, Supabase's public data API does not.
// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("editor"), // admin, editor, viewer
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow(),
}).enableRLS();

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  role: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export interface Chapter {
  time: number; // seconds from the start of the video
  title: string;
}

// Sermons table
export const sermons = pgTable("sermons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  preacher: text("preacher").notNull(),
  serviceDay: text("service_day").notNull(), // sun, tue, fri
  date: timestamp("date").notNull(),
  videoUrl: text("video_url"),
  thumbnailUrl: text("thumbnail_url"),
  startSec: integer("start_sec").notNull().default(0),
  endSec: integer("end_sec"),
  excerpt: text("excerpt"),
  outline: text("outline"), // Plain text extracted from uploaded documents
  outlineRichText: text("outline_rich_text"),
  outlineDocUrl: text("outline_doc_url"),
  scriptures: text("scriptures").array(),
  tags: text("tags").array(),
  featured: boolean("featured").default(false),
  status: text("status").notNull().default("published"), // draft, scheduled, published
  publishAt: timestamp("publish_at"), // when a scheduled sermon goes live
  series: text("series"),
  part: integer("part"),
  chapters: jsonb("chapters").$type<Chapter[]>(),
  allowComments: boolean("allow_comments").notNull().default(true),
  // Engagement counters
  viewCount: integer("view_count").default(0),
  likeCount: integer("like_count").default(0),
  commentCount: integer("comment_count").default(0),
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}).enableRLS();

export const insertSermonSchema = createInsertSchema(sermons).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSermon = z.infer<typeof insertSermonSchema>;
export type Sermon = typeof sermons.$inferSelect;

// Announcements table
export const announcements = pgTable("announcements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  type: text("type").notNull().default("non_graphic"), // graphic, non_graphic
  contentHtml: text("content_html"),
  graphicUrl: text("graphic_url"),
  publishedAt: timestamp("published_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at"),
  pinned: boolean("pinned").default(false),
  pinOrder: integer("pin_order").notNull().default(0),
  kind: text("kind").notNull().default("notice"), // event, notice
  verse: text("verse"),
  showOnHome: boolean("show_on_home").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}).enableRLS();

export const insertAnnouncementSchema = createInsertSchema(announcements).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertAnnouncement = z.infer<typeof insertAnnouncementSchema>;
export type Announcement = typeof announcements.$inferSelect;

// Newsletter Subscribers table
export const subscribers = pgTable("subscribers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  source: text("source").default("website"), // website, telegram, manual
  tags: text("tags").array(),
  preferredServiceDay: text("preferred_service_day"),
  status: text("status").notNull().default("active"), // active, unsubscribed
  unsubscribeToken: varchar("unsubscribe_token").default(sql`gen_random_uuid()`),
  subscribedAt: timestamp("subscribed_at").defaultNow(),
  unsubscribedAt: timestamp("unsubscribed_at"),
}).enableRLS();

export const insertSubscriberSchema = createInsertSchema(subscribers).omit({
  id: true,
  subscribedAt: true,
  unsubscribedAt: true,
});

export type InsertSubscriber = z.infer<typeof insertSubscriberSchema>;
export type Subscriber = typeof subscribers.$inferSelect;

// Worship/Prayer content table
export const worshipPrayer = pgTable("worship_prayer", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  category: text("category").notNull(), // worship, prayer
  videoUrl: text("video_url"),
  startSec: integer("start_sec").default(0),
  endSec: integer("end_sec"),
  lyrics: text("lyrics"),
  chordChart: text("chord_chart"),
  attachments: text("attachments").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}).enableRLS();

export const insertWorshipPrayerSchema = createInsertSchema(worshipPrayer).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertWorshipPrayer = z.infer<typeof insertWorshipPrayerSchema>;
export type WorshipPrayer = typeof worshipPrayer.$inferSelect;

// Comments table for sermon engagement
export const comments = pgTable("comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sermonId: varchar("sermon_id").notNull().references(() => sermons.id, { onDelete: "cascade" }),
  authorName: text("author_name").notNull(),
  authorEmail: text("author_email"),
  content: text("content").notNull(),
  approved: boolean("approved").default(false), // Moderation - comments require approval
  rejected: boolean("rejected").notNull().default(false),
  reply: text("reply"), // answer posted by the church
  repliedAt: timestamp("replied_at"),
  createdAt: timestamp("created_at").defaultNow(),
}).enableRLS();

export const insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  createdAt: true,
  approved: true,
  rejected: true,
  reply: true,
  repliedAt: true,
});

export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;

// Likes table for tracking unique likes per visitor
export const likes = pgTable("likes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sermonId: varchar("sermon_id").notNull().references(() => sermons.id, { onDelete: "cascade" }),
  visitorId: text("visitor_id").notNull(), // Cookie-based identifier for anonymous likes
  createdAt: timestamp("created_at").defaultNow(),
}).enableRLS();

export const insertLikeSchema = createInsertSchema(likes).omit({
  id: true,
  createdAt: true,
});

export type InsertLike = z.infer<typeof insertLikeSchema>;
export type Like = typeof likes.$inferSelect;

// Page views table for detailed analytics
export const pageViews = pgTable("page_views", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pagePath: text("page_path").notNull(), // e.g., /sermons/my-sermon-slug
  pageType: text("page_type").notNull(), // sermon, announcement, home, about, etc.
  resourceId: varchar("resource_id"), // sermon ID or announcement ID if applicable
  visitorId: text("visitor_id"), // Cookie-based identifier
  userAgent: text("user_agent"),
  referrer: text("referrer"),
  country: text("country"),
  viewedAt: timestamp("viewed_at").defaultNow(),
}).enableRLS();

export const insertPageViewSchema = createInsertSchema(pageViews).omit({
  id: true,
  viewedAt: true,
});

export type InsertPageView = z.infer<typeof insertPageViewSchema>;
export type PageView = typeof pageViews.$inferSelect;

// Visit, prayer and general messages sent from the contact page
export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reason: text("reason").notNull(), // visit, prayer, other
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  gathering: text("gathering"), // sun, tue, fri
  message: text("message").notNull(),
  isPrivate: boolean("is_private").notNull().default(false),
  status: text("status").notNull().default("unread"), // unread, read, archived
  createdAt: timestamp("created_at").defaultNow(),
}).enableRLS();

export const insertMessageSchema = z.object({
  reason: z.enum(["visit", "prayer", "other"]),
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).nullish(),
  gathering: z.enum(serviceDays).nullish(),
  message: z.string().trim().min(1).max(5000),
  isPrivate: z.boolean().default(false),
});

export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;

// Site settings, one JSON document per key
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
}).enableRLS();

export const siteSettingsSchema = z.object({
  email: z.string().trim().max(200).default(""),
  phone: z.string().trim().max(40).default(""),
  address: z.string().trim().max(300).default(""),
  liveUrl: z.string().trim().max(500).default(""),
  services: z
    .array(
      z.object({
        key: z.enum(serviceDays),
        name: z.string().trim().min(1).max(80),
        hour: z.number().int().min(0).max(23),
        minute: z.number().int().min(0).max(59),
      }),
    )
    .default([]),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

// Written Scripture teachings
export const teachingBlockSchema = z.object({
  type: z.enum(["p", "h2", "h3", "quote", "list", "image", "video", "scripture", "keyverse", "wordstudy", "parallel", "reflect"]),
  text: z.string().max(20000).optional(),
  ref: z.string().max(120).optional(),
  refs: z.array(z.string().max(120)).max(12).optional(),
  url: z.string().max(1000).optional(),
  term: z.string().max(120).optional(),
  time: z.number().int().min(0).optional(),
});

export type TeachingBlock = z.infer<typeof teachingBlockSchema>;

export const teachings = pgTable("teachings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  dek: text("dek"),
  kind: text("kind").notNull().default("Insights"),
  ref: text("ref"),
  author: text("author").notNull(),
  series: text("series"),
  part: integer("part"),
  coverUrl: text("cover_url"),
  videoUrl: text("video_url"),
  blocks: jsonb("blocks").$type<TeachingBlock[]>().notNull().default([]),
  passages: text("passages").array(),
  status: text("status").notNull().default("draft"), // draft, scheduled, published
  publishAt: timestamp("publish_at"),
  featured: boolean("featured").notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}).enableRLS();

const optionalText = (max: number) => z.string().trim().max(max).nullish();

export const insertTeachingSchema = z.object({
  title: z.string().trim().min(1).max(200),
  dek: optionalText(400),
  kind: z.string().trim().min(1).max(40).default("Insights"),
  ref: optionalText(120),
  author: z.string().trim().min(1).max(120),
  series: optionalText(120),
  part: z.number().int().min(1).nullish(),
  coverUrl: optionalText(1000),
  videoUrl: optionalText(1000),
  blocks: z.array(teachingBlockSchema).max(400).default([]),
  passages: z.array(z.string().max(120)).max(60).nullish(),
  status: z.enum(["draft", "scheduled", "published"]).default("draft"),
  publishAt: z.coerce.date().nullish(),
  featured: z.boolean().default(false),
});

export type InsertTeaching = z.infer<typeof insertTeachingSchema>;
export type Teaching = typeof teachings.$inferSelect;

/** Whether a draft/scheduled/published record should be visible to the public. */
export function isLive(item: { status: string; publishAt: Date | string | null }, now = new Date()): boolean {
  if (item.status === "published") return true;
  return item.status === "scheduled" && !!item.publishAt && new Date(item.publishAt) <= now;
}
