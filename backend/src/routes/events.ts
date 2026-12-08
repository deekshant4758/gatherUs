import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { ApiError, asyncHandler, parseBody } from "../lib/errors";
import { formatShortDate } from "../lib/format";
import { toJson } from "../lib/format";
import { DEFAULT_THEME, parseTheme } from "../lib/theme";
import {
  DEFAULT_FIELDS,
  SYSTEM_FIELD_TYPES,
  fieldInputSchema,
  uniqueFieldKey,
} from "../lib/fields";
import {
  SECTION_LABELS,
  SECTION_TYPES,
  defaultHero,
  defaultSection,
  sanitizeSectionContent,
} from "../lib/sections";
import { uniqueSlug } from "../lib/slug";
import { computeRegistrationState } from "../lib/registration";
import {
  eventInclude,
  eventSummaryInclude,
  serialiseEvent,
  summariseEvent,
} from "../lib/serializers";

const router = Router();

const optionalDate = z.preprocess(
  (value) => (value === "" ? null : value),
  z.coerce.date().nullable().optional(),
);

const createEventSchema = z.object({
  name: z.string().trim().min(2, "Event name is required.").max(120),
  description: z.string().trim().max(5000).default(""),
  category: z.string().trim().min(1).max(60).default("Conference"),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  venue: z.string().trim().max(300).default(""),
  format: z.enum(["IN_PERSON", "ONLINE"]).default("IN_PERSON"),
  organizerName: z.string().trim().min(1).max(120),
  contactEmail: z.string().trim().email("Enter a valid contact email.").max(200),
  contactPhone: z.string().trim().max(30).default(""),
  bannerUrl: z.string().trim().max(500).optional().nullable(),
  logoUrl: z.string().trim().max(500).optional().nullable(),
  promoVideoUrl: z.string().trim().max(500).optional().nullable(),
  maxRegistrations: z.coerce.number().int().min(1).max(100000).default(100),
});

const updateEventSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(5000).optional(),
  category: z.string().trim().min(1).max(60).optional(),
  startsAt: z.coerce.date().optional(),
  endsAt: z.coerce.date().optional(),
  venue: z.string().trim().max(300).optional(),
  format: z.enum(["IN_PERSON", "ONLINE"]).optional(),
  organizerName: z.string().trim().min(1).max(120).optional(),
  contactEmail: z.string().trim().email().max(200).optional(),
  contactPhone: z.string().trim().max(30).optional(),
  bannerUrl: z.string().trim().max(500).nullable().optional(),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  promoVideoUrl: z.string().trim().max(500).nullable().optional(),
  maxRegistrations: z.coerce.number().int().min(1).max(100000).optional(),
});

async function getOwnedEvent(orgId: string, eventId: string) {
  const event = await prisma.event.findFirst({
    where: { id: eventId, orgId },
    include: eventInclude,
  });
  if (!event) throw new ApiError(404, "Event not found.");
  return event;
}

router.get(
  "/events",
  asyncHandler(async (req, res) => {
    const events = await prisma.event.findMany({
      where: { orgId: req.organization!.id },
      include: eventSummaryInclude,
      orderBy: { startsAt: "desc" },
      take: 100,
    });
    res.json({ events: events.map(summariseEvent) });
  }),
);

