import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardList,
  GripVertical,
  LayoutTemplate,
  Palette,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import { buttonClass } from "@/components/ui";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?auto=format&fit=crop&w=1400&q=80";

const FEATURES = [
  {
    icon: LayoutTemplate,
    title: "A page builder that feels like designing",
    copy: "Hero, about, schedule, speakers, sponsors, venue, FAQs and contact. Add, hide and reorder sections without touching code.",
  },
  {
    icon: ClipboardList,
    title: "Registration forms that fit the event",
    copy: "Collect exactly what you need with nine field types, required rules and custom dropdown options. Validation runs on both sides.",
  },
  {
    icon: Ticket,
    title: "Free tickets, real capacity control",
    copy: "Offer general, student or VIP passes. Set seats per category and a registration window — the page closes itself when the room is full.",
  },
  {
    icon: Users,
    title: "Every guest in one clear place",
    copy: "Search, filter and export participants. Each registration keeps its answers, ticket category and a unique ID with a QR ticket.",
  },
];

const STEPS = [
  { number: "01", title: "Create the event", copy: "Details, date, venue and banner. One short form, then the workspace opens." },
  { number: "02", title: "Design the page", copy: "Pick a template, set your colors and arrange the sections in the order that tells the story." },
  { number: "03", title: "Open registration", copy: "Choose the fields you need and the passes you offer. Publish a clean, readable public link." },
  { number: "04", title: "Welcome your people", copy: "Watch registrations arrive, export the list and let every guest keep a QR ticket." },
];

