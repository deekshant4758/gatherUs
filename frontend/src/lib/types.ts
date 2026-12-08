export type PageTheme = {
  template: "editorial" | "modern";
  primary: string;
  accent: string;
  font: "editorial" | "modern";
};

export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";

export type Organization = {
  id: string;
  name: string;
  slug: string;
  email: string;
  phone: string;
  logoUrl: string | null;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  stats?: { events: number; registrations: number };
};

export type Ticket = {
  id: string;
  eventId?: string;
  name: string;
  description: string | null;
  quantity: number;
  booked: number;
  position: number;
};

export type TicketLite = Pick<Ticket, "id" | "name" | "quantity" | "booked">;

export type PageSectionContent = Record<string, any>;

export type PageSection = {
  id: string;
  type: "HERO" | "ABOUT" | "SCHEDULE" | "SPEAKERS" | "SPONSORS" | "VENUE" | "FAQ" | "CONTACT";
  position: number;
  title: string | null;
  content: PageSectionContent;
  isVisible: boolean;
};

export type FieldType =
  | "SHORT_TEXT"
  | "LONG_TEXT"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "DROPDOWN"
  | "RADIO"
  | "CHECKBOX"
  | "DATE";

export type FormField = {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  systemKey: "name" | "email" | "phone" | null;
  required: boolean;
  placeholder: string | null;
  helpText: string | null;
  options: string[] | null;
  minLength: number | null;
  maxLength: number | null;
  minNumber: number | null;
  maxNumber: number | null;
  position: number;
};

export type EventSummary = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string;
  venue: string;
  format: "IN_PERSON" | "ONLINE";
  bannerUrl: string | null;
  logoUrl: string | null;
  status: EventStatus;
  registrationOpen: boolean;
  registrationStartAt: string | null;
  registrationEndAt: string | null;
  maxRegistrations: number;
  registrationCount: number;
  takenDown: boolean;
  createdAt: string;
  capacity: number;
  remaining: number;
  tickets: TicketLite[];
  _count: { registrations: number };
};

export type EventDetail = {
  id: string;
  orgId: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string;
  venue: string;
  format: "IN_PERSON" | "ONLINE";
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string | null;
  logoUrl: string | null;
  promoVideoUrl: string | null;
  status: EventStatus;
  registrationOpen: boolean;
  registrationStartAt: string | null;
  registrationEndAt: string | null;
  maxRegistrations: number;
  registrationCount: number;
  takenDown: boolean;
  createdAt: string;
  updatedAt: string;
  theme: PageTheme;
  sections: PageSection[];
  fields: FormField[];
  tickets: Ticket[];
  _count: { registrations: number };
};

export type PublicTicket = { id: string; name: string; description: string | null; remaining: number };

export type PublicEvent = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  startsAt: string;
  endsAt: string;
  venue: string;
  format: "IN_PERSON" | "ONLINE";
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string | null;
  logoUrl: string | null;
  promoVideoUrl: string | null;
  maxRegistrations: number;
  registrationCount: number;
  registrationStartAt: string | null;
  registrationEndAt: string | null;
  theme: PageTheme;
  org: { id: string; name: string; logoUrl: string | null; description: string | null };
  sections: PageSection[];
  fields: FormField[];
  tickets: PublicTicket[];
};

export type RegistrationState = {
  open: boolean;
  reason: string | null;
  capacity: number;
  remaining: number;
  seatsByTicket: Record<string, number>;
};

export type RecentRegistration = {
  id: string;
  code: string;
  name: string;
  email: string;
  createdAt: string;
  event: { id: string; name: string };
  ticket: { name: string };
};

export type DashboardData = {
  stats: { totalEvents: number; activeEvents: number; totalRegistrations: number };
  upcoming: EventSummary[];
  past: EventSummary[];
  events: EventSummary[];
  recentRegistrations: RecentRegistration[];
};

export type Participant = {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string | null;
  answers: Record<string, unknown>;
  createdAt: string;
  ticket: { id: string; name: string };
};

export type ParticipantsData = {
  participants: Participant[];
  fields: FormField[];
  tickets: { id: string; name: string }[];
  total: number;
  stats: {
    totalRegistrations: number;
    capacity: number;
    remaining: number;
    byTicket: Array<{
      id: string;
      name: string;
      quantity: number;
      booked: number;
      registrations: number;
      remaining: number;
    }>;
  };
};

export type TicketLookup = {
  registration: {
    id: string;
    code: string;
    name: string;
    email: string;
    phone: string | null;
    answers: Record<string, unknown>;
    createdAt: string;
  };
  ticket: { name: string; description: string | null };
  fields: FormField[];
  event: {
    name: string;
    slug: string;
    startsAt: string;
    endsAt: string;
    venue: string;
    format: "IN_PERSON" | "ONLINE";
    bannerUrl: string | null;
    logoUrl: string | null;
    status: EventStatus;
  };
  org: { name: string; logoUrl: string | null };
  qrDataUrl: string | null;
};

export type AdminData = {
  stats: {
    organizations: number;
    activeOrganizations: number;
    events: number;
    publishedEvents: number;
    registrations: number;
  };
  recentOrganizations: Array<{
    id: string;
    name: string;
    email: string;
    isActive: boolean;
    createdAt: string;
  }>;
  recentEvents: Array<{
    id: string;
    name: string;
    status: EventStatus;
    createdAt: string;
    org: { name: string };
  }>;
};

export type AdminOrganization = Organization & {
  totalRegistrations: number;
  _count: { events: number };
};

export type AdminEvent = {
  id: string;
  name: string;
  slug: string;
  status: EventStatus;
  startsAt: string;
  createdAt: string;
  takenDown: boolean;
  registrationCount: number;
  org: { id: string; name: string; isActive: boolean };
  _count: { registrations: number };
};
