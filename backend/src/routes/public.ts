import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import QRCode from "qrcode";
import { prisma } from "../lib/prisma";
import { env } from "../lib/env";
import { ApiError, asyncHandler, parseBody } from "../lib/errors";
import { toJson, formatDateTime } from "../lib/format";
import { parseTheme } from "../lib/theme";
import { validateAnswers } from "../lib/fields";
import { computeRegistrationState } from "../lib/registration";
import { registrationCode } from "../lib/slug";
import { sendRegistrationEmail } from "../lib/email";

const router = Router();

const registerLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many registration attempts. Please wait a few minutes and try again." },
});

const registerSchema = z.object({
  ticketId: z.string().min(1, "Choose a ticket category."),
  answers: z.record(z.unknown()).default({}),
  website: z.string().max(200).optional().default(""),
});

router.get(
  "/events/:slug",
  asyncHandler(async (req, res) => {
    const event = await prisma.event.findFirst({
      where: {
        slug: req.params.slug,
        status: "PUBLISHED",
        takenDown: false,
        org: { isActive: true },
      },
      include: {
        sections: { orderBy: { position: "asc" } },
        fields: { orderBy: { position: "asc" } },
        tickets: { orderBy: { position: "asc" } },
        org: { select: { id: true, name: true, logoUrl: true, description: true } },
      },
    });
    if (!event) throw new ApiError(404, "This event page is not available.");

    const visibleSections = event.sections.filter((section) => section.isVisible);
    const state = computeRegistrationState(event, event.tickets);

    res.json({
      event: {
        id: event.id,
        name: event.name,
        slug: event.slug,
        description: event.description,
        category: event.category,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        venue: event.venue,
        format: event.format,
        organizerName: event.organizerName,
        contactEmail: event.contactEmail,
        contactPhone: event.contactPhone,
        bannerUrl: event.bannerUrl,
        logoUrl: event.logoUrl,
        promoVideoUrl: event.promoVideoUrl,
        maxRegistrations: event.maxRegistrations,
        registrationCount: event.registrationCount,
        registrationStartAt: event.registrationStartAt,
        registrationEndAt: event.registrationEndAt,
        theme: parseTheme(event.theme),
        org: event.org,
        sections: visibleSections,
        fields: event.fields,
        tickets: event.tickets.map((ticket) => ({
          id: ticket.id,
          name: ticket.name,
          description: ticket.description,
          remaining: state.seatsByTicket[ticket.id] ?? 0,
        })),
      },
      registration: state,
    });
  }),
);

