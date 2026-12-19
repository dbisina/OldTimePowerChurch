import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertSermonSchema,
  insertAnnouncementSchema,
  insertSubscriberSchema,
  insertWorshipPrayerSchema,
  insertCommentSchema,
  isLive
} from "@shared/schema";
import { registerContentRoutes } from "./content";
import bcrypt from "bcryptjs";
import multer from "multer";
import mammoth from "mammoth";
import { v2 as cloudinary } from "cloudinary";
// @ts-ignore - pdf-parse is a CommonJS module
import pdf from "pdf-parse";
import { emailService } from "./email";
import { authenticateToken, requireWriteAccess, requireAdmin, signToken } from "./auth";


// Configure Cloudinary (credentials must be set in environment variables)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});


// Removed Nodemailer config in favor of Resend service


/**
 * Generate a URL-friendly slug from a title string
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/[\s_-]+/g, '-') // Replace spaces, underscores, hyphens with single hyphen
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
}

// Configure multer for memory storage (we don't save files, just extract text)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
      'application/msword' // .doc (may not parse well)
    ];
    if (allowedTypes.includes(file.mimetype) ||
      file.originalname.endsWith('.docx') ||
      file.originalname.endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed'));
    }
  }
});

// Configure multer for image uploads - use memory storage for Cloudinary
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit for images
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, GIF, and WebP images are allowed'));
    }
  }
});

function unsubscribedPage(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Unsubscribed · Old Time Power Church</title>
  <link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;1,6..96,500&family=Inter+Tight:wght@400&display=swap" rel="stylesheet">
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0C0A09;color:#F3EBE2;font:15px/1.5 'Inter Tight',sans-serif;text-align:center;padding:24px}
    h1{font:400 56px/1.05 'Bodoni Moda',serif;margin:0 0 16px}
    a{font:italic 500 18px 'Bodoni Moda',serif;background:#F3EBE2;color:#0C0A09;padding:2px 8px 4px;text-decoration:none}
    p{color:#B5A99D;margin:0 0 28px}
  </style>
</head>
<body>
  <main>
    <h1>Unsubscribed</h1>
    <p>You will not receive any more emails from us.</p>
    <a href="/">(return home)</a>
  </main>
</body>
</html>`;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Everything only the Studio should reach needs a signed-in user.
  app.use(
    ["/api/admin", "/api/upload-image", "/api/extract-document", "/api/youtube"],
    authenticateToken,
    requireWriteAccess,
  );
  app.use("/api/admin/users", requireAdmin);

  registerContentRoutes(app);

  // ==================== AUTH ROUTES ====================

  // Login
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = signToken(user);

      // Update last login
      await storage.updateUser(user.id, { lastLogin: new Date() } as any);

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          role: user.role,
        }
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  // Whether the first admin account still needs to be created
  app.get("/api/auth/setup", async (_req: Request, res: Response) => {
    try {
      const users = await storage.getAllUsers();
      res.json({ needsSetup: users.length === 0 });
    } catch (error) {
      console.error("Setup check error:", error);
      res.status(500).json({ error: "Setup check failed" });
    }
  });

  // Register (first admin only; later accounts are created from the Studio)
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      if ((await storage.getAllUsers()).length > 0) {
        return res.status(403).json({ error: "Registration is closed. Ask an admin for an account." });
      }

      const { username, email, password } = req.body;

      if (!username || !email || !password) {
        return res.status(400).json({ error: "Username, email and password are required" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "User with this email already exists" });
      }

      const existingUsername = await storage.getUserByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ error: "Username already taken" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await storage.createUser({
        username,
        email,
        password: hashedPassword,
        role: "admin",
      });

      const token = signToken(user);

      res.status(201).json({
        token,
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          role: user.role,
        }
      });
    } catch (error) {
      console.error("Registration error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  // Verify token
  app.get("/api/auth/verify", authenticateToken, (req: Request, res: Response) => {
    res.json({ valid: true, user: (req as any).user });
  });

  // ==================== PUBLIC ROUTES ====================

  // Sermons
  app.get("/api/sermons", async (req: Request, res: Response) => {
    try {
      const { featured, serviceDay } = req.query;
      let sermons;

      if (featured === "true") {
        sermons = await storage.getFeaturedSermons();
      } else if (serviceDay) {
        sermons = await storage.getSermonsByServiceDay(serviceDay as string);
      } else {
        sermons = await storage.getAllSermons();
      }

      res.json(sermons.filter((s) => isLive(s)));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sermons" });
    }
  });

  app.get("/api/sermons/:slug", async (req: Request, res: Response) => {
    try {
      // Try to find by slug first, then by ID for backwards compatibility
      let sermon = await storage.getSermonBySlug(req.params.slug);
      if (!sermon) {
        sermon = await storage.getSermon(req.params.slug);
      }
      if (!sermon || !isLive(sermon)) {
        return res.status(404).json({ error: "Sermon not found" });
      }
      res.json(sermon);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sermon" });
    }
  });

  // Announcements
  app.get("/api/announcements", async (req: Request, res: Response) => {
    try {
      const { active, pinned } = req.query;
      let announcements;

      if (active === "true") {
        announcements = await storage.getActiveAnnouncements();
      } else if (pinned === "true") {
        announcements = await storage.getPinnedAnnouncements();
      } else {
        announcements = await storage.getAllAnnouncements();
      }

      const now = new Date();
      res.json(announcements.filter((a) => new Date(a.publishedAt) <= now));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch announcements" });
    }
  });

  app.get("/api/announcements/:slug", async (req: Request, res: Response) => {
    try {
      // Try to find by slug first, then by ID for backwards compatibility
      let announcement = await storage.getAnnouncementBySlug(req.params.slug);
      if (!announcement) {
        announcement = await storage.getAnnouncement(req.params.slug);
      }
      if (!announcement) {
        return res.status(404).json({ error: "Announcement not found" });
      }
      res.json(announcement);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch announcement" });
    }
  });

  // Newsletter subscription
  app.post("/api/subscribe", async (req: Request, res: Response) => {
    try {
      const { name, email, preferredServiceDay } = req.body;
      const tag = req.body.tag === "daily-readings" ? "daily-readings" : "newsletter";
      if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: "A name and a valid email are required" });
      }

      // Check if already subscribed
      const existing = await storage.getSubscriberByEmail(email);
      if (existing) {
        if (existing.status === "unsubscribed") {
          // Reactivate subscription
          await storage.updateSubscriber(existing.id, { status: "active" });
          return res.json({ message: "Subscription reactivated" });
        }
        if (!existing.tags?.includes(tag)) {
          await storage.updateSubscriber(existing.id, { tags: [...(existing.tags ?? []), tag] });
          return res.json({ message: "Subscription updated" });
        }
        return res.status(400).json({ error: "Email already subscribed" });
      }

      const subscriber = await storage.createSubscriber({
        name,
        email,
        source: "website",
        preferredServiceDay,
        status: "active",
        tags: [tag],
      });

      res.status(201).json({ message: "Subscribed successfully", id: subscriber.id });
    } catch (error) {
      res.status(500).json({ error: "Failed to subscribe" });
    }
  });

  // ==================== ADMIN ROUTES ====================

  // YouTube metadata endpoint
  app.get("/api/youtube/metadata", async (req: Request, res: Response) => {
    try {
      const { url } = req.query;
      if (!url || typeof url !== "string") {
        return res.status(400).json({ error: "URL is required" });
      }

      // Extract video ID
      const patterns = [
        /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
        /^([a-zA-Z0-9_-]{11})$/,
      ];
      let videoId: string | null = null;
      for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match) {
          videoId = match[1];
          break;
        }
      }

      if (!videoId) {
        return res.status(400).json({ error: "Invalid YouTube URL" });
      }

      // Fetch oEmbed data (no API key needed)
      const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
      const response = await fetch(oembedUrl);

      if (!response.ok) {
        return res.status(404).json({ error: "Video not found" });
      }

      const data = await response.json();

      res.json({
        title: data.title || "",
        author: data.author_name || "",
        thumbnail: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
        videoId,
      });
    } catch (error) {
      console.error("YouTube metadata error:", error);
      res.status(500).json({ error: "Failed to fetch video metadata" });
    }
  });

  // Document text extraction endpoint (for sermon outlines)
  app.post("/api/extract-document", upload.single('document'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const buffer = req.file.buffer;
      const filename = req.file.originalname.toLowerCase();
      let extractedText = "";

      if (filename.endsWith('.docx')) {
        // Parse DOCX using mammoth
        const result = await mammoth.extractRawText({ buffer });
        extractedText = result.value;
      } else if (filename.endsWith('.pdf')) {
        // Parse PDF using pdf-parse
        const data = await pdf(buffer);
        extractedText = data.text;
      } else {
        return res.status(400).json({ error: "Unsupported file format. Please upload a DOCX or PDF file." });
      }

      // Clean up the extracted text
      extractedText = extractedText
        .replace(/\r\n/g, '\n')  // Normalize line endings
        .replace(/\n{3,}/g, '\n\n')  // Remove excessive blank lines
        .trim();

      if (!extractedText) {
        return res.status(400).json({ error: "Could not extract text from document. The file might be empty or corrupted." });
      }

      res.json({
        text: extractedText,
        filename: req.file.originalname,
        size: req.file.size,
      });
    } catch (error) {
      console.error("Document extraction error:", error);
      res.status(500).json({ error: "Failed to extract text from document" });
    }
  });

  // Image upload endpoint (for announcement graphics) - uploads to Cloudinary
  app.post("/api/upload-image", imageUpload.single('image'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image uploaded" });
      }

      // Upload to Cloudinary
      const result = await new Promise<any>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: "otpc-announcements", // Organize in a folder
            resource_type: "image",
            transformation: [
              { quality: "auto:good" }, // Automatic quality optimization
              { fetch_format: "auto" }, // Automatic format selection (webp, etc.)
            ],
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        uploadStream.end(req.file!.buffer);
      });

      res.json({
        url: result.secure_url,
        publicId: result.public_id,
        filename: req.file.originalname,
        size: req.file.size,
        width: result.width,
        height: result.height,
      });
    } catch (error) {
      console.error("Image upload error:", error);
      res.status(500).json({ error: "Failed to upload image" });
    }
  });

  // Admin Sermons
  app.post("/api/admin/sermons", async (req: Request, res: Response) => {
    try {
      // Generate slug from title
      const baseSlug = slugify(req.body.title || 'sermon');
      let slug = baseSlug;
      let counter = 1;

      // Ensure unique slug
      while (await storage.getSermonBySlug(slug)) {
        slug = `${baseSlug}-${counter}`;
        counter++;
      }

      // Convert date string to Date object
      const body = {
        ...req.body,
        slug,
        date: req.body.date ? new Date(req.body.date) : new Date(),
        publishAt: req.body.publishAt ? new Date(req.body.publishAt) : null,
      };

      // Fetch YouTube thumbnail if videoUrl is present and thumbnailUrl is missing
      if (body.videoUrl && !body.thumbnailUrl) {
        try {
          const patterns = [
            /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
            /^([a-zA-Z0-9_-]{11})$/,
          ];
          let videoId: string | null = null;
          for (const pattern of patterns) {
            const match = body.videoUrl.match(pattern);
            if (match) {
              videoId = match[1];
              break;
            }
          }
          if (videoId) {
            body.thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
          }
        } catch (e) {
          console.error("Failed to extract thumbnail", e);
        }
      }

      const result = insertSermonSchema.safeParse(body);
      if (!result.success) {
        return res.status(400).json({ error: "Invalid sermon data", details: result.error });
      }

      const newSermon = await storage.createSermon({
        ...result.data,
        slug,
        createdBy: null
      });

      // Send email notification if enabled in request or setting
      // The frontend doesn't usually send a flag, so we default to true for new sermons
      // Or you can add a checkbox in the UI
      try {
        const subscribers = req.body.notify !== false && isLive(newSermon) ? await storage.getAllSubscribers() : [];
        await emailService.sendNewSermonNotification(newSermon, subscribers);
      } catch (emailError) {
        console.error("Failed to trigger email notification:", emailError);
        // Don't fail the request just because email failed
      }

      res.status(201).json(newSermon);
    } catch (error) {
      console.error("Create sermon error:", error);
      res.status(500).json({ error: "Failed to create sermon" });
    }
  });

  app.put("/api/admin/sermons/:id", async (req: Request, res: Response) => {
    try {
      const body = { ...req.body };

      // Convert date string to Date object if present
      if (body.date) {
        body.date = new Date(body.date);
      }
      if (body.publishAt) {
        body.publishAt = new Date(body.publishAt);
      }

      // Remove fields that shouldn't be passed to the update
      delete body.id;
      delete body.createdAt;
      delete body.updatedAt;
      const notify = body.notify === true;
      delete body.notify;
      const previous = notify ? await storage.getSermon(req.params.id) : undefined;

      // Fetch YouTube thumbnail if videoUrl is present and thumbnailUrl is missing
      if (body.videoUrl && !body.thumbnailUrl) {
        try {
          const patterns = [
            /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
            /^([a-zA-Z0-9_-]{11})$/,
          ];
          let videoId: string | null = null;
          for (const pattern of patterns) {
            const match = body.videoUrl.match(pattern);
            if (match) {
              videoId = match[1];
              break;
            }
          }
          if (videoId) {
            body.thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
          }
        } catch (e) {
          console.error("Failed to extract thumbnail", e);
        }
      }

      const sermon = await storage.updateSermon(req.params.id, body);
      if (!sermon) {
        return res.status(404).json({ error: "Sermon not found" });
      }
      // Email subscribers once, when a sermon first goes public.
      if (previous && !isLive(previous) && isLive(sermon)) {
        try {
          await emailService.sendNewSermonNotification(sermon, await storage.getAllSubscribers());
        } catch (emailError) {
          console.error("Failed to trigger email notification:", emailError);
        }
      }
      res.json(sermon);
    } catch (error) {
      console.error("Update sermon error:", error);
      const message = error instanceof Error ? error.message : "Failed to update sermon";
      res.status(500).json({ error: message });
    }
  });

  app.delete("/api/admin/sermons/:id", async (req: Request, res: Response) => {
    try {
      const success = await storage.deleteSermon(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Sermon not found" });
      }
      res.json({ message: "Sermon deleted" });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete sermon" });
    }
  });

  // Admin Announcements
  app.post("/api/admin/announcements", async (req: Request, res: Response) => {
    try {
      // Generate slug from title
      const baseSlug = slugify(req.body.title || 'announcement');
      let slug = baseSlug;
      let counter = 1;

      // Ensure unique slug
      while (await storage.getAnnouncementBySlug(slug)) {
        slug = `${baseSlug}-${counter}`;
        counter++;
      }

      // Convert date strings to Date objects
      const body = {
        ...req.body,
        slug,
        publishedAt: req.body.publishedAt ? new Date(req.body.publishedAt) : new Date(),
        expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
      };

      const result = insertAnnouncementSchema.safeParse(body);
      if (!result.success) {
        return res.status(400).json({ error: "Invalid announcement data", details: result.error });
      }

      const newAnnouncement = await storage.createAnnouncement(result.data);

      // Send email notification if "sendEmail" flag is true
      if (req.body.sendEmail) {
        try {
          const subscribers = await storage.getAllSubscribers();
          await emailService.sendNewAnnouncementNotification(newAnnouncement, subscribers);
        } catch (emailError) {
          console.error("Failed to trigger announcement email:", emailError);
        }
      }

      res.status(201).json(newAnnouncement);
    } catch (error) {
      res.status(500).json({ error: "Failed to create announcement" });
    }
  });

  app.put("/api/admin/announcements/:id", async (req: Request, res: Response) => {
    try {
      // Convert date strings to Date objects
      const body = {
        ...req.body,
        publishedAt: req.body.publishedAt ? new Date(req.body.publishedAt) : undefined,
        expiresAt: req.body.expiresAt === undefined ? undefined : req.body.expiresAt ? new Date(req.body.expiresAt) : null,
      };
      delete body.id;
      delete body.createdAt;
      delete body.updatedAt;

      const announcement = await storage.updateAnnouncement(req.params.id, body);
      if (!announcement) {
        return res.status(404).json({ error: "Announcement not found" });
      }
      res.json(announcement);
    } catch (error) {
      res.status(500).json({ error: "Failed to update announcement" });
    }
  });

  app.delete("/api/admin/announcements/:id", async (req: Request, res: Response) => {
    try {
      const success = await storage.deleteAnnouncement(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Announcement not found" });
      }
      res.json({ message: "Announcement deleted" });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete announcement" });
    }
  });

  // Admin Subscribers
  app.get("/api/admin/subscribers", async (req: Request, res: Response) => {
    try {
      const { active } = req.query;
      const subscribers = active === "true"
        ? await storage.getActiveSubscribers()
        : await storage.getAllSubscribers();
      res.json(subscribers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch subscribers" });
    }
  });

  app.post("/api/admin/subscribers", async (req: Request, res: Response) => {
    try {
      const result = insertSubscriberSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ error: "Invalid subscriber data", details: result.error });
      }

      const subscriber = await storage.createSubscriber(result.data);
      // Send welcome email
      await emailService.sendWelcomeEmail(subscriber);

      res.status(201).json(subscriber);
    } catch (error) {
      if ((error as any).code === '23505') { // Postgres unique constraint violation code
        return res.status(409).json({ error: "Email already subscribed" });
      }
      res.status(500).json({ error: "Failed to subscribe" });
    }
  });

  // Unsubscribe route
  app.get("/api/unsubscribe/:token", async (req: Request, res: Response) => {
    try {
      const token = req.params.token;
      if (!token) {
        return res.status(400).send("Invalid unsubscribe link");
      }

      const success = await storage.unsubscribeByToken(token);
      if (success) {
        res.send(unsubscribedPage());
      } else {
        res.status(404).send("Subscription not found or already unsubscribed");
      }
    } catch (error) {
      res.status(500).send("Failed to unsubscribe");
    }
  });

  app.put("/api/admin/subscribers/:id", async (req: Request, res: Response) => {
    try {
      const subscriber = await storage.updateSubscriber(req.params.id, req.body);
      if (!subscriber) {
        return res.status(404).json({ error: "Subscriber not found" });
      }
      res.json(subscriber);
    } catch (error) {
      res.status(500).json({ error: "Failed to update subscriber" });
    }
  });

  app.delete("/api/admin/subscribers/:id", async (req: Request, res: Response) => {
    try {
      const success = await storage.deleteSubscriber(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Subscriber not found" });
      }
      res.json({ message: "Subscriber deleted" });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete subscriber" });
    }
  });

  // Admin Users
  app.get("/api/admin/users", async (req: Request, res: Response) => {
    try {
      const users = await storage.getAllUsers();
      // Don't send password hashes
      const safeUsers = users.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Dashboard Stats
  app.get("/api/admin/stats", async (req: Request, res: Response) => {
    try {
      const [sermons, announcements, subscribers] = await Promise.all([
        storage.getAllSermons(),
        storage.getAllAnnouncements(),
        storage.getAllSubscribers(),
      ]);

      const now = new Date();
      const activeAnnouncements = announcements.filter(a => {
        const published = new Date(a.publishedAt) <= now;
        const notExpired = !a.expiresAt || new Date(a.expiresAt) > now;
        return published && notExpired;
      });

      res.json({
        totalSermons: sermons.length,
        featuredSermons: sermons.filter(s => s.featured).length,
        totalAnnouncements: announcements.length,
        activeAnnouncements: activeAnnouncements.length,
        totalSubscribers: subscribers.length,
        activeSubscribers: subscribers.filter(s => s.status === "active").length,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  // Worship/Prayer routes
  app.get("/api/worship-prayer", async (req, res) => {
    const category = req.query.category as string;
    if (category) {
      const items = await storage.getWorshipPrayerByCategory(category);
      res.json(items);
    } else {
      const items = await storage.getAllWorshipPrayer();
      res.json(items);
    }
  });

  app.post("/api/admin/worship-prayer", async (req, res) => {
    try {
      const result = insertWorshipPrayerSchema.safeParse(req.body);
      if (!result.success) {
        res.status(400).json({ error: "Invalid input", details: result.error });
        return;
      }
      const item = await storage.createWorshipPrayer(result.data);
      res.status(201).json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to create item" });
    }
  });

  app.put("/api/admin/worship-prayer/:id", async (req, res) => {
    try {
      const item = await storage.updateWorshipPrayer(req.params.id, req.body);
      if (!item) {
        res.status(404).json({ error: "Item not found" });
        return;
      }
      res.json(item);
    } catch (error) {
      res.status(500).json({ error: "Failed to update item" });
    }
  });

  app.delete("/api/admin/worship-prayer/:id", async (req, res) => {
    try {
      const success = await storage.deleteWorshipPrayer(req.params.id);
      if (!success) {
        res.status(404).json({ error: "Item not found" });
        return;
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete item" });
    }
  });

  // ==================== ENGAGEMENT ROUTES ====================

  // Track sermon view
  app.post("/api/sermons/:id/view", async (req: Request, res: Response) => {
    try {
      // Try to find by slug first, then by ID
      let sermon = await storage.getSermonBySlug(req.params.id);
      if (!sermon) {
        sermon = await storage.getSermon(req.params.id);
      }
      if (!sermon) {
        return res.status(404).json({ error: "Sermon not found" });
      }
      await storage.incrementSermonViewCount(sermon.id);
      res.json({ success: true, viewCount: (sermon.viewCount || 0) + 1 });
    } catch (error) {
      res.status(500).json({ error: "Failed to track view" });
    }
  });

  // Get like status for a visitor
  app.get("/api/sermons/:id/likes", async (req: Request, res: Response) => {
    try {
      const visitorId = req.query.visitorId as string;
      if (!visitorId) {
        return res.json({ liked: false });
      }
      // Try to find by slug first, then by ID
      let sermon = await storage.getSermonBySlug(req.params.id);
      if (!sermon) {
        sermon = await storage.getSermon(req.params.id);
      }
      if (!sermon) {
        return res.json({ liked: false });
      }
      const like = await storage.getLike(sermon.id, visitorId);
      res.json({ liked: !!like });
    } catch (error) {
      res.status(500).json({ error: "Failed to check like status" });
    }
  });

  // Toggle like (like or unlike)
  app.post("/api/sermons/:id/like", async (req: Request, res: Response) => {
    try {
      const { visitorId } = req.body;
      if (!visitorId) {
        return res.status(400).json({ error: "Visitor ID required" });
      }

      // Try to find by slug first, then by ID
      let sermon = await storage.getSermonBySlug(req.params.id);
      if (!sermon) {
        sermon = await storage.getSermon(req.params.id);
      }
      if (!sermon) {
        return res.status(404).json({ error: "Sermon not found" });
      }

      const existingLike = await storage.getLike(sermon.id, visitorId);
      if (existingLike) {
        // Unlike
        await storage.deleteLike(sermon.id, visitorId);
        await storage.decrementSermonLikeCount(sermon.id);
        res.json({ liked: false, likeCount: Math.max((sermon.likeCount || 0) - 1, 0) });
      } else {
        // Like
        await storage.createLike({ sermonId: sermon.id, visitorId });
        await storage.incrementSermonLikeCount(sermon.id);
        res.json({ liked: true, likeCount: (sermon.likeCount || 0) + 1 });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to toggle like" });
    }
  });

  // Get approved comments for a sermon
  app.get("/api/sermons/:id/comments", async (req: Request, res: Response) => {
    try {
      // Try to find by slug first, then by ID
      let sermon = await storage.getSermonBySlug(req.params.id);
      if (!sermon) {
        sermon = await storage.getSermon(req.params.id);
      }
      if (!sermon) {
        return res.json([]);
      }
      const comments = await storage.getSermonComments(sermon.id, true);
      res.json(comments.map(({ authorEmail, ...comment }) => comment));
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  // Submit a new comment (requires moderation)
  app.post("/api/sermons/:id/comments", async (req: Request, res: Response) => {
    try {
      const { authorName, authorEmail, content } = req.body;

      if (!authorName || !content) {
        return res.status(400).json({ error: "Name and comment are required" });
      }

      // Try to find by slug first, then by ID
      let sermon = await storage.getSermonBySlug(req.params.id);
      if (!sermon) {
        sermon = await storage.getSermon(req.params.id);
      }
      if (!sermon) {
        return res.status(404).json({ error: "Sermon not found" });
      }

      if (!isLive(sermon) || !sermon.allowComments) {
        return res.status(403).json({ error: "Comments are closed for this sermon" });
      }

      const commentData = {
        sermonId: sermon.id,
        authorName,
        authorEmail: authorEmail || null,
        content,
      };

      const result = insertCommentSchema.safeParse(commentData);
      if (!result.success) {
        return res.status(400).json({ error: "Invalid comment data", details: result.error });
      }

      const comment = await storage.createComment(result.data);

      // Send notification to admin
      try {
        await emailService.sendAdminCommentNotification(result.data, sermon);
      } catch (emailError) {
        console.error("Failed to trigger admin comment notification:", emailError);
      }

      res.status(201).json({
        message: "Comment submitted for moderation",
        comment: { ...comment, authorEmail: null }
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to submit comment" });
    }
  });

  // Admin: Get all pending comments
  app.get("/api/admin/comments/pending", async (req: Request, res: Response) => {
    try {
      const comments = await storage.getAllPendingComments();
      res.json(comments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch pending comments" });
    }
  });

  // Admin: Approve a comment
  app.put("/api/admin/comments/:id/approve", async (req: Request, res: Response) => {
    try {
      const comment = await storage.approveComment(req.params.id);
      if (!comment) {
        return res.status(404).json({ error: "Comment not found" });
      }
      res.json(comment);
    } catch (error) {
      res.status(500).json({ error: "Failed to approve comment" });
    }
  });

  // Admin: Delete a comment
  app.delete("/api/admin/comments/:id", async (req: Request, res: Response) => {
    try {
      const success = await storage.deleteComment(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Comment not found" });
      }
      res.json({ message: "Comment deleted" });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete comment" });
    }
  });

  // ==================== ANALYTICS ROUTES ====================

  // Track page view (public endpoint - kept for backwards compatibility)
  app.post("/api/track/pageview", async (req: Request, res: Response) => {
    try {
      const { pagePath, pageType, resourceId, visitorId } = req.body;

      if (!pagePath || !pageType) {
        return res.status(400).json({ error: "pagePath and pageType are required" });
      }

      const pageView = await storage.createPageView({
        pagePath,
        pageType,
        resourceId: resourceId || null,
        visitorId: visitorId || null,
        userAgent: req.headers['user-agent'] || null,
        referrer: req.headers['referer'] || null,
        country: null,
      });

      res.status(201).json({ success: true, id: pageView.id });
    } catch (error) {
      res.status(500).json({ error: "Failed to track page view" });
    }
  });

  // Helper: Fetch data from Umami API
  async function fetchUmami(endpoint: string) {
    const umamiUrl = process.env.UMAMI_URL;
    const apiKey = process.env.UMAMI_API_KEY;

    if (!umamiUrl || !apiKey) {
      return null;
    }

    const response = await fetch(`${umamiUrl}${endpoint}`, {
      headers: {
        "x-umami-api-key": apiKey,
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      console.error(`Umami API error: ${response.status} ${response.statusText} for ${endpoint}`);
      return null;
    }

    return response.json();
  }

  // Admin: Get analytics overview (proxied from Umami)
  app.get("/api/admin/analytics", async (req: Request, res: Response) => {
    try {
      const websiteId = process.env.UMAMI_WEBSITE_ID;

      if (!websiteId || !process.env.UMAMI_URL || !process.env.UMAMI_API_KEY) {
        // Umami not configured - fall back to local DB stats
        try {
          const stats = await storage.getPageViewStats();
          return res.json(stats);
        } catch {
          return res.json({
            totalViews: 0,
            uniqueVisitors: 0,
            bounceRate: 0,
            avgVisitDuration: 0,
            topPages: [],
            viewsByDay: [],
          });
        }
      }

      // Time range: last 30 days
      const endAt = Date.now();
      const startAt = endAt - 30 * 24 * 60 * 60 * 1000;

      // Fetch stats, pageviews by day, and top pages from Umami in parallel
      const [statsData, pageviewsData, metricsData] = await Promise.all([
        fetchUmami(`/api/websites/${websiteId}/stats?startAt=${startAt}&endAt=${endAt}`),
        fetchUmami(`/api/websites/${websiteId}/pageviews?startAt=${startAt}&endAt=${endAt}&unit=day`),
        fetchUmami(`/api/websites/${websiteId}/metrics?startAt=${startAt}&endAt=${endAt}&type=url&limit=10`),
      ]);

      // Build top pages from metrics
      const topPages = (metricsData || []).map((m: any) => ({
        pagePath: m.x || m.value || "unknown",
        pageType: detectPageType(m.x || m.value || ""),
        views: m.y || m.count || 0,
      }));

      // Build views by day from pageviews data
      const viewsByDay = (pageviewsData?.pageviews || []).map((d: any) => ({
        date: new Date(d.x || d.date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        views: d.y || d.count || 0,
      }));

      res.json({
        totalViews: statsData?.pageviews?.value ?? 0,
        uniqueVisitors: statsData?.visitors?.value ?? statsData?.uniques?.value ?? 0,
        bounceRate: statsData?.bounces?.value ?? 0,
        avgVisitDuration: statsData?.totaltime?.value ?? 0,
        topPages,
        viewsByDay,
      });
    } catch (error) {
      console.error("Analytics error:", error);
      res.status(500).json({ error: "Failed to fetch analytics" });
    }
  });

  // Admin: Get active visitors (real-time from Umami)
  app.get("/api/admin/analytics/active", async (req: Request, res: Response) => {
    try {
      const websiteId = process.env.UMAMI_WEBSITE_ID;

      if (!websiteId || !process.env.UMAMI_URL || !process.env.UMAMI_API_KEY) {
        return res.json({ active: 0 });
      }

      const data = await fetchUmami(`/api/websites/${websiteId}/active`);
      res.json({ active: data?.x ?? data ?? 0 });
    } catch (error) {
      res.json({ active: 0 });
    }
  });

  // Admin: Get sermon analytics (from local DB - not Umami)
  app.get("/api/admin/analytics/sermons", async (req: Request, res: Response) => {
    try {
      const analytics = await storage.getSermonAnalytics();
      res.json(analytics);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sermon analytics" });
    }
  });

  // Helper: Detect page type from URL path
  function detectPageType(path: string): string {
    if (path === "/" || path === "") return "home";
    if (path.startsWith("/sermons/")) return "sermon";
    if (path === "/sermons") return "sermons";
    if (path.startsWith("/announcements")) return "announcements";
    if (path === "/about") return "about";
    if (path === "/contact") return "contact";
    return "other";
  }

  return httpServer;
}