router.post(
  "/events",
  asyncHandler(async (req, res) => {
    const body = parseBody(createEventSchema, req.body);
    if (body.endsAt <= body.startsAt) {
      throw new ApiError(400, "The event end time must be after the start time.");
    }
    const organization = req.organization!;
    const slug = await uniqueSlug(
      body.name,
      async (candidate) => Boolean(await prisma.event.findUnique({ where: { slug: candidate } })),
      60,
    );
    const now = new Date();
    const context = {
      name: body.name,
      description: body.description,
      venue: body.venue,
      startsAt: body.startsAt,
      endsAt: body.endsAt,
      organizerName: body.organizerName,
      contactEmail: body.contactEmail,
      contactPhone: body.contactPhone,
    };

    const created = await prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: {
          orgId: organization.id,
          name: body.name,
          slug,
          description: body.description,
          category: body.category,
          startsAt: body.startsAt,
          endsAt: body.endsAt,
          venue: body.venue,
          format: body.format,
          organizerName: body.organizerName,
          contactEmail: body.contactEmail,
          contactPhone: body.contactPhone,
          bannerUrl: body.bannerUrl || null,
          logoUrl: body.logoUrl || null,
          promoVideoUrl: body.promoVideoUrl || null,
          maxRegistrations: body.maxRegistrations,
          registrationStartAt: now,
          registrationEndAt: body.startsAt,
          theme: toJson(DEFAULT_THEME),
        },
      });

      await tx.pageSection.createMany({
        data: [
          {
            eventId: event.id,
            type: "HERO",
            title: "Hero",
            position: 0,
            content: toJson(defaultHero(context)),
          },
          ...SECTION_TYPES.map((type, index) => ({
            eventId: event.id,
            type,
            title: SECTION_LABELS[type],
            position: index + 1,
            content: toJson(defaultSection(type, context)),
          })),
        ],
      });

      await tx.formField.createMany({
        data: DEFAULT_FIELDS.map((field, index) => ({
          eventId: event.id,
          key: field.systemKey ?? `field_${index + 1}`,
          label: field.label,
          type: field.type,
          systemKey: field.systemKey ?? null,
          required: field.required ?? false,
          placeholder: field.placeholder ?? null,
          helpText: field.helpText ?? null,
          position: index,
        })),
      });

      await tx.ticketCategory.create({
        data: {
          eventId: event.id,
          name: "General admission",
          description: "Free entry to all sessions.",
          quantity: body.maxRegistrations,
          position: 0,
        },
      });

      return tx.event.findUniqueOrThrow({ where: { id: event.id }, include: eventInclude });
    });

    res.status(201).json({ event: serialiseEvent(created) });
  }),
);

router.get(
  "/events/:id",
  asyncHandler(async (req, res) => {
    const event = await getOwnedEvent(req.organization!.id, req.params.id);
    res.json({ event: serialiseEvent(event) });
  }),
);

router.patch(
  "/events/:id",
  asyncHandler(async (req, res) => {
    const event = await getOwnedEvent(req.organization!.id, req.params.id);
    const body = parseBody(updateEventSchema, req.body);
    const startsAt = body.startsAt ?? event.startsAt;
    const endsAt = body.endsAt ?? event.endsAt;
    if (endsAt <= startsAt) throw new ApiError(400, "The event end time must be after the start time.");
    if (body.maxRegistrations !== undefined && body.maxRegistrations < event.registrationCount) {
      throw new ApiError(400, "The maximum cannot be lower than the number of registrations already received.");
    }

    const updated = await prisma.event.update({
      where: { id: event.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.category !== undefined ? { category: body.category } : {}),
        ...(body.startsAt !== undefined ? { startsAt: body.startsAt } : {}),
        ...(body.endsAt !== undefined ? { endsAt: body.endsAt } : {}),
        ...(body.venue !== undefined ? { venue: body.venue } : {}),
        ...(body.format !== undefined ? { format: body.format } : {}),
        ...(body.organizerName !== undefined ? { organizerName: body.organizerName } : {}),
        ...(body.contactEmail !== undefined ? { contactEmail: body.contactEmail } : {}),
        ...(body.contactPhone !== undefined ? { contactPhone: body.contactPhone } : {}),
        ...(body.bannerUrl !== undefined ? { bannerUrl: body.bannerUrl || null } : {}),
        ...(body.logoUrl !== undefined ? { logoUrl: body.logoUrl || null } : {}),
        ...(body.promoVideoUrl !== undefined ? { promoVideoUrl: body.promoVideoUrl || null } : {}),
        ...(body.maxRegistrations !== undefined ? { maxRegistrations: body.maxRegistrations } : {}),
      },
      include: eventInclude,
    });
    res.json({ event: serialiseEvent(updated) });
  }),
);

const statusSchema = z
  .object({
    status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED"]).optional(),
    registrationOpen: z.boolean().optional(),
  })
  .refine((value) => value.status !== undefined || value.registrationOpen !== undefined, {
    message: "Nothing to update.",
  });

router.patch(
  "/events/:id/status",
  asyncHandler(async (req, res) => {
    const event = await getOwnedEvent(req.organization!.id, req.params.id);
    const body = parseBody(statusSchema, req.body);

    if (body.status === "PUBLISHED") {
      const tickets = await prisma.ticketCategory.count({ where: { eventId: event.id } });
      if (tickets === 0) throw new ApiError(400, "Add at least one ticket category before publishing.");
      if (event.takenDown) {
        throw new ApiError(403, "This event was taken down by the platform admin and cannot be published.");
      }
    }

    const updated = await prisma.event.update({
      where: { id: event.id },
      data: {
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.status === "CANCELLED" ? { registrationOpen: false } : {}),
        ...(body.registrationOpen !== undefined ? { registrationOpen: body.registrationOpen } : {}),
      },
      include: eventInclude,
    });
    res.json({ event: serialiseEvent(updated) });
  }),
);