function MiniEventPage() {
  return (
    <div className="relative mx-auto w-full max-w-[30rem]">
      <div className="absolute -inset-8 -z-10 rounded-[2.5rem] bg-gradient-to-br from-primary/10 via-transparent to-amber-100/70 blur-2xl" />

      <div className="animate-fade-up overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_70px_-40px_rgba(20,20,45,0.55)] transition-transform duration-500 hover:-translate-y-1">
        <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
          <div className="flex gap-1.5">
            <span className="size-2 rounded-full bg-border" />
            <span className="size-2 rounded-full bg-border" />
            <span className="size-2 rounded-full bg-border" />
          </div>
          <span className="truncate rounded-full border border-border bg-card px-2.5 py-1 text-[10px] text-muted-foreground">
            gatherus.app/event/signal-summit-2027
          </span>
          <span className="text-[10px] text-muted-foreground">Preview</span>
        </div>
        <div className="relative h-44 overflow-hidden">
          <img src={HERO_IMAGE} alt="Speaker on a conference stage" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/70">
              Northstar Labs presents
            </p>
            <h3 className="mt-1.5 font-serif text-2xl font-semibold leading-tight">Build what’s next.</h3>
            <p className="mt-2 text-[11px] text-white/75">Thu, Mar 18, 2027 · The Foundry, Brooklyn</p>
          </div>
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="text-sm font-semibold">184 / 290</p>
              <p className="text-[11px] text-muted-foreground">seats reserved</p>
            </div>
            <span className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-[11px] font-medium text-primary-foreground">
              Register free
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {["About", "Schedule", "Speakers", "Venue", "FAQs"].map((item) => (
              <span
                key={item}
                className="rounded-full border border-border bg-background px-2.5 py-1 text-[10px] text-muted-foreground"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="animate-fade-up absolute -left-4 bottom-16 hidden w-48 rotate-[-2deg] rounded-xl border border-border bg-card p-3.5 shadow-lg sm:block">
        <div className="flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-full bg-emerald-50 text-emerald-700">
            <Check className="size-3.5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold">New registration</p>
            <p className="text-[10px] text-muted-foreground">Maya F. · General pass</p>
          </div>
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-[64%] rounded-full bg-emerald-500" />
        </div>
        <p className="mt-1.5 text-[9px] text-muted-foreground">184 of 290 seats reserved</p>
      </div>

      <div className="animate-fade-up absolute -right-3 -top-5 hidden w-40 rotate-[2deg] rounded-xl border border-border bg-card p-3.5 shadow-lg sm:block">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold">Page sections</p>
          <GripVertical className="size-3.5 text-muted-foreground" />
        </div>
        <div className="mt-2.5 space-y-1.5">
          {["About", "Schedule", "Speakers"].map((label, index) => (
            <div
              key={label}
              className={`flex items-center justify-between rounded-md px-2 py-1 text-[10px] ${
                index === 1 ? "bg-accent text-foreground" : "text-muted-foreground"
              }`}
            >
              <span>{label}</span>
              <span className="text-[8px]">{index === 1 ? "editing" : "visible"}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TemplateCard({
  kind,
  title,
  description,
}: {
  kind: "editorial" | "modern";
  title: string;
  description: string;
}) {
  const editorial = kind === "editorial";
  return (
    <div className="group overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-[0_20px_50px_-35px_rgba(20,20,45,0.4)]">
      <div className={`p-6 ${editorial ? "bg-[#f7f6f2]" : "bg-[#0f172a]"} text-foreground`}>
        <div className="mx-auto w-full max-w-[17rem] overflow-hidden rounded-lg border border-black/5 bg-white shadow-sm">
          <div className={`h-20 ${editorial ? "bg-[#e8e3d8]" : "bg-[#4f46e5]"} p-3`}>
            <p className={`text-[8px] uppercase tracking-[0.18em] ${editorial ? "text-black/50" : "text-white/60"}`}>
              {editorial ? "Fieldnotes Studio" : "Northstar Labs"}
            </p>
            <p
              className={`mt-1.5 text-base font-semibold leading-tight ${
                editorial ? "font-serif text-black/80" : "text-white"
              }`}
            >
              A day for better work.
            </p>
          </div>
          <div className="space-y-2 p-3">
            <div className="h-1.5 w-2/3 rounded bg-black/10" />
            <div className="h-1.5 w-full rounded bg-black/5" />
            <div className="h-1.5 w-5/6 rounded bg-black/5" />
            <div className="flex gap-1.5 pt-1">
              <span className={`h-5 w-14 rounded ${editorial ? "border border-black/10" : "bg-[#4f46e5]"}`} />
              <span className="h-5 w-10 rounded bg-black/5" />
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        </div>
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors group-hover:border-primary/30 group-hover:text-primary">
          <ArrowRight className="size-4" />
        </span>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
          <Brand />
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-foreground">
              How it works
            </a>
            <a href="#templates" className="transition-colors hover:text-foreground">
              Templates
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className={buttonClass({ variant: "ghost", size: "sm" })}>
              Sign in
            </Link>
            <Link to="/signup" className={buttonClass({ size: "sm" })}>
              Get started
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -left-40 top-10 size-[32rem] rounded-full bg-primary/[0.06] blur-3xl" />
          <div className="pointer-events-none absolute -right-20 top-40 size-96 rounded-full bg-amber-100/50 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-16 pt-14 md:px-8 lg:grid-cols-[1.03fr_0.97fr] lg:gap-10 lg:pb-24 lg:pt-20">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-xs">
                <Sparkles className="size-3.5 text-primary" />
                Free event pages, forms and registrations
              </div>
              <h1 className="mt-6 font-serif text-5xl font-normal leading-[1.02] tracking-tight text-foreground sm:text-6xl xl:text-[4.35rem]">
                Events people
                <br />
                <em className="font-normal italic text-primary">remember.</em>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                GatherUs gives organizers a beautiful public page, a registration form built for the
                event, and a calm place to manage every guest. No code, no payment gateway, no noise.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/signup" className={buttonClass({ size: "lg" })}>
                  Create your event
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  to="/event/signal-summit-2027"
                  className={buttonClass({ variant: "outline", size: "lg" })}
                >
                  View a live event page
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {["Free registrations", "No credit card", "Publish in minutes"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <Check className="size-3.5 text-emerald-600" />
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <MiniEventPage />
          </div>
        </section>

        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-6 text-sm text-muted-foreground md:flex-row md:px-8">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground/80">
              Made for the people who bring people together
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-sm font-medium text-foreground/70">
              <span>Conferences</span>
              <span className="text-border">/</span>
              <span>Workshops</span>
              <span className="text-border">/</span>
              <span>Meetups</span>
              <span className="text-border">/</span>
              <span>Community nights</span>
              <span className="text-border">/</span>
              <span>Student events</span>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-5 py-20 md:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Everything in one place</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight tracking-tight md:text-5xl">
              From the first idea to the last guest.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              The parts of running an event that usually live in five different tools, gathered into
              one thoughtful workspace.
            </p>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="group bg-card p-7 transition-colors hover:bg-muted/30 md:p-8">
                <span className="grid size-10 place-items-center rounded-lg bg-primary/[0.08] text-primary">
                  <feature.icon className="size-5" />
                </span>
                <h3 className="mt-5 text-base font-semibold tracking-tight">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.copy}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-border bg-muted/30">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:px-8 lg:grid-cols-2 lg:py-28">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Landing page builder</p>
              <h2 className="mt-3 font-serif text-4xl leading-tight tracking-tight">
                Your page, without the blank canvas.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Start with a template that already knows how an event page should feel. Edit the
                words, upload your own images, then arrange the story: about, schedule, speakers,
                sponsors, venue, FAQs and contact.
              </p>
              <ul className="mt-7 space-y-3 text-sm">
                {[
                  "Add, remove, hide and reorder sections",
                  "Two templates with your colors and type",
                  "Live preview before you publish",
                  "A readable public link, ready to share",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                      <Check className="size-3" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link to="/signup" className={buttonClass({ variant: "outline", className: "mt-8" })}>
                Try the builder
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 shadow-soft sm:p-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Palette className="size-4 text-primary" />
                  Page editor
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                  Live preview
                </span>
              </div>
              <div className="mt-4 grid grid-cols-[1fr_1.25fr] gap-4">
                <div className="space-y-1.5">
                  {["Hero", "About", "Schedule", "Speakers", "Sponsors", "Venue", "FAQs"].map((label, index) => (
                    <div
                      key={label}
                      className={`flex items-center justify-between rounded-md border px-2.5 py-2 text-xs ${
                        index === 0
                          ? "border-primary/20 bg-primary/[0.06] text-primary"
                          : "border-transparent text-muted-foreground"
                      }`}
                    >
                      <span>{label}</span>
                      <GripVertical className="size-3.5 opacity-60" />
                    </div>
                  ))}
                  <div className="mt-2 flex items-center gap-1.5 rounded-md border border-dashed border-border px-2.5 py-1.5 text-[11px] text-muted-foreground">
                    + Add section
                  </div>
                </div>
                <div className="overflow-hidden rounded-lg border border-border">
                  <div className="h-24 bg-[#e8e3d8] p-3">
                    <div className="h-1.5 w-12 rounded bg-black/20" />
                    <div className="mt-2 h-3 w-32 rounded bg-black/30" />
                    <div className="mt-1.5 h-2 w-24 rounded bg-black/15" />
                  </div>
                  <div className="space-y-2 p-3">
                    <div className="flex gap-1">
                      {["#4f46e5", "#191a23", "#eef2ff"].map((color) => (
                        <span key={color} className="size-4 rounded-full border border-border" style={{ background: color }} />
                      ))}
                    </div>
                    <div className="h-1.5 w-full rounded bg-black/10" />
                    <div className="h-1.5 w-4/5 rounded bg-black/10" />
                    <div className="h-1.5 w-2/3 rounded bg-black/10" />
                    <div className="mt-2 flex gap-1">
                      <div className="h-6 w-14 rounded bg-[#4f46e5]" />
                      <div className="h-6 w-10 rounded border border-black/10" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 md:px-8 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="order-2 rounded-xl border border-border bg-card p-5 shadow-soft lg:order-1">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-sm font-semibold">Registration form</span>
                <span className="text-xs text-muted-foreground">6 fields · 3 required</span>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="space-y-3">
                  {["Full name", "Email address", "Phone number", "College / university"].map((label) => (
                    <div key={label}>
                      <div className="text-[11px] font-medium">{label}</div>
                      <div className="mt-1 h-8 rounded-md border border-input bg-background px-2.5 text-[11px] leading-8 text-muted-foreground/60">
                        Your answer
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-3">
                  <div>
                    <div className="text-[11px] font-medium">Year of study</div>
                    <div className="mt-1 flex h-8 items-center justify-between rounded-md border border-input bg-background px-2.5 text-[11px] text-muted-foreground/60">
                      Select
                      <span className="text-[9px]">▾</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium">How did you hear about us?</div>
                    <div className="mt-1 space-y-1.5">
                      {["A friend", "Social media", "Newsletter"].map((option, index) => (
                        <div key={option} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span
                            className={`grid size-3 place-items-center rounded-full border ${
                              index === 0 ? "border-primary" : "border-border"
                            }`}
                          >
                            {index === 0 ? <span className="size-1.5 rounded-full bg-primary" /> : null}
                          </span>
                          {option}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-md border border-dashed border-border p-2 text-[10px] text-muted-foreground">
                    Required fields are validated twice: in the browser and on the server.
                  </div>
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Registration forms</p>
              <h2 className="mt-3 font-serif text-4xl leading-tight tracking-tight">
                Ask only what you need.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Build the form around your audience. Choose from short and long text, email, phone,
                number, dropdown, radio, checkbox and date fields — then mark what matters.
              </p>
              <div className="mt-7 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-card p-4">
                  <ShieldCheck className="size-4 text-primary" />
                  <p className="mt-2 text-sm font-medium">Validated on both sides</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Required rules, email and phone formats checked before anything is saved.
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <Ticket className="size-4 text-primary" />
                  <p className="mt-2 text-sm font-medium">Ticket-aware capacity</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Each pass has its own seat count, and the event has a hard cap.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="templates" className="border-y border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 lg:py-28">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div className="max-w-xl">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">Two ways to begin</p>
                <h2 className="mt-3 font-serif text-4xl leading-tight tracking-tight">
                  A template with a point of view.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                Every page starts considered. Choose the editorial look for conferences and
                community events, or the modern look for workshops and product gatherings.
              </p>
            </div>
            <div className="mt-10 grid gap-5 md:grid-cols-2">
              <TemplateCard
                kind="editorial"
                title="Editorial"
                description="Serif headlines, quiet rules and generous space."
              />
              <TemplateCard
                kind="modern"
                title="Modern"
                description="Bold color, rounded cards and a confident hero."
              />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-6xl px-5 py-20 md:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">How it works</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight tracking-tight">
              Four steps between idea and room.
            </h2>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <div key={step.number} className="bg-card p-6">
                <span className="font-mono text-xs text-primary">{step.number}</span>
                <h3 className="mt-5 text-base font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.copy}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-5 pb-20 md:px-8 lg:pb-28">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl bg-[#191a23] px-6 py-14 text-white sm:px-12 lg:px-16 lg:py-20">
            <div className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-primary/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-10 size-72 rounded-full bg-amber-500/10 blur-3xl" />
            <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-white/50">
                  Your next event starts here
                </p>
                <h2 className="mt-3 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
                  Make the room feel full
                  <br className="hidden sm:block" /> before it opens.
                </h2>
                <p className="mt-4 max-w-lg text-base leading-relaxed text-white/65">
                  Set up your organization, publish a page and collect your first registration in an
                  afternoon. All registrations are free.
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Link
                  to="/signup"
                  className={buttonClass({ size: "lg", className: "bg-white text-[#191a23] hover:bg-white/90" })}
                >
                  Create your workspace
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  to="/login"
                  className={buttonClass({
                    size: "lg",
                    variant: "ghost",
                    className: "text-white hover:bg-white/10 hover:text-white",
                  })}
                >
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-5 py-10 md:flex-row md:items-center md:px-8">
          <div>
            <Brand />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
              An event platform for organizers who care how the whole thing feels.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#templates" className="hover:text-foreground">
              Templates
            </a>
            <Link to="/login" className="hover:text-foreground">
              Organizer sign in
            </Link>
            <Link to="/admin/login" className="hover:text-foreground">
              Admin
            </Link>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 border-t border-border px-5 py-5 text-xs text-muted-foreground sm:flex-row md:px-8">
          <span>© {new Date().getFullYear()} GatherUs. Built for free events.</span>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="size-3.5" />
            Every seat accounted for.
          </span>
        </div>
      </footer>
    </div>
  );
}
