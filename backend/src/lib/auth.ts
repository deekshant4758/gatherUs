import type { NextFunction, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { prisma } from "./prisma";
import { env } from "./env";
import { ApiError, asyncHandler } from "./errors";

export type SessionPayload =
  | { role: "ORG"; sub: string; email: string }
  | { role: "ADMIN"; sub: string; email: string };

const secret = new TextEncoder().encode(env.sessionSecret);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role, email: payload.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (typeof payload.sub !== "string" || typeof payload.email !== "string") return null;
    if (payload.role !== "ORG" && payload.role !== "ADMIN") return null;
    return {
      role: payload.role,
      sub: payload.sub,
      email: payload.email,
    } as SessionPayload;
  } catch {
    return null;
  }
}

function bearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice("Bearer ".length).trim() || null;
}

export function requireAuth(role: "ORG" | "ADMIN") {
  return asyncHandler(async (req, _res, next) => {
    const token = bearerToken(req);
    if (!token) throw new ApiError(401, "Please sign in to continue.");
    const session = await verifySession(token);
    if (!session) throw new ApiError(401, "Your session has expired. Please sign in again.");
    if (session.role !== role) throw new ApiError(403, "You do not have access to this resource.");
    req.auth = session;
    next();
  });
}

export const requireActiveOrganization = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth || req.auth.role !== "ORG") throw new ApiError(401, "Please sign in to continue.");
    const organization = await prisma.organization.findUnique({ where: { id: req.auth.sub } });
    if (!organization) throw new ApiError(401, "Account not found.");
    if (!organization.isActive) {
      throw new ApiError(403, "This organization has been deactivated. Contact the platform admin.");
    }
    req.organization = organization;
    next();
  },
);

export const requireAdminAccount = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth || req.auth.role !== "ADMIN") throw new ApiError(401, "Please sign in to continue.");
    const admin = await prisma.adminUser.findUnique({ where: { id: req.auth.sub } });
    if (!admin) throw new ApiError(401, "Admin account not found.");
    req.admin = admin;
    next();
  },
);
