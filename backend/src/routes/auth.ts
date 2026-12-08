import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma";
import { ApiError, asyncHandler, parseBody } from "../lib/errors";
import {
  hashPassword,
  requireActiveOrganization,
  requireAuth,
  signSession,
  verifyPassword,
} from "../lib/auth";
import { safeOrganization } from "../lib/serializers";
import { uniqueSlug } from "../lib/slug";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait a few minutes and try again." },
});

const logoUrl = z.string().trim().max(500).optional().nullable();

const signupSchema = z.object({
  organizationName: z.string().trim().min(2, "Organization name is required.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(200),
  phone: z.string().trim().min(7, "Enter a valid phone number.").max(30),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(200),
  description: z.string().trim().max(1000).optional().nullable(),
  logoUrl,
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

router.post(
  "/signup",
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(signupSchema, req.body);
    const email = body.email.toLowerCase();

    const existing = await prisma.organization.findUnique({ where: { email } });
    if (existing) {
      throw new ApiError(409, "An account with this email already exists. Try signing in instead.");
    }

    const slug = await uniqueSlug(
      body.organizationName,
      async (candidate) => Boolean(await prisma.organization.findUnique({ where: { slug: candidate } })),
      48,
    );
    const passwordHash = await hashPassword(body.password);

    const organization = await prisma.organization.create({
      data: {
        name: body.organizationName,
        slug,
        email,
        phone: body.phone,
        passwordHash,
        description: body.description || null,
        logoUrl: body.logoUrl || null,
      },
    });

    const token = await signSession({ role: "ORG", sub: organization.id, email: organization.email });
    res.status(201).json({ token, organization: safeOrganization(organization) });
  }),
);

router.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(loginSchema, req.body);
    const organization = await prisma.organization.findUnique({
      where: { email: body.email.toLowerCase() },
    });
    if (!organization || !(await verifyPassword(body.password, organization.passwordHash))) {
      throw new ApiError(401, "Email or password is incorrect.");
    }
    if (!organization.isActive) {
      throw new ApiError(403, "This organization has been deactivated. Contact the platform admin.");
    }

    const token = await signSession({
      role: "ORG",
      sub: organization.id,
      email: organization.email,
    });
    res.json({ token, organization: safeOrganization(organization) });
  }),
);

router.get(
  "/me",
  requireAuth("ORG"),
  requireActiveOrganization,
  asyncHandler(async (req, res) => {
    const organization = req.organization!;
    const [eventCount, registrationCount] = await Promise.all([
      prisma.event.count({ where: { orgId: organization.id } }),
      prisma.registration.count({ where: { event: { orgId: organization.id } } }),
    ]);
    res.json({
      organization: {
        ...safeOrganization(organization),
        stats: { events: eventCount, registrations: registrationCount },
      },
    });
  }),
);

export default router;
