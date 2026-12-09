import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

function utc(year: number, month: number, day: number, hour: number, minute = 0): Date {
  return new Date(Date.UTC(year, month - 1, day, hour, minute));
}

async function main() {
  const force = process.argv.includes("--force") || process.env.SEED_RESET === "1";
  const existingOrganizations = await prisma.organization.count();

  if (existingOrganizations > 0 && !force) {
    console.log(
      `Database already contains ${existingOrganizations} organization(s). Skipping demo seed. Run with --force to reset.`,
    );
    return;
  }

  console.log(force ? "Resetting demo data..." : "Seeding demo data...");
  await prisma.registration.deleteMany();
  await prisma.ticketCategory.deleteMany();
  await prisma.formField.deleteMany();
  await prisma.pageSection.deleteMany();
  await prisma.event.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.adminUser.deleteMany();
  await prisma.upload.deleteMany();

  const orgPassword = await bcrypt.hash("Password123!", 10);
  const adminPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || "Admin@12345", 10);

  await prisma.adminUser.create({
    data: {
      name: "Platform Admin",
      email: (process.env.ADMIN_EMAIL || "admin@gatherus.app").toLowerCase(),
      passwordHash: adminPassword,
    },
  });

  const northstar = await prisma.organization.create({
    data: {
      name: "Northstar Labs",
      slug: "northstar-labs",
      email: "hello@northstarlabs.co",
      phone: "+1 415 555 0184",
      passwordHash: orgPassword,
      description:
        "An independent product studio building thoughtful tools for the people shaping what comes next.",
      createdAt: new Date(Date.now() - 75 * DAY),
    },
  });

  const fieldnotes = await prisma.organization.create({
    data: {
      name: "Fieldnotes Studio",
      slug: "fieldnotes-studio",
      email: "studio@fieldnotes.co",
      phone: "+1 212 555 0142",
      passwordHash: orgPassword,
      description: "A small studio for design, culture and the conversations in between.",
      createdAt: new Date(Date.now() - 40 * DAY),
    },
  });

  const summit = await prisma.event.create({
    data: {
      orgId: northstar.id,
      name: "Signal Summit 2027",
      slug: "signal-summit-2027",
      description:
        "A one-day gathering for the curious minds building the next chapter of technology. Twelve talks, three stages and one very good room of people.",
      category: "Conference",
      startsAt: utc(2027, 3, 18, 9, 0),
      endsAt: utc(2027, 3, 18, 18, 0),
      venue: "The Foundry, 315 Wythe Ave, Brooklyn, NY",
      format: "IN_PERSON",
      organizerName: "Northstar Labs",
      contactEmail: "events@northstarlabs.co",
      contactPhone: "+1 415 555 0184",
      bannerUrl:
        "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?auto=format&fit=crop&w=1800&q=80",
      logoUrl: null,
      maxRegistrations: 290,
      registrationCount: 24,
      status: "PUBLISHED",
      registrationOpen: true,
      registrationStartAt: new Date(Date.now() - 21 * DAY),
      registrationEndAt: utc(2027, 3, 18, 8, 30),
      theme: { template: "editorial", primary: "#4f46e5", accent: "#eef2ff", font: "editorial" },
      createdAt: new Date(Date.now() - 28 * DAY),
      sections: {
        create: [
          {
            type: "HERO",
            title: "Hero",
            position: 0,
            content: {
              eyebrow: "Northstar Labs presents",
              headline: "Build what’s next.",
              description:
                "A one-day gathering for the people shaping the future of technology — and the communities around it.",
            },
          },
          {
            type: "ABOUT",
            title: "About the event",
            position: 1,
            content: {
              body: "Signal Summit is a day for the curious: product people, engineers, designers, founders and students in the same room. Expect candid talks, practical workshops and a lot of unhurried conversation. No sales pitches, no filler — just the ideas worth carrying home.",
              highlights: ["12 talks across 3 stages", "Hands-on afternoon workshops", "One curious community"],
            },
          },
          {
            type: "SCHEDULE",
            title: "Event schedule",
            position: 2,
            content: {
              items: [
                { time: "9:00 AM", title: "Doors open & coffee", description: "Check in, collect your pass and settle into the space." },
                { time: "10:00 AM", title: "The human side of AI", description: "Amina Okafor on building systems that leave room for people." },
                { time: "12:30 PM", title: "Lunch & open studio", description: "Food, tables and unstructured time to meet someone new." },
                { time: "1:30 PM", title: "Building for the long now", description: "Daniel Cho on the products that outlast the launch cycle." },
                { time: "4:00 PM", title: "Closing notes", description: "What we're taking home — and what we're building next." },
              ],
            },
          },
          {
            type: "SPEAKERS",
            title: "Speakers & guests",
            position: 3,
            content: {
              items: [
                { name: "Amina Okafor", role: "Research Director at Lumen", bio: "Studies how teams make decisions when the stakes are high and the answers are unclear." },
                { name: "Daniel Cho", role: "Product Lead at Common Room", bio: "Builds community products and writes about product craft on the side." },
                { name: "Leila Hassan", role: "Founder at Wavelength", bio: "Designs tools for creative teams and believes the best interfaces get out of the way." },
              ],
            },
          },
          {
            type: "SPONSORS",
            title: "Sponsors",
            position: 4,
            content: {
              items: [
                { name: "Lumen", url: "" },
                { name: "Common Room", url: "" },
                { name: "Wavelength", url: "" },
                { name: "The Foundry", url: "" },
              ],
            },
          },
          {
            type: "VENUE",
            title: "Venue details",
            position: 5,
            content: {
              address: "The Foundry, 315 Wythe Ave, Brooklyn, NY",
              details:
                "Doors open at 9:00 AM. The venue is a five-minute walk from Bedford Ave station, with step-free access on Wythe Street. Bring your ticket QR code for check-in.",
            },
          },
          {
            type: "FAQ",
            title: "Frequently asked questions",
            position: 6,
            content: {
              items: [
                { question: "Is the event free?", answer: "Yes. Every pass for Signal Summit 2027 is free, including talks, workshops and lunch." },
                { question: "Can I change my ticket?", answer: "Email events@northstarlabs.co and we will help you switch categories, subject to availability." },
                { question: "How do I get there?", answer: "The Foundry is at 315 Wythe Ave, Brooklyn. Take the L to Bedford Ave and walk five minutes." },
              ],
            },
          },
          {
            type: "CONTACT",
            title: "Contact",
            position: 7,
            content: {
              email: "events@northstarlabs.co",
              phone: "+1 415 555 0184",
              note: "Questions about the event, access needs or group registrations? We're happy to help.",
            },
          },
        ],
      },
    },
  });

  const summitFieldDefinitions = [
    { key: "name", label: "Full name", type: "SHORT_TEXT", systemKey: "name", required: true, placeholder: "Your full name" },
    { key: "email", label: "Email address", type: "EMAIL", systemKey: "email", required: true, placeholder: "you@example.com" },
    { key: "phone", label: "Phone number", type: "PHONE", systemKey: "phone", required: false, placeholder: "+1 555 000 0000" },
    { key: "college", label: "College or university", type: "SHORT_TEXT", systemKey: null, required: false, placeholder: "Where do you study?" },
    { key: "year", label: "Year of study", type: "DROPDOWN", systemKey: null, required: false, options: ["First year", "Second year", "Third year", "Final year", "Graduate", "Not a student"] },
    { key: "company", label: "Company", type: "SHORT_TEXT", systemKey: null, required: false, placeholder: "Where do you work?" },
    { key: "role", label: "Role", type: "SHORT_TEXT", systemKey: null, required: false, placeholder: "Product, design, engineering..." },
    { key: "hear", label: "How did you hear about us?", type: "DROPDOWN", systemKey: null, required: true, options: ["A friend", "Social media", "Newsletter", "University", "Other"] },
    { key: "dietary", label: "Dietary preference", type: "RADIO", systemKey: null, required: false, options: ["No preference", "Vegetarian", "Vegan", "Gluten free"] },
    { key: "conduct", label: "I agree to the community code of conduct", type: "CHECKBOX", systemKey: null, required: true, options: [] },
  ];

  const summitFields = [];
  for (const [index, field] of summitFieldDefinitions.entries()) {
    summitFields.push(
      await prisma.formField.create({
        data: {
          eventId: summit.id,
          key: field.key,
          label: field.label,
          type: field.type,
          systemKey: field.systemKey,
          required: field.required,
          placeholder: field.placeholder ?? null,
          options: field.options ?? undefined,
          position: index,
        },
      }),
    );
  }

  const general = await prisma.ticketCategory.create({
    data: { eventId: summit.id, name: "General pass", description: "All talks, workshops and lunch.", quantity: 200, booked: 18, position: 0 },
  });
  const student = await prisma.ticketCategory.create({
    data: { eventId: summit.id, name: "Student pass", description: "Valid student ID required at check-in.", quantity: 50, booked: 4, position: 1 },
  });
  const vip = await prisma.ticketCategory.create({
    data: { eventId: summit.id, name: "VIP pass", description: "Front-row seating plus the speaker dinner.", quantity: 40, booked: 2, position: 2 },
  });

  const attendees = [
    ["Maya Fernandez", "maya.fernandez@example.com", "NYU", "Graduate", "Lumen", "Product designer", "Vegetarian", "A friend", general.id],
    ["Jonah Park", "jonah.park@example.com", "Parsons", "Final year", "Common Room", "Engineer", "No preference", "Social media", student.id],
    ["Priya Shah", "priya.shah@example.com", "Columbia", "Third year", "Wavelength", "Researcher", "Vegan", "Newsletter", general.id],
    ["Theo Martin", "theo.martin@example.com", "", "", "Independent", "Founder", "No preference", "University", general.id],
    ["Amara Diallo", "amara.diallo@example.com", "Pratt", "Second year", "", "Student", "Gluten free", "A friend", student.id],
    ["Ben Ito", "ben.ito@example.com", "NYU", "Graduate", "Lumen", "Design lead", "No preference", "A friend", vip.id],
    ["Sofia Rossi", "sofia.rossi@example.com", "", "", "The Foundry", "Community lead", "Vegetarian", "Newsletter", general.id],
    ["Noah Williams", "noah.williams@example.com", "Cornell", "First year", "", "Student", "No preference", "University", student.id],
    ["Ava Chen", "ava.chen@example.com", "Columbia", "Final year", "Common Room", "Product manager", "No preference", "Social media", general.id],
    ["Liam O'Connor", "liam.oconnor@example.com", "", "", "Northstar Labs", "Engineer", "No preference", "A friend", general.id],
    ["Zara Ahmed", "zara.ahmed@example.com", "NYU", "Third year", "", "Student", "Vegetarian", "A friend", student.id],
    ["Elena Petrova", "elena.petrova@example.com", "", "", "Wavelength", "Designer", "Vegan", "Newsletter", general.id],
    ["Marcus Green", "marcus.green@example.com", "", "", "Independent", "Consultant", "No preference", "Other", general.id],
    ["Hana Kim", "hana.kim@example.com", "Parsons", "Graduate", "Lumen", "Researcher", "No preference", "Social media", vip.id],
    ["Owen Brooks", "owen.brooks@example.com", "", "", "Common Room", "Engineer", "No preference", "A friend", general.id],
    ["Isabel Moreno", "isabel.moreno@example.com", "Columbia", "Second year", "", "Student", "Gluten free", "University", student.id],
    ["Arjun Mehta", "arjun.mehta@example.com", "", "", "Northstar Labs", "Product lead", "Vegetarian", "Newsletter", general.id],
    ["Clara Jensen", "clara.jensen@example.com", "NYU", "Final year", "The Foundry", "Program producer", "No preference", "A friend", general.id],
    ["Felix Wagner", "felix.wagner@example.com", "", "", "Independent", "Writer", "No preference", "Other", general.id],
    ["Nina Patel", "nina.patel@example.com", "Pratt", "Third year", "", "Student", "Vegan", "A friend", student.id],
    ["Sam Rivera", "sam.rivera@example.com", "", "", "Wavelength", "Engineer", "No preference", "Social media", general.id],
    ["Grace Liu", "grace.liu@example.com", "Columbia", "Graduate", "Common Room", "Designer", "No preference", "Newsletter", general.id],
    ["Adam Kowalski", "adam.kowalski@example.com", "", "", "Lumen", "Data scientist", "No preference", "A friend", general.id],
    ["Ruby Osei", "ruby.osei@example.com", "", "", "Northstar Labs", "Producer", "Vegetarian", "University", general.id],
  ] as const;

  for (const [index, attendee] of attendees.entries()) {
    const [name, email, college, year, company, role, dietary, hear, ticketId] = attendee;
    const answers: Record<string, string | boolean | string[]> = {
      [summitFields[0].id]: name,
      [summitFields[1].id]: email,
      [summitFields[2].id]: index % 3 === 0 ? "+1 555 010 2000" : "",
      [summitFields[3].id]: college,
      [summitFields[4].id]: year,
      [summitFields[5].id]: company,
      [summitFields[6].id]: role,
      [summitFields[7].id]: hear,
      [summitFields[8].id]: dietary,
      [summitFields[9].id]: true,
    };
    await prisma.registration.create({
      data: {
        eventId: summit.id,
        ticketId,
        code: `GU-SEED${String(index + 1).padStart(4, "0")}`,
        name,
        email,
        phone: index % 3 === 0 ? "+1 555 010 2000" : null,
        answers,
        createdAt: new Date(Date.now() - (index * 7 + 2) * 60 * 60 * 1000),
      },
    });
  }

  // Fieldnotes event: a draft that shows the builder with a clean slate.
  const fieldnotesEvent = await prisma.event.create({
    data: {
      orgId: fieldnotes.id,
      name: "Fieldnotes: Design & Culture",
      slug: "fieldnotes-design-culture",
      description:
        "A hands-on afternoon for people shaping thoughtful digital experiences. Small room, honest conversation and a notebook you'll actually use.",
      category: "Workshop",
      startsAt: utc(2027, 4, 2, 13, 0),
      endsAt: utc(2027, 4, 2, 17, 30),
      venue: "The Glasshouse, 161 Water St, Brooklyn",
      format: "IN_PERSON",
      organizerName: "Fieldnotes Studio",
      contactEmail: "hello@fieldnotes.co",
      contactPhone: "+1 212 555 0142",
      bannerUrl:
        "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1800&q=80",
      maxRegistrations: 60,
      status: "DRAFT",
      registrationStartAt: new Date(Date.now() - 4 * DAY),
      registrationEndAt: utc(2027, 4, 1, 20, 0),
      theme: { template: "modern", primary: "#0f766e", accent: "#ccfbf1", font: "modern" },
      createdAt: new Date(Date.now() - 6 * DAY),
      sections: {
        create: [
          {
            type: "HERO",
            position: 0,
            title: "Hero",
            content: {
              eyebrow: "Fieldnotes Studio presents",
              headline: "Make room for better work.",
              description: "An afternoon of design, culture and the small decisions that shape digital products.",
            },
          },
          {
            type: "ABOUT",
            position: 1,
            title: "About the event",
            content: {
              body: "A hands-on afternoon for people shaping thoughtful digital experiences. We'll work through real product problems, share what's working and leave with a clearer point of view.",
              highlights: ["4 hours", "24 seats", "Notebook included"],
            },
          },
          {
            type: "SCHEDULE",
            position: 2,
            title: "Event schedule",
            content: {
              items: [
                { time: "1:00 PM", title: "Arrive & settle in", description: "Coffee, notebooks and a short welcome." },
                { time: "1:30 PM", title: "Working session", description: "A guided exercise on product language and hierarchy." },
                { time: "4:00 PM", title: "Show & tell", description: "Share what you made and what you noticed." },
              ],
            },
          },
          {
            type: "FAQ",
            position: 3,
            title: "Frequently asked questions",
            content: {
              items: [
                { question: "Do I need to bring anything?", answer: "Just yourself. We'll provide notebooks, pens and coffee." },
                { question: "Is this for beginners?", answer: "It's for anyone who works on digital products and wants to think more carefully about the details." },
              ],
            },
          },
          {
            type: "CONTACT",
            position: 4,
            title: "Contact",
            content: { email: "hello@fieldnotes.co", phone: "+1 212 555 0142", note: "Questions? Send us a note — we read everything." },
          },
        ],
      },
    },
  });

  const fieldnotesFieldDefs = [
    { key: "name", label: "Full name", type: "SHORT_TEXT", systemKey: "name", required: true, placeholder: "Your full name" },
    { key: "email", label: "Email address", type: "EMAIL", systemKey: "email", required: true, placeholder: "you@example.com" },
    { key: "phone", label: "Phone number", type: "PHONE", systemKey: "phone", required: false, placeholder: "+1 555 000 0000" },
    { key: "company", label: "Company or studio", type: "SHORT_TEXT", systemKey: null, required: false, placeholder: "Where do you work?" },
    { key: "role", label: "What do you do?", type: "SHORT_TEXT", systemKey: null, required: false, placeholder: "Designer, product manager..." },
  ];
  for (const [index, field] of fieldnotesFieldDefs.entries()) {
    await prisma.formField.create({
      data: {
        eventId: fieldnotesEvent.id,
        key: field.key,
        label: field.label,
        type: field.type,
        systemKey: field.systemKey,
        required: field.required,
        placeholder: field.placeholder,
        position: index,
      },
    });
  }
  await prisma.ticketCategory.create({
    data: { eventId: fieldnotesEvent.id, name: "Workshop seat", description: "One seat at the afternoon workshop.", quantity: 60, position: 0 },
  });

  // A past event with registrations, for the dashboard's history.
  const demoNight = await prisma.event.create({
    data: {
      orgId: northstar.id,
      name: "Community Demo Night",
      slug: "community-demo-night-2026",
      description: "An open evening of short demos from the Northstar community.",
      category: "Community",
      startsAt: utc(2026, 11, 20, 18, 30),
      endsAt: utc(2026, 11, 20, 21, 0),
      venue: "Northstar Studio, 44 Mission St, San Francisco",
      organizerName: "Northstar Labs",
      contactEmail: "community@northstarlabs.co",
      maxRegistrations: 80,
      registrationCount: 7,
      status: "PUBLISHED",
      registrationStartAt: utc(2026, 10, 20, 0, 0),
      registrationEndAt: utc(2026, 11, 20, 12, 0),
      bannerUrl:
        "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1600&q=80",
      createdAt: utc(2026, 10, 15, 0, 0),
      theme: { template: "modern", primary: "#b45309", accent: "#fef3c7", font: "modern" },
      sections: {
        create: [
          { type: "HERO", position: 0, title: "Hero", content: { eyebrow: "Northstar Labs", headline: "Show us what you're building.", description: "Five minutes, one demo, a room full of curious people." } },
          { type: "ABOUT", position: 1, title: "About the event", content: { body: "An open evening of short demos from the Northstar community. No slides required — just the work and the story behind it.", highlights: ["8 demos", "Free entry", "Drinks on us"] } },
          { type: "SCHEDULE", position: 2, title: "Event schedule", content: { items: [{ time: "6:30 PM", title: "Doors & drinks", description: "Meet the community." }, { time: "7:00 PM", title: "Demos", description: "Eight quick looks at work in progress." }] } },
          { type: "CONTACT", position: 3, title: "Contact", content: { email: "community@northstarlabs.co", phone: "", note: "Want to demo? Send us a note." } },
        ],
      },
    },
  });
  const demoFieldDefs = [
    { key: "name", label: "Full name", type: "SHORT_TEXT", systemKey: "name", required: true },
    { key: "email", label: "Email address", type: "EMAIL", systemKey: "email", required: true },
    { key: "phone", label: "Phone number", type: "PHONE", systemKey: "phone", required: false },
  ];
  const demoFields = [];
  for (const [index, field] of demoFieldDefs.entries()) {
    demoFields.push(
      await prisma.formField.create({
        data: {
          eventId: demoNight.id,
          key: field.key,
          label: field.label,
          type: field.type,
          systemKey: field.systemKey,
          required: field.required,
          position: index,
        },
      }),
    );
  }
  const demoPass = await prisma.ticketCategory.create({
    data: { eventId: demoNight.id, name: "Free entry", quantity: 80, booked: 7, position: 0 },
  });
  const demoAttendees = [
    "Maya Fernandez",
    "Jonah Park",
    "Sofia Rossi",
    "Theo Martin",
    "Hana Kim",
    "Owen Brooks",
    "Clara Jensen",
  ];
  for (const [index, name] of demoAttendees.entries()) {
    const email = `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`;
    await prisma.registration.create({
      data: {
        eventId: demoNight.id,
        ticketId: demoPass.id,
        code: `GU-DEMO${String(index + 1).padStart(4, "0")}`,
        name,
        email,
        phone: null,
        answers: {
          [demoFields[0].id]: name,
          [demoFields[1].id]: email,
          [demoFields[2].id]: "",
        },
        createdAt: new Date(utc(2026, 11, 10 + index, 10, 0)),
      },
    });
  }

  console.log("");
  console.log("Seed complete.");
  console.log("  Organizer: hello@northstarlabs.co / Password123!  (Northstar Labs)");
  console.log("  Organizer: studio@fieldnotes.co / Password123!   (Fieldnotes Studio)");
  console.log(`  Admin:     ${(process.env.ADMIN_EMAIL || "admin@gatherus.app").toLowerCase()} / ${process.env.ADMIN_PASSWORD || "Admin@12345"}`);
  console.log(`  Public page: /event/${summit.slug}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
