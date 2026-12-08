import { z } from "zod";
import { ApiError } from "./errors";
import { formatLongDate, formatTime } from "./format";

export const SECTION_TYPES = [
  "ABOUT",
  "SCHEDULE",
  "SPEAKERS",
  "SPONSORS",
  "VENUE",
  "FAQ",
  "CONTACT",
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];
export type PageSectionType = "HERO" | SectionType;

export const SECTION_LABELS: Record<PageSectionType, string> = {
  HERO: "Hero",
  ABOUT: "About the event",
  SCHEDULE: "Event schedule",
  SPEAKERS: "Speakers & guests",
  SPONSORS: "Sponsors",
  VENUE: "Venue details",
  FAQ: "FAQs",
  CONTACT: "Contact",
};

const short = (max: number) => z.string().trim().max(max);
const urlOrEmpty = z
  .string()
  .trim()
  .max(300)
  .refine((value) => value === "" || /^https?:\/\//i.test(value), "Enter a valid http(s) link.");

const contentSchemas: Record<PageSectionType, z.ZodTypeAny> = {
  HERO: z.object({
    eyebrow: short(100).default(""),
    headline: short(150).default(""),
    description: short(700).default(""),
  }),
  ABOUT: z.object({
    body: short(6000).default(""),
    highlights: z.array(short(80)).max(6).default([]),
  }),
  SCHEDULE: z.object({
    items: z
      .array(
        z.object({
          time: short(60).default(""),
          title: short(160).default(""),
          description: short(500).default(""),
        }),
      )
      .max(40)
      .default([]),
  }),
  SPEAKERS: z.object({
    items: z
      .array(
        z.object({
          name: short(120).default(""),
          role: short(160).default(""),
          bio: short(600).default(""),
        }),
      )
      .max(24)
      .default([]),
  }),
  SPONSORS: z.object({
    items: z
      .array(
        z.object({
          name: short(120).default(""),
          url: urlOrEmpty.default(""),
        }),
      )
      .max(24)
      .default([]),
  }),
  VENUE: z.object({
    address: short(300).default(""),
    details: short(2000).default(""),
  }),
  FAQ: z.object({
    items: z
      .array(
        z.object({
          question: short(300).default(""),
          answer: short(2000).default(""),
        }),
      )
      .max(30)
      .default([]),
  }),
  CONTACT: z.object({
    email: z.union([z.literal(""), z.string().trim().email().max(200)]).default(""),
    phone: short(60).default(""),
    note: short(500).default(""),
  }),
};

export type SectionContent = Record<string, unknown>;

export function sanitizeSectionContent(type: string, content: unknown): SectionContent {
  const schema = contentSchemas[type as PageSectionType];
  if (!schema) throw new ApiError(400, `Unknown page section type: ${type}.`);
  const result = schema.safeParse(content ?? {});
  if (!result.success) {
    throw new ApiError(400, `The ${SECTION_LABELS[type as PageSectionType]} content is invalid.`);
  }
  return result.data as SectionContent;
}

type SectionContext = {
  name: string;
  description: string;
  venue: string;
  startsAt: Date;
  endsAt: Date;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
};

export function defaultHero(context: SectionContext): SectionContent {
  return sanitizeSectionContent("HERO", {
    eyebrow: `${context.organizerName} presents`,
    headline: context.name,
    description:
      context.description ||
      "Join us for a day of ideas, conversation and community. Reserve your free seat today.",
  });
}

export function defaultSection(type: SectionType, context: SectionContext): SectionContent {
  const date = formatLongDate(context.startsAt);
  switch (type) {
    case "ABOUT":
      return sanitizeSectionContent(type, {
        body:
          context.description ||
          `${context.name} brings together curious people for a thoughtfully curated program. Expect practical ideas, generous conversation and a room full of new connections.`,
        highlights: [
          date,
          context.venue || "Venue to be announced",
          "Free to attend",
        ],
      });
    case "SCHEDULE":
      return sanitizeSectionContent(type, {
        items: [
          {
            time: formatTime(context.startsAt),
            title: "Doors open",
            description: "Check in, collect your pass and settle in.",
          },
          {
            time: formatTime(new Date(context.startsAt.getTime() + 60 * 60 * 1000)),
            title: "Program begins",
            description: "Talks, sessions and conversations throughout the day.",
          },
        ],
      });
    case "SPEAKERS":
      return sanitizeSectionContent(type, { items: [] });
    case "SPONSORS":
      return sanitizeSectionContent(type, { items: [] });
    case "VENUE":
      return sanitizeSectionContent(type, {
        address: context.venue,
        details:
          context.venue
            ? "Doors open 30 minutes before the start time. Please bring your ticket confirmation for check-in."
            : "Venue details will be announced soon. Check back here for updates.",
      });
    case "FAQ":
      return sanitizeSectionContent(type, {
        items: [
          {
            question: "Is registration free?",
            answer: "Yes. Every ticket for this event is completely free.",
          },
          {
            question: "Do I need to bring my ticket?",
            answer: "Your confirmation email includes a ticket link with a QR code. Show it at the door.",
          },
        ],
      });
    case "CONTACT":
      return sanitizeSectionContent(type, {
        email: context.contactEmail,
        phone: context.contactPhone,
        note: `Questions about ${context.name}? Reach out to ${context.organizerName}.`,
      });
  }
}

export function defaultSectionContent(type: SectionType, title?: string): { title: string; content: SectionContent } {
  const now = new Date();
  const context: SectionContext = {
    name: title || "Your event",
    description: "",
    venue: "",
    startsAt: now,
    endsAt: now,
    organizerName: "Your organization",
    contactEmail: "",
    contactPhone: "",
  };
  return { title: SECTION_LABELS[type], content: defaultSection(type, context) };
}

export function validateSectionType(value: unknown): SectionType {
  if (typeof value !== "string" || !SECTION_TYPES.includes(value as SectionType)) {
    throw new ApiError(400, "Choose a valid page section type.");
  }
  return value as SectionType;
}
