import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

const secret = process.env.JWT_SECRET;

if (!secret && process.env.NODE_ENV === "production") {
  throw new Error("JWT_SECRET must be set in production");
}

export const JWT_SECRET = secret || "dev-only-secret";

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

export interface AuthedRequest extends Request {
  user?: AuthUser;
}

export function signToken(user: AuthUser): string {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
}

export function authenticateToken(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = req.headers["authorization"]?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err || !payload || typeof payload === "string") {
      return res.status(401).json({ error: "Invalid token" });
    }
    req.user = payload as AuthUser;
    next();
  });
}

/** Viewers may read the Studio but not change anything. */
export function requireWriteAccess(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.method !== "GET" && req.user?.role === "viewer") {
    return res.status(403).json({ error: "Your account is read-only" });
  }
  next();
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}