router.post(
  "/events/:slug/register",
  registerLimiter,
  asyncHandler(async (req, res) => {
    const body = parseBody(registerSchema, req.body);
    if (body.website) {
      throw new ApiError(400, "The registration could not be completed.");
    }

    const event = await prisma.event.findFirst({
      where: {
        slug: req.params.slug,
        status: "PUBLISHED",
        takenDown: false,
        org: { isActive: true },
      },
      include: {
        fields: { orderBy: { position: "asc" } },
        tickets: { orderBy: { position: "asc" } },
      },
    });
    if (!event) throw new ApiError(404, "This event page is not available.");

    const now = new Date();
    const state = computeRegistrationState(event, event.tickets, now);
    if (!state.open) throw new ApiError(400, state.reason ?? "Registration is closed.");

    const ticket = event.tickets.find((item) => item.id === body.ticketId);
    if (!ticket) throw new ApiError(400, "Choose a valid ticket category.");
    if ((state.seatsByTicket[ticket.id] ?? 0) <= 0) {
      throw new ApiError(400, "That ticket category is sold out.");
    }

    const validated = validateAnswers(event.fields, body.answers);

    const existing = await prisma.registration.findFirst({
      where: { eventId: event.id, email: validated.email },
      select: { id: true },
    });
    if (existing) {
      throw new ApiError(409, "This email is already registered for the event.");
    }

    let created;
    try {
      created = await prisma.$transaction(async (tx) => {
        const claimedEventSeat = await tx.event.updateMany({
          where: {
            id: event.id,
            status: "PUBLISHED",
            takenDown: false,
            registrationOpen: true,
            registrationCount: { lt: event.maxRegistrations },
            AND: [
              { OR: [{ registrationStartAt: null }, { registrationStartAt: { lte: now } }] },
              { OR: [{ registrationEndAt: null }, { registrationEndAt: { gte: now } }] },
            ],
          },
          data: { registrationCount: { increment: 1 } },
        });
        if (claimedEventSeat.count === 0) {
          throw new ApiError(409, "This event just reached capacity. Registration is closed.");
        }

        const claimedTicket = await tx.ticketCategory.updateMany({
          where: { id: ticket.id, booked: { lt: ticket.quantity } },
          data: { booked: { increment: 1 } },
        });
        if (claimedTicket.count === 0) {
          throw new ApiError(409, "That ticket category just sold out. Please choose another.");
        }

        // A code collision is extremely unlikely, but retry with a fresh code instead of failing.
        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            return await tx.registration.create({
              data: {
                eventId: event.id,
                ticketId: ticket.id,
                code: registrationCode(),
                name: validated.name,
                email: validated.email,
                phone: validated.phone,
                answers: toJson(validated.answers),
              },
            });
          } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
              const target = Array.isArray(error.meta?.target)
                ? error.meta.target.join(",")
                : String(error.meta?.target ?? "");
              if (target.includes("email")) {
                throw new ApiError(409, "This email is already registered for the event.");
              }
              continue;
            }
            throw error;
          }
        }
        throw new ApiError(500, "The registration could not be saved. Please try again.");
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ApiError(409, "This email is already registered, or the registration could not be saved. Try again.");
      }
      throw error;
    }

    // Wait for the provider so the confirmation screen can state accurately whether
    // a copy was emailed. The helper never throws and reports failure as false.
    const emailSent = await sendRegistrationEmail({
      to: validated.email,
      attendeeName: validated.name,
      eventName: event.name,
      eventDate: formatDateTime(event.startsAt),
      venue: event.venue,
      ticketName: ticket.name,
      code: created.code,
    }).catch((error) => {
      console.error("[gatherus:email]", error);
      return false;
    });

    res.status(201).json({ code: created.code, registrationId: created.id, emailSent });
  }),
);

router.get(
  "/tickets/:code",
  asyncHandler(async (req, res) => {
    const registration = await prisma.registration.findUnique({
      where: { code: req.params.code.toUpperCase() },
      include: {
        ticket: { select: { name: true, description: true } },
        event: {
          include: {
            fields: { orderBy: { position: "asc" } },
            org: { select: { name: true, logoUrl: true, isActive: true } },
          },
        },
      },
    });
    if (!registration || registration.event.takenDown || !registration.event.org.isActive) {
      throw new ApiError(404, "This ticket could not be found.");
    }

    const ticketUrl = `${env.appUrl}/ticket/${registration.code}`;
    let qrDataUrl: string | null = null;
    try {
      qrDataUrl = await QRCode.toDataURL(ticketUrl, {
        margin: 1,
        width: 360,
        color: { dark: "#191a23", light: "#ffffff" },
      });
    } catch (error) {
      console.error("[gatherus:qr] Could not generate QR code:", error);
    }

    res.json({
      registration: {
        id: registration.id,
        code: registration.code,
        name: registration.name,
        email: registration.email,
        phone: registration.phone,
        answers: registration.answers,
        createdAt: registration.createdAt,
      },
      ticket: registration.ticket,
      fields: registration.event.fields,
      event: {
        name: registration.event.name,
        slug: registration.event.slug,
        startsAt: registration.event.startsAt,
        endsAt: registration.event.endsAt,
        venue: registration.event.venue,
        format: registration.event.format,
        bannerUrl: registration.event.bannerUrl,
        logoUrl: registration.event.logoUrl,
        status: registration.event.status,
      },
      org: { name: registration.event.org.name, logoUrl: registration.event.org.logoUrl },
      qrDataUrl,
    });
  }),
);

export default router;
