import type { Organization, Prisma } from "@prisma/client";
import { parseTheme } from "./theme";

export const eventInclude = {
  sections: { orderBy: { position: "asc" } },
  fields: { orderBy: { position: "asc" } },
  tickets: { orderBy: { position: "asc" } },
  _count: { select: { registrations: true } },
} satisfies Prisma.EventInclude;

export type EventWithRelations = Prisma.EventGetPayload<{ include: typeof eventInclude }>;

export const eventSummaryInclude = {
  tickets: {
    orderBy: { position: "asc" },
    select: { id: true, name: true, quantity: true, booked: true },
  },
  _count: { select: { registrations: true } },
} satisfies Prisma.EventInclude;

export type EventWithSummary = Prisma.EventGetPayload<{ include: typeof eventSummaryInclude }>;

export function safeOrganization(organization: Organization) {
  const { passwordHash: _passwordHash, ...safe } = organization;
  return safe;
}

export function serialiseEvent(event: EventWithRelations) {
  return {
    ...event,
    theme: parseTheme(event.theme),
  };
}

export function summariseEvent(event: EventWithSummary) {
  const ticketCapacity = event.tickets.reduce((total, ticket) => total + ticket.quantity, 0);
  const ticketSeatsLeft = event.tickets.reduce(
    (total, ticket) => total + Math.max(0, ticket.quantity - ticket.booked),
    0,
  );
  const capacity = Math.min(event.maxRegistrations, ticketCapacity);
  const remaining = Math.max(
    0,
    Math.min(event.maxRegistrations - event.registrationCount, ticketSeatsLeft),
  );
  return {
    id: event.id,
    name: event.name,
    slug: event.slug,
    description: event.description,
    category: event.category,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    venue: event.venue,
    format: event.format,
    bannerUrl: event.bannerUrl,
    logoUrl: event.logoUrl,
    status: event.status,
    registrationOpen: event.registrationOpen,
    registrationStartAt: event.registrationStartAt,
    registrationEndAt: event.registrationEndAt,
    maxRegistrations: event.maxRegistrations,
    registrationCount: event.registrationCount,
    takenDown: event.takenDown,
    createdAt: event.createdAt,
    capacity,
    remaining,
    tickets: event.tickets,
    _count: event._count,
  };
}
