import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma";
import { ApiError, asyncHandler, parseBody } from "../lib/errors";
import {
  requireAdminAccount,
  requireAuth,
  signSession,
  verifyPassword,
} from "../lib/auth";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait a few minutes and try again." },
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

router.post(
  "/login",
  loginLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(loginSchema, req.body);
    const admin = await prisma.adminUser.findUnique({ where: { email: body.email.toLowerCase() } });
    if (!admin || !(await verifyPassword(body.password, admin.passwordHash))) {
      throw new ApiError(401, "Email or password is incorrect.");
    }
    const token = await signSession({ role: "ADMIN", sub: admin.id, email: admin.email });
    res.json({ token, admin: { id: admin.id, name: admin.name, email: admin.email } });
  }),
);

router.use(requireAuth("ADMIN"), requireAdminAccount);

router.get(
  "/stats",
  asyncHandler(async (_req, res) => {
    const [organizations, activeOrganizations, events, publishedEvents, registrations, recentOrganizations, recentEvents] =
      await Promise.all([
        prisma.organization.count(),
        prisma.organization.count({ where: { isActive: true } }),
        prisma.event.count(),
        prisma.event.count({ where: { status: "PUBLISHED" } }),
        prisma.registration.count(),
        prisma.organization.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          select: { id: true, name: true, email: true, isActive: true, createdAt: true },
        }),
        prisma.event.findMany({
          orderBy: { createdAt: "desc" },
          take: 5,
          include: { org: { select: { name: true } } },
        }),
      ]);

    res.json({
      stats: { organizations, activeOrganizations, events, publishedEvents, registrations },
      recentOrganizations,
      recentEvents,
    });
  }),
);

router.get(
  "/organizations",
  asyncHandler(async (_req, res) => {
    const organizations = await prisma.organization.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { events: true } },
        events: { select: { registrationCount: true } },
      },
    });
    res.json({
      organizations: organizations.map((organization) => {
        const { events, passwordHash: _passwordHash, ...rest } = organization;
        return {
          ...rest,
          totalRegistrations: events.reduce((total, event) => total + event.registrationCount, 0),
        };
      }),
    });
  }),
);

router.patch(
  "/organizations/:id",
  asyncHandler(async (req, res) => {
    const body = parseBody(z.object({ isActive: z.boolean() }), req.body);
    const organization = await prisma.organization.findUnique({ where: { id: req.params.id } });
    if (!organization) throw new ApiError(404, "Organization not found.");
    const updated = await prisma.organization.update({
      where: { id: organization.id },
      data: { isActive: body.isActive },
    });
    res.json({ organization: { id: updated.id, isActive: updated.isActive } });
  }),
);

router.get(
  "/events",
  asyncHandler(async (_req, res) => {
    const events = await prisma.event.findMany({
      orderBy: { createdAt: "desc" },
      take: 300,
      include: {
        org: { select: { id: true, name: true, isActive: true } },
        _count: { select: { registrations: true } },
      },
    });
    res.json({ events });
  }),
);

router.patch(
  "/events/:id",
  asyncHandler(async (req, res) => {
    const body = parseBody(z.object({ takenDown: z.boolean() }), req.body);
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) throw new ApiError(404, "Event not found.");
    const updated = await prisma.event.update({
      where: { id: event.id },
      data: { takenDown: body.takenDown },
    });
    res.json({ event: { id: updated.id, takenDown: updated.takenDown } });
  }),
);

export default router;