router.delete(
  "/events/:id",
  asyncHandler(async (req, res) => {
    const event = await getOwnedEvent(req.organization!.id, req.params.id);
    await prisma.event.delete({ where: { id: event.id } });
    res.json({ ok: true });
  }),
);

const pageSchema = z.object({
  theme: z.unknown().optional(),
  hero: z.object({
    title: z.string().trim().max(120).nullable().optional(),
    isVisible: z.boolean().default(true),
    content: z.unknown(),
  }),
  sections: z
    .array(
      z.object({
        id: z.string().optional(),
        type: z.enum(SECTION_TYPES),
        title: z.string().trim().max(120).nullable().optional(),
        content: z.unknown(),
        isVisible: z.boolean().default(true),
      }),
    )
    .max(20),
});

router.put(
  "/events/:id/page",
  asyncHandler(async (req, res) => {
    const event = await getOwnedEvent(req.organization!.id, req.params.id);
    const body = parseBody(pageSchema, req.body);
    const seen = new Set<string>();
    for (const section of body.sections) {
      if (seen.has(section.type)) {
        throw new ApiError(400, `Only one ${SECTION_LABELS[section.type]} section is allowed.`);
      }
      seen.add(section.type);
    }

    const existing = await prisma.pageSection.findMany({
      where: { eventId: event.id },
      select: { id: true, type: true },
    });
    const byId = new Map(existing.map((section) => [section.id, section]));
    for (const section of body.sections) {
      if (section.id && !byId.has(section.id)) {
        throw new ApiError(400, "One of the page sections no longer exists. Reload and try again.");
      }
    }

    const theme = parseTheme(body.theme);
    const heroContent = sanitizeSectionContent("HERO", body.hero.content);
    const heroExisting = existing.find((section) => section.type === "HERO");

    await prisma.$transaction(async (tx) => {
      await tx.event.update({ where: { id: event.id }, data: { theme: toJson(theme) } });

      if (heroExisting) {
        await tx.pageSection.update({
          where: { id: heroExisting.id },
          data: {
            title: body.hero.title || "Hero",
            content: toJson(heroContent),
            isVisible: body.hero.isVisible,
            position: 0,
          },
        });
      } else {
        await tx.pageSection.create({
          data: {
            eventId: event.id,
            type: "HERO",
            title: body.hero.title || "Hero",
            content: toJson(heroContent),
            isVisible: body.hero.isVisible,
            position: 0,
          },
        });
      }

      const keptIds: string[] = [];
      for (const [index, section] of body.sections.entries()) {
        const content = sanitizeSectionContent(section.type, section.content);
        const data = {
          title: section.title || SECTION_LABELS[section.type],
          content: toJson(content),
          isVisible: section.isVisible,
          position: index + 1,
        };
        if (section.id) {
          keptIds.push(section.id);
          await tx.pageSection.update({ where: { id: section.id }, data });
        } else {
          const created = await tx.pageSection.create({
            data: { eventId: event.id, type: section.type, ...data },
          });
          keptIds.push(created.id);
        }
      }

      await tx.pageSection.deleteMany({
        where: {
          eventId: event.id,
          type: { not: "HERO" },
          ...(keptIds.length ? { id: { notIn: keptIds } } : {}),
        },
      });
    });

    const updated = await getOwnedEvent(req.organization!.id, event.id);
    res.json({ event: serialiseEvent(updated) });
  }),
);

const pageResponseSchema = {
  fields: z.array(fieldInputSchema).min(1).max(30),
};

