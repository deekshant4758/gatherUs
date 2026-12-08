import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, parseBody } from "../lib/errors";
import { safeOrganization, eventSummaryInclude, summariseEvent } from "../lib/serializers";

const router = Router();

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

router.get(
  "/dashboard",
  asyncHandler(async (req, res) => {
    const organization = req.organization!;
    const now = new Date();

    const [totalEvents, activeEvents, registrations, upcoming, past, recentRegistrations, events] =
      await Promise.all([
        prisma.event.count({ where: { orgId: organization.id } }),
        prisma.event.count({
          where: { orgId: organization.id, status: "PUBLISHED", endsAt: { gte: now } },
        }),
        prisma.event.aggregate({
          where: { orgId: organization.id },
          _sum: { registrationCount: true },
        }),
        prisma.event.findMany({
          where: { orgId: organization.id, startsAt: { gte: now } },
          include: eventSummaryInclude,
          orderBy: { startsAt: "asc" },
          take: 3,
        }),
        prisma.event.findMany({
          where: { orgId: organization.id, endsAt: { lt: now } },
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

router.get(
  "/audience",
  asyncHandler(async (req, res) => {
    const organization = req.organization!;
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const eventId = typeof req.query.eventId === "string" ? req.query.eventId : "";

    const registrations = await prisma.registration.findMany({
      where: {
        event: { orgId: organization.id },
        ...(eventId ? { eventId } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" as const } },
                { email: { contains: q, mode: "insensitive" as const } },
                { phone: { contains: q, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      include: {
        event: { select: { id: true, name: true, slug: true, startsAt: true } },
        ticket: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const events = await prisma.event.findMany({
      where: { orgId: organization.id },
      select: { id: true, name: true },
      orderBy: { startsAt: "desc" },
    });

    res.json({ registrations, events });
  }),
);

export default router;
