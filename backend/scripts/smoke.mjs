/**
 * End-to-end API smoke test.
 * Run the API first (npm run dev), then: node scripts/smoke.mjs
 */
const BASE = process.env.API_URL || "http://localhost:4000";

let passed = 0;
function check(condition, label) {
  if (!condition) throw new Error(`FAILED: ${label}`);
  passed += 1;
  console.log(`  ok  ${label}`);
}

async function request(path, { method = "GET", token, body, expect = 200, raw = false } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (response.status !== expect) {
    const text = await response.text();
    throw new Error(`${method} ${path} returned ${response.status}, expected ${expect}: ${text}`);
  }
  if (raw) return response;
  return response.json();
}

const PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zk1sAAAAASUVORK5CYII=",
  "base64",
);

async function uploadImage(path, { token, file = PIXEL_PNG, type = "image/png", name = "pixel.png" } = {}) {
  const form = new FormData();
  form.append("file", new Blob([file], { type }), name);
  return fetch(`${BASE}${path}`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
}

function answersFor(fields, email) {
  const answers = {};
  for (const field of fields) {
    switch (field.systemKey) {
      case "name":
        answers[field.id] = "Smoke Tester";
        break;
      case "email":
        answers[field.id] = email;
        break;
      case "phone":
        answers[field.id] = "+1 555 010 9999";
        break;
      default:
        break;
    }
    if (answers[field.id] !== undefined) continue;
    if (field.type === "DROPDOWN" || field.type === "RADIO") {
      answers[field.id] = (field.options || [])[0] || "";
    } else if (field.type === "CHECKBOX") {
      answers[field.id] = (field.options || []).length ? [(field.options || [])[0]] : true;
    } else if (field.type === "NUMBER") {
      answers[field.id] = String(field.minNumber ?? 1);
    } else if (field.type === "DATE") {
      answers[field.id] = "2027-01-15";
    } else {
      answers[field.id] = "Smoke answer";
    }
  }
  return answers;
}

async function main() {
  console.log(`\nGatherUs API smoke test — ${BASE}\n`);

  const health = await request("/api/health");
  check(health.ok === true, "health endpoint responds");

  const admin = await request("/api/admin/login", {
    method: "POST",
    body: { email: "admin@gatherus.app", password: "Admin@12345" },
  });
  check(Boolean(admin.token), "admin can sign in");
  const adminStats = await request("/api/admin/stats", { token: admin.token });
  check(adminStats.stats.organizations >= 2, "admin sees organizations");

  const login = await request("/api/auth/login", {
    method: "POST",
    body: { email: "hello@northstarlabs.co", password: "Password123!" },
  });
  const token = login.token;
  check(Boolean(token), "organizer can sign in");

  const invalidLogin = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "hello@northstarlabs.co", password: "wrong-password" }),
  });
  check(invalidLogin.status === 401, "invalid password is rejected");

  const signupUpload = await uploadImage("/api/uploads/signup");
  check(signupUpload.status === 201, "signup logo upload works without a session");
  const signupImage = await signupUpload.json();
  const servedImage = await fetch(`${BASE}${signupImage.url}`);
  check(servedImage.status === 200 && servedImage.headers.get("content-type").includes("image/png"), "uploaded images are served publicly");
  const upload = await uploadImage("/api/uploads", { token });
  check(upload.status === 201, "authenticated image upload works");
  const badUpload = await uploadImage("/api/uploads", { token, file: Buffer.from("not an image"), type: "image/png" });
  check(badUpload.status === 400, "non-image uploads are rejected");

  const dashboard = await request("/api/dashboard", { token });
  check(dashboard.stats.totalEvents >= 2, "dashboard returns event totals");
  check(Array.isArray(dashboard.recentRegistrations), "dashboard returns recent registrations");
  check(dashboard.upcoming.length > 0, "dashboard returns upcoming events");

  const created = await request("/api/events", {
    method: "POST",
    token,
    expect: 201,
    body: {
      name: `Smoke Test Event ${Date.now()}`,
      description: "An event created by the automated smoke test.",
      category: "Workshop",
      startsAt: new Date(Date.now() + 30 * 86400000).toISOString(),
      endsAt: new Date(Date.now() + 30 * 86400000 + 3 * 3600000).toISOString(),
      venue: "Test Hall, Brooklyn",
      format: "IN_PERSON",
      organizerName: "Northstar Labs",
      contactEmail: "hello@northstarlabs.co",
      contactPhone: "+1 415 555 0184",
      maxRegistrations: 25,
    },
  });
  const event = created.event;
  check(Boolean(event.id && event.slug), "event can be created with a readable slug");
  check(event.sections.length === 8, "event gets a hero and seven content sections");
  check(event.fields.length === 3, "event gets default registration fields");
  check(event.tickets.length === 1, "event gets a default ticket category");

  const page = await request(`/api/events/${event.id}/page`, {
    method: "PUT",
    token,
    body: {
      theme: { template: "modern", primary: "#0f766e", accent: "#ccfbf1", font: "modern" },
      hero: {
        title: "Hero",
        isVisible: true,
        content: { eyebrow: "Smoke test", headline: "A better event page", description: "Built by the API test." },
      },
      sections: event.sections
        .filter((section) => section.type !== "HERO")
        .map((section) => ({
          id: section.id,
          type: section.type,
          title: section.title,
          isVisible: true,
          content: section.content,
        })),
    },
  });
  check(page.event.theme.template === "modern", "page builder saves the theme");
  check(page.event.sections.find((section) => section.type === "HERO").content.headline === "A better event page", "page builder saves hero content");

  const formFields = event.fields.map((field) => ({
    id: field.id,
    label: field.label,
    type: field.type,
    systemKey: field.systemKey,
    required: field.required,
    placeholder: field.placeholder,
    helpText: field.helpText,
    options: Array.isArray(field.options) ? field.options : undefined,
  }));
  formFields.push({
    label: "T-shirt size",
    type: "DROPDOWN",
    required: true,
    options: ["Small", "Medium", "Large"],
  });
  const form = await request(`/api/events/${event.id}/form`, {
    method: "PUT",
    token,
    body: { fields: formFields },
  });
  check(form.event.fields.length === 4, "form builder adds a custom field");
  check(form.event.fields[3].options.length === 3, "custom field options are saved");

  const tickets = await request(`/api/events/${event.id}/tickets`, {
    method: "PUT",
    token,
    body: {
      maxRegistrations: 25,
      registrationStartAt: new Date(Date.now() - 3600000).toISOString(),
      registrationEndAt: new Date(Date.now() + 20 * 86400000).toISOString(),
      registrationOpen: true,
      tickets: [
        { id: event.tickets[0].id, name: "General pass", description: "Entry", quantity: 20 },
        { name: "Student pass", description: "Student entry", quantity: 5 },
      ],
    },
  });
  check(tickets.event.tickets.length === 2, "ticket categories can be added");

  const published = await request(`/api/events/${event.id}/status`, {
    method: "PATCH",
    token,
    body: { status: "PUBLISHED", registrationOpen: true },
  });
  check(published.event.status === "PUBLISHED", "event can be published");

  const publicEvent = await request(`/api/public/events/${event.slug}`);
  check(publicEvent.event.name === event.name, "public page loads without auth");
  check(publicEvent.event.fields.length === 4, "public page includes the dynamic form");
  check(publicEvent.registration.open === true, "registration is open");
  check(publicEvent.event.tickets.length === 2, "public page shows ticket categories");
  check(publicEvent.event.sections.every((section) => section.isVisible), "public page only returns visible sections");

  const email = `smoke.${Date.now()}@example.com`;
  const registration = await request(`/api/public/events/${event.slug}/register`, {
    method: "POST",
    expect: 201,
    body: {
      ticketId: publicEvent.event.tickets[0].id,
      answers: answersFor(publicEvent.event.fields, email),
      website: "",
    },
  });
  check(registration.code.startsWith("GU-"), "registration gets a unique readable ID");

  const duplicate = await fetch(`${BASE}/api/public/events/${event.slug}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ticketId: publicEvent.event.tickets[0].id,
      answers: answersFor(publicEvent.event.fields, email),
      website: "",
    }),
  });
  check(duplicate.status === 409, "duplicate email registration is blocked");

  const ticket = await request(`/api/public/tickets/${registration.code}`);
  check(ticket.registration.code === registration.code, "ticket page loads by code");
  check(ticket.qrDataUrl?.startsWith("data:image/png"), "ticket includes a QR code");

  const participants = await request(`/api/events/${event.id}/participants`, { token });
  check(participants.total === 1, "participants list shows the registration");
  check(participants.stats.byTicket.some((row) => row.booked === 1), "ticket counters are updated");
  check(participants.stats.remaining === 24, "remaining seats are computed");

  const search = await request(`/api/events/${event.id}/participants?q=${encodeURIComponent(email)}`, { token });
  check(search.total === 1, "participants can be searched by email");

  const csv = await request(`/api/events/${event.id}/participants/export.csv`, { token, raw: true });
  const csvText = await csv.text();
  check(csv.headers.get("content-type").includes("text/csv"), "CSV export has the right content type");
  check(csvText.includes(email) && csvText.includes("T-shirt size"), "CSV export includes answers");

  const fieldnotes = await request("/api/auth/login", {
    method: "POST",
    body: { email: "studio@fieldnotes.co", password: "Password123!" },
  });
  const otherOrgEvent = await fetch(`${BASE}/api/events/${event.id}`, {
    headers: { Authorization: `Bearer ${fieldnotes.token}` },
  });
  check(otherOrgEvent.status === 404, "another organization cannot read the event");
  const otherOrgExport = await fetch(`${BASE}/api/events/${event.id}/participants/export.csv`, {
    headers: { Authorization: `Bearer ${fieldnotes.token}` },
  });
  check(otherOrgExport.status === 404, "another organization cannot export participants");

  const noToken = await fetch(`${BASE}/api/dashboard`);
  check(noToken.status === 401, "dashboard requires authentication");

  await request(`/api/events/${event.id}`, { method: "DELETE", token });
  const deleted = await fetch(`${BASE}/api/events/${event.id}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  check(deleted.status === 404, "event can be deleted");

  console.log(`\n${passed} checks passed.\n`);
}

main().catch((error) => {
  console.error(`\n${error.message}\n`);
  process.exit(1);
});
