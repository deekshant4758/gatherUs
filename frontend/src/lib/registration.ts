import type { EventDetail, RegistrationState } from "./types";
import { formatDateTime } from "./format";

export function previewRegistrationState(event: EventDetail, now = new Date()): RegistrationState {
  const categorySeats = event.tickets.reduce(
    (total, ticket) => total + Math.max(0, ticket.quantity - ticket.booked),
    0,
  );
  const eventSeats = Math.max(0, event.maxRegistrations - event.registrationCount);
  const remaining = Math.max(0, Math.min(categorySeats, eventSeats));
  const seatsByTicket: Record<string, number> = {};
  for (const ticket of event.tickets) {
    seatsByTicket[ticket.id] = Math.max(0, ticket.quantity - ticket.booked);
  }

  const state: RegistrationState = {
    open: true,
    reason: null,
    capacity: Math.min(
      event.maxRegistrations,
      event.tickets.reduce((total, ticket) => total + ticket.quantity, 0),
    ),
    remaining,
    seatsByTicket,
  };

  if (event.takenDown) return { ...state, open: false, reason: "This event is currently unavailable." };
  if (event.status !== "PUBLISHED") {
    return { ...state, open: false, reason: "Registration opens when you publish this event." };
  }
  if (!event.registrationOpen) {
    return { ...state, open: false, reason: "Registration is currently closed." };
  }
  if (event.registrationStartAt && now < new Date(event.registrationStartAt)) {
    return { ...state, open: false, reason: `Registration opens on ${formatDateTime(event.registrationStartAt)} UTC.` };
  }
  if (event.registrationEndAt && now > new Date(event.registrationEndAt)) {
    return { ...state, open: false, reason: `Registration closed on ${formatDateTime(event.registrationEndAt)} UTC.` };
  }
  if (remaining <= 0) return { ...state, open: false, reason: "All seats are taken. Registration is now closed." };
  return state;
}