router.put(
  "/events/:id/form",
  asyncHandler(async (req, res) => {
    const event = await getOwnedEvent(req.organization!.id, req.params.id);
    const body = parseBody(z.object(pageResponseSchema), req.body);

    const systemKeys = body.fields
      .map((field) => field.systemKey)
      .filter((key): key is "name" | "email" | "phone" => Boolean(key));
    for (const key of ["name", "email", "phone"] as const) {
      if (systemKeys.filter((value) => value === key).length !== 1) {
        throw new ApiError(400, "The name, email and phone fields must be present exactly once.");
      }
    }

    for (const field of body.fields) {
      if (field.systemKey) {
        field.type = SYSTEM_FIELD_TYPES[field.systemKey];
        if (field.systemKey !== "phone") field.required = true;
      }
      const needsOptions = ["DROPDOWN", "RADIO", "CHECKBOX"].includes(field.type);
      if (needsOptions && !field.systemKey && (field.options?.length ?? 0) === 0) {
        throw new ApiError(400, `${field.label} needs at least one option.`);
      }
      if (field.minLength != null && field.maxLength != null && field.minLength > field.maxLength) {
        throw new ApiError(400, `${field.label}: minimum length cannot exceed maximum length.`);
      }
      if (field.minNumber != null && field.maxNumber != null && field.minNumber > field.maxNumber) {
        throw new ApiError(400, `${field.label}: minimum cannot exceed maximum.`);
      }
    }

    const existing = await prisma.formField.findMany({ where: { eventId: event.id } });
    const byId = new Map(existing.map((field) => [field.id, field]));
    for (const field of body.fields) {
      if (field.id && !byId.has(field.id)) {
        throw new ApiError(400, "One of the form fields no longer exists. Reload and try again.");
      }
    }

    const keptIds = body.fields.map((field) => field.id).filter((id): id is string => Boolean(id));

    const takenKeys = new Set<string>();
    for (const field of body.fields) {
      const existingField = field.id ? byId.get(field.id) : undefined;
      if (existingField) takenKeys.add(existingField.key);
    }

    await prisma.$transaction(async (tx) => {
      await tx.formField.deleteMany({
        where: { eventId: event.id, ...(keptIds.length ? { id: { notIn: keptIds } } : {}) },
      });

      for (const [index, field] of body.fields.entries()) {
        const options =
          ["DROPDOWN", "RADIO", "CHECKBOX"].includes(field.type) && field.options
            ? field.options
            : [];
        const baseData = {
          label: field.label,
          type: field.type,
          systemKey: field.systemKey ?? null,
          required: field.required,
          placeholder: field.placeholder || null,
          helpText: field.helpText || null,
          options: options.length ? toJson(options) : Prisma.JsonNull,
          minLength: field.minLength ?? null,
          maxLength: field.maxLength ?? null,
          minNumber: field.minNumber ?? null,
          maxNumber: field.maxNumber ?? null,
          position: index,
        };

        if (field.id && byId.has(field.id)) {
          await tx.formField.update({ where: { id: field.id }, data: baseData });
        } else {
          const key = uniqueFieldKey(field.label, takenKeys);
          await tx.formField.create({
            data: { eventId: event.id, key, ...baseData },
          });
        }
      }
    });

    const updated = await getOwnedEvent(req.organization!.id, event.id);
    res.json({ event: serialiseEvent(updated) });
  }),
);

const ticketsSchema = z.object({
  maxRegistrations: z.coerce.number().int().min(1).max(100000),
  registrationStartAt: optionalDate,
  registrationEndAt: optionalDate,
  registrationOpen: z.boolean(),
  tickets: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1, "Ticket name is required.").max(60),
        description: z.string().trim().max(300).nullable().optional(),
        quantity: z.coerce.number().int().min(1).max(100000),
      }),
    )
    .min(1, "Add at least one ticket category.")
    .max(20),
});

router.put(
  "/events/:id/tickets",
  asyncHandler(async (req, res) => {
    const event = await getOwnedEvent(req.organization!.id, req.params.id);
    const body = parseBody(ticketsSchema, req.body);

    if (body.maxRegistrations < event.registrationCount) {
      throw new ApiError(400, "The maximum cannot be lower than the number of registrations already received.");
    }
    if (body.registrationStartAt && body.registrationEndAt && body.registrationEndAt <= body.registrationStartAt) {
      throw new ApiError(400, "Registration must close after it opens.");
    }

    const existing = await prisma.ticketCategory.findMany({ where: { eventId: event.id } });
    const byId = new Map(existing.map((ticket) => [ticket.id, ticket]));
    const keptIds = body.tickets.map((ticket) => ticket.id).filter((id): id is string => Boolean(id));

    for (const ticket of body.tickets) {
      if (ticket.id) {
        const current = byId.get(ticket.id);
        if (!current) throw new ApiError(400, "One of the ticket categories no longer exists.");
        if (ticket.quantity < current.booked) {
          throw new ApiError(
            400,
            `${current.name} already has ${current.booked} registrations. The quantity cannot be lower.`,
          );
        }
      }
    }

    const removed = existing.filter((ticket) => !keptIds.includes(ticket.id));
    if (removed.some((ticket) => ticket.booked > 0)) {
      throw new ApiError(400, "A ticket category with registrations cannot be removed.");
    }

    await prisma.$transaction(async (tx) => {
      await tx.event.update({
        where: { id: event.id },
        data: {
          maxRegistrations: body.maxRegistrations,
          registrationStartAt: body.registrationStartAt ?? null,
          registrationEndAt: body.registrationEndAt ?? null,
          registrationOpen: body.registrationOpen,
        },
      });

      if (removed.length) {
        await tx.ticketCategory.deleteMany({
          where: { eventId: event.id, id: { in: removed.map((ticket) => ticket.id) } },
        });
      }

      for (const [index, ticket] of body.tickets.entries()) {
        const data = {
          name: ticket.name,
          description: ticket.description || null,
          quantity: ticket.quantity,
          position: index,
        };
        if (ticket.id) {
          await tx.ticketCategory.update({ where: { id: ticket.id }, data });
        } else {
          await tx.ticketCategory.create({ data: { eventId: event.id, ...data } });
        }
      }
    });

    const updated = await getOwnedEvent(req.organization!.id, event.id);
    res.json({ event: serialiseEvent(updated) });
  }),
);

