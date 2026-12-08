import type { PageSection, PageSectionContent } from "./types";

export const CONTENT_SECTION_TYPES = [
  "ABOUT",
  "SCHEDULE",
  "SPEAKERS",
  "SPONSORS",
  "VENUE",
  "FAQ",
  "CONTACT",
] as const;

export type ContentSectionType = (typeof CONTENT_SECTION_TYPES)[number];
export type PageSectionType = "HERO" | ContentSectionType;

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

export const SECTION_DESCRIPTIONS: Record<PageSectionType, string> = {
  HERO: "The first thing guests see. Headline, intro and cover image.",
  ABOUT: "Tell the story of the event and why someone should come.",
  SCHEDULE: "Walk guests through the day, session by session.",
  SPEAKERS: "Introduce the voices on stage.",
  SPONSORS: "Credit the partners making the event possible.",
  VENUE: "Help people find the room and know what to expect.",
  FAQ: "Answer the questions guests ask before registering.",
  CONTACT: "Give people a way to reach the organizer.",
};

export function emptySectionContent(type: ContentSectionType): PageSectionContent {
  switch (type) {
    case "ABOUT":
      return { body: "", highlights: [] };
    case "SCHEDULE":
      return { items: [{ time: "", title: "", description: "" }] };
    case "SPEAKERS":
      return { items: [{ name: "", role: "", bio: "" }] };
    case "SPONSORS":
      return { items: [{ name: "", url: "" }] };
    case "VENUE":
      return { address: "", details: "" };
    case "FAQ":
      return { items: [{ question: "", answer: "" }] };
    case "CONTACT":
      return { email: "", phone: "", note: "" };
    default:
      return {};
  }
}

export function sectionHasContent(section: PageSection): boolean {
  const content = section.content ?? {};
  switch (section.type) {
    case "ABOUT":
      return Boolean(String(content.body ?? "").trim() || (content.highlights ?? []).some(Boolean));
    case "SCHEDULE":
    case "SPEAKERS":
    case "SPONSORS":
    case "FAQ":
      return Array.isArray(content.items) && content.items.length > 0;
    case "VENUE":
      return Boolean(String(content.address ?? "").trim() || String(content.details ?? "").trim());
    case "CONTACT":
      return Boolean(
        String(content.email ?? "").trim() ||
          String(content.phone ?? "").trim() ||
          String(content.note ?? "").trim(),
      );
    default:
      return true;
  }
}

export function findSection(sections: PageSection[], type: PageSectionType): PageSection | undefined {
  return sections.find((section) => section.type === type);
}
