import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma";
import { ApiError, asyncHandler, parseBody } from "../lib/errors";
import { hashPassword, verifyPassword } from "../lib/auth";
import { safeOrganization, eventSummaryInclude, summariseEvent } from "../lib/serializers";

const router = Router();

const passwordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many password attempts. Please wait a few minutes and try again." },
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().min(8, "Use at least 8 characters for your new password.").max(200),
});

const profileSchema = z.object({
  name: z.string().trim().min(2, "Organization name is required.").max(100),
  phone: z.string().trim().min(7, "Enter a valid phone number.").max(30),
  description: z.string().trim().max(1000).optional().nullable(),
  logoUrl: z.string().trim().max(500).optional().nullable(),
});

router.patch(
  "/organization",
  asyncHandler(async (req, res) => {
    const organization = req.organization!;
    const body = parseBody(profileSchema, req.body);
    const updated = await prisma.organization.update({
      where: { id: organization.id },
      data: {
        name: body.name,
        phone: body.phone,
        description: body.description || null,
        logoUrl: body.logoUrl || null,
      },
    });
    res.json({ organization: safeOrganization(updated) });
  }),
);

router.patch(
  "/organization/password",
  passwordLimiter,
  asyncHandler(async (req, res) => {
    const organization = req.organization!;
    const body = parseBody(passwordSchema, req.body);

    if (!(await verifyPassword(body.currentPassword, organization.passwordHash))) {
      throw new ApiError(400, "Your current password is incorrect.");
    }
    if (body.currentPassword === body.newPassword) {
      throw new ApiError(400, "Choose a password that is different from your current one.");
    }

    const passwordHash = await hashPassword(body.newPassword);
    await prisma.organization.update({ where: { id: organization.id }, data: { passwordHash } });
    res.json({ ok: true });
  }),
);

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const organization = req.organization!;
    const now = new Date();

    const [totalEvents, activeEvents, registrations, upcoming, past, recentRegistrations, events] =
      await Promise.all([
        prisma.event.count({ where: { orgId: organization.id } }),
        prisma.event.count({
          where: {
            orgId: organization.id,
            status: "PUBLISHED",
            takenDown: false,
            endsAt: { gte: now },
          },
        }),
        prisma.event.aggregate({
          where: { orgId: organization.id },
          _sum: { registrationCount: true },
        }),
        // Anything still running or ahead: drafts, published and live events. A live
        // event belongs here too, otherwise it silently drops off the dashboard.
        prisma.event.findMany({
          where: {
            orgId: organization.id,
            takenDown: false,
            status: { not: "CANCELLED" },
            endsAt: { gte: now },
          },
          include: eventSummaryInclude,
          orderBy: { startsAt: "asc" },
          take: 3,
        }),
        prisma.event.findMany({
          where: { orgId: organization.id, endsAt: { lt: now }, status: { not: "CANCELLED" } },
          include: eventSummaryInclude,
          orderBy: { endsAt: "desc" },
          take: 3,
        }),
        prisma.registration.findMany({
          where: { event: { orgId: organization.id } },
          include: { event: { select: { id: true, name: true } }, ticket: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 6,
        }),
        prisma.event.findMany({
          where: { orgId: organization.id },
          include: eventSummaryInclude,
          orderBy: { startsAt: "desc" },
          take: 30,
        }),
      ]);

    res.json({
      stats: {
        totalEvents,
        activeEvents,
        totalRegistrations: registrations._sum.registrationCount ?? 0,
      },
      upcoming: upcoming.map(summariseEvent),
      past: past.map(summariseEvent),
      events: events.map(summariseEvent),
      recentRegistrations,
    });
  }),
);

export default router;