function participantWhere(eventId: string, query: Record<string, unknown>): Prisma.RegistrationWhereInput {
  const q = typeof query.q === "string" ? query.q.trim() : "";
  const ticketId = typeof query.ticketId === "string" ? query.ticketId : "";
  const from = typeof query.from === "string" && query.from ? new Date(`${query.from}T00:00:00.000Z`) : null;
  const to = typeof query.to === "string" && query.to ? new Date(`${query.to}T23:59:59.999Z`) : null;

  return {
    eventId,
    ...(ticketId ? { ticketId } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { phone: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(from || to
      ? {
          createdAt: {
            ...(from && !Number.isNaN(from.getTime()) ? { gte: from } : {}),
            ...(to && !Number.isNaN(to.getTime()) ? { lte: to } : {}),
          },
        }
      : {}),
  };
}

function csvEscape(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

router.get(
  "/events/:id/participants/export.csv",
  asyncHandler(async (req, res) => {
    const event = await getOwnedEvent(req.organization!.id, req.params.id);
    const fields = event.fields;
    const registrations = await prisma.registration.findMany({
      where: participantWhere(event.id, req.query as Record<string, unknown>),
      include: { ticket: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
    });

    const header = [
      "Registration ID",
      ...fields.map((field) => field.label),
      "Ticket category",
      "Registered at (UTC)",
    ];
    const rows = registrations.map((registration) => {
      const answers =
        registration.answers && typeof registration.answers === "object"
          ? (registration.answers as Record<string, unknown>)
          : {};
      const values = fields.map((field) => {
        const value = answers[field.id];
        if (Array.isArray(value)) return value.join("; ");
        if (typeof value === "boolean") return value ? "Yes" : "No";
        return value ?? "";
      });
      return [
        registration.code,
        ...values,
        registration.ticket.name,
        registration.createdAt.toISOString(),
      ];
    });

    const csv = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
    const filename = `${event.slug}-participants-${formatShortDate(new Date())
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .toLowerCase()}.csv`;

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(`\uFEFF${csv}`);
  }),
);

router.get(
  "/events/:id/participants",
  asyncHandler(async (req, res) => {
    const event = await getOwnedEvent(req.organization!.id, req.params.id);
    const where = participantWhere(event.id, req.query as Record<string, unknown>);

    const [participants, total, grouped] = await Promise.all([
      prisma.registration.findMany({
        where,
        include: { ticket: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
        take: 500,
      }),
      prisma.registration.count({ where }),
      prisma.registration.groupBy({
        by: ["ticketId"],
        where: { eventId: event.id },
        _count: { _all: true },
      }),
    ]);

    const byTicket = new Map(grouped.map((row) => [row.ticketId, row._count._all]));
    const seatsByTicket = event.tickets.map((ticket) => ({
      id: ticket.id,
      name: ticket.name,
      quantity: ticket.quantity,
      booked: ticket.booked,
      registrations: byTicket.get(ticket.id) ?? 0,
      remaining: Math.max(0, ticket.quantity - ticket.booked),
    }));
    const state = computeRegistrationState(event, event.tickets);

    res.json({
      participants,
      fields: event.fields,
      tickets: event.tickets.map((ticket) => ({ id: ticket.id, name: ticket.name })),
      total,
      stats: {
        totalRegistrations: event.registrationCount,
        capacity: state.capacity,
        remaining: state.remaining,
        byTicket: seatsByTicket,
      },
    });
  }),
);

export default router;
