import type { Event, TicketCategory } from "@prisma/client";
import { formatDateTime } from "./format";

export type RegistrationState = {
  open: boolean;
  reason: string | null;
  capacity: number;
  remaining: number;
  seatsByTicket: Record<string, number>;
};

export function computeRegistrationState(
  event: Pick<
    Event,
    | "status"
    | "takenDown"
    | "registrationOpen"
    | "registrationStartAt"
    | "registrationEndAt"
    | "maxRegistrations"
    | "registrationCount"
  >,
  tickets: Array<Pick<TicketCategory, "id" | "quantity" | "booked">>,
  now = new Date(),
): RegistrationState {
  const categorySeats = tickets.reduce(
    (total, ticket) => total + Math.max(0, ticket.quantity - ticket.booked),
    0,
  );
  const eventSeats = Math.max(0, event.maxRegistrations - event.registrationCount);
  const remaining = Math.max(0, Math.min(categorySeats, eventSeats));

  const seatsByTicket: Record<string, number> = {};
  for (const ticket of tickets) {
    seatsByTicket[ticket.id] = Math.max(0, ticket.quantity - ticket.booked);
  }

  const state: RegistrationState = {
    open: true,
    reason: null,
    capacity: Math.min(
      event.maxRegistrations,
      tickets.reduce((total, ticket) => total + ticket.quantity, 0),
    ),
    remaining,
    seatsByTicket,
  };

  if (event.takenDown) return { ...state, open: false, reason: "This event is currently unavailable." };
  if (event.status !== "PUBLISHED") {
    return { ...state, open: false, reason: "Registration opens when the organizer publishes this event." };
  }
  if (!event.registrationOpen) {
    return { ...state, open: false, reason: "The organizer has closed registration for this event." };
  }
  if (event.registrationStartAt && now < event.registrationStartAt) {
    return {
      ...state,
      open: false,
      reason: `Registration opens on ${formatDateTime(event.registrationStartAt)}.`,
    };
  }
  if (event.registrationEndAt && now > event.registrationEndAt) {
    return {
      ...state,
      open: false,
      reason: `Registration closed on ${formatDateTime(event.registrationEndAt)}.`,
    };
  }
  if (remaining <= 0) {
    return { ...state, open: false, reason: "All seats are taken. Registration is now closed." };
  }
  return state;
}
