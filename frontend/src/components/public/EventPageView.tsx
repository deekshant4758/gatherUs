import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Clock,
  Globe2,
  Mail,
  MapPin,
  Phone,
  PlayCircle,
  Ticket as TicketIcon,
  X,
} from "lucide-react";
import type { PageSection, PublicEvent, RegistrationState } from "@/lib/types";
import { assetUrl } from "@/lib/api";
import { sectionHasContent, SECTION_LABELS } from "@/lib/sections";
import { formatDateRange, formatTimeRange, initials } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Alert } from "@/components/ui";
import { RegistrationForm } from "./RegistrationForm";

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function items(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? (value.filter((item) => item && typeof item === "object") as Record<string, unknown>[]) : [];
}

function tint(hex: string, percent: number): string {
  return `color-mix(in oklab, ${hex} ${percent}%, white)`;
}

function sectionId(type: PageSection["type"]): string {
  return type.toLowerCase();
}

function SectionTitle({
  eyebrow,
  title,
  description,
  centered = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  centered?: boolean;
}) {
  return (
    <div className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-60">{eyebrow}</p>
      <h2 className="event-heading mt-3 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{title}</h2>
      {description ? <p className="mt-3 text-base leading-relaxed opacity-70">{description}</p> : null}
    </div>
  );
}

function PageSectionBlock({ section, event }: { section: PageSection; event: PublicEvent }) {
  const content = section.content ?? {};
  const title = section.title || SECTION_LABELS[section.type];
  const theme = event.theme;
  const soft = { backgroundColor: tint(theme.accent, 38) };
  const modern = theme.template === "modern";

  if (!sectionHasContent(section)) return null;

  if (section.type === "ABOUT") {
    const highlights = (Array.isArray(content.highlights) ? content.highlights : []).filter(Boolean);
    return (
      <section id="about" className="scroll-mt-20 border-b border-black/[0.07]" style={soft}>
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-2 md:gap-16 md:px-8 md:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-55">About</p>
            <h2 className="event-heading mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
              {title}
            </h2>
          </div>
          <div>
            <p className="whitespace-pre-line text-base leading-relaxed opacity-80">{text(content.body)}</p>
            {highlights.length > 0 ? (
              <div className="mt-8 grid gap-4 border-t border-black/10 pt-5 sm:grid-cols-3">
                {highlights.map((highlight, index) => (
                  <p key={`${highlight}-${index}`} className="text-sm font-semibold leading-snug">
                    {String(highlight)}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "SCHEDULE") {
    const rows = items(content.items).filter((item) => text(item.title) || text(item.time));
    return (
      <section id="schedule" className="scroll-mt-20 border-b border-black/[0.07]">
        <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
          <SectionTitle eyebrow="Program" title={title} />
          <div className={cn("mt-8", modern ? "grid gap-3" : "border-t border-black/10")}>
            {rows.map((row, index) => (
              <div
                key={index}
                className={cn(
                  "grid gap-2 py-5 sm:grid-cols-[8rem_1fr] sm:gap-8",
                  modern
                    ? "rounded-xl border border-black/[0.08] bg-card px-5"
                    : "border-b border-black/10",
                )}
              >
                <p className="text-sm font-semibold opacity-55">{text(row.time)}</p>
                <div>
                  <p className="text-lg font-medium">{text(row.title)}</p>
                  {text(row.description) ? (
                    <p className="mt-1 text-sm leading-relaxed opacity-65">{text(row.description)}</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "SPEAKERS") {
    const people = items(content.items).filter((item) => text(item.name));
    return (
      <section id="speakers" className="scroll-mt-20 border-b border-black/[0.07]" style={soft}>
        <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
          <SectionTitle eyebrow="The voices" title={title} />
          <div className="mt-8 grid gap-6 border-t border-black/10 pt-7 md:grid-cols-3 md:gap-10">
            {people.map((person, index) => (
              <div key={`${text(person.name)}-${index}`} className={cn(modern && "rounded-xl bg-card p-5 shadow-xs")}>
                <span
                  className="grid size-11 place-items-center rounded-full text-sm font-semibold"
                  style={{ backgroundColor: tint(theme.primary, 12), color: theme.primary }}
                >
                  {initials(text(person.name))}
                </span>
                <h3 className="mt-4 text-xl font-semibold">{text(person.name)}</h3>
                <p className="mt-1 text-sm opacity-65">{text(person.role)}</p>
                {text(person.bio) ? (
                  <p className="mt-3 text-sm leading-relaxed opacity-75">{text(person.bio)}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "SPONSORS") {
    const sponsors = items(content.items).filter((item) => text(item.name));
    return (
      <section id="sponsors" className="scroll-mt-20 border-b border-black/[0.07]">
        <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-55">With thanks to</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {sponsors.map((sponsor, index) => {
              const url = text(sponsor.url);
              const label = (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-card px-4 py-2 text-sm font-medium">
                  {text(sponsor.name)}
                  {url ? <ArrowUpRight className="size-3.5 opacity-50" /> : null}
                </span>
              );
              return url ? (
                <a key={index} href={url} target="_blank" rel="noreferrer" className="hover:opacity-80">
                  {label}
                </a>
              ) : (
                <span key={index}>{label}</span>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "VENUE") {
    return (
      <section id="venue" className="scroll-mt-20 border-b border-black/[0.07]" style={soft}>
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-16 md:grid-cols-2 md:gap-16 md:px-8 md:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-55">Venue</p>
            <h2 className="event-heading mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
            <p className="mt-4 text-lg font-medium">{text(content.address) || event.venue}</p>
            {text(content.address) ? (
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(text(content.address))}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4 opacity-70 hover:opacity-100"
              >
                Open in Maps
                <ArrowUpRight className="size-3.5" />
              </a>
            ) : null}
          </div>
          <div className="border-black/10 md:border-l md:pl-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-55">Arrival</p>
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed opacity-75">
              {text(content.details) || "Doors open before the start time. Bring your ticket for check-in."}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "FAQ") {
    const faqs = items(content.items).filter((item) => text(item.question));
    return (
      <section id="faq" className="scroll-mt-20 border-b border-black/[0.07]">
        <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
          <SectionTitle eyebrow="Good to know" title={title} />
          <div className="mt-8 border-t border-black/10">
            {faqs.map((faq, index) => (
              <details key={index} className="group border-b border-black/10" open={index === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-base font-medium">
                  {text(faq.question)}
                  <ChevronDown className="size-4 shrink-0 opacity-50 transition-transform group-open:rotate-180" />
                </summary>
                <p className="max-w-3xl pb-5 text-sm leading-relaxed opacity-70">{text(faq.answer)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (section.type === "CONTACT") {
    return (
      <section id="contact" className="scroll-mt-20 border-b border-black/[0.07]" style={soft}>
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-[1fr_1.1fr] md:px-8 md:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-55">Contact</p>
            <h2 className="event-heading mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
            <p className="mt-4 max-w-md whitespace-pre-line text-base leading-relaxed opacity-75">
              {text(content.note) || `Questions about ${event.name}? Reach out to the organizer.`}
            </p>
          </div>
          <div className="flex flex-col gap-3 self-center">
            {text(content.email) || event.contactEmail ? (
              <a
                href={`mailto:${text(content.email) || event.contactEmail}`}
                className="flex items-center gap-3 rounded-xl border border-black/10 bg-card p-4 text-sm transition-transform hover:-translate-y-0.5"
              >
                <span className="grid size-9 place-items-center rounded-lg" style={{ backgroundColor: tint(theme.primary, 12), color: theme.primary }}>
                  <Mail className="size-4" />
                </span>
                <span>
                  <span className="block text-xs opacity-55">Email</span>
                  <span className="font-medium">{text(content.email) || event.contactEmail}</span>
                </span>
              </a>
            ) : null}
            {text(content.phone) || event.contactPhone ? (
              <a
                href={`tel:${text(content.phone) || event.contactPhone}`}
                className="flex items-center gap-3 rounded-xl border border-black/10 bg-card p-4 text-sm transition-transform hover:-translate-y-0.5"
              >
                <span className="grid size-9 place-items-center rounded-lg" style={{ backgroundColor: tint(theme.primary, 12), color: theme.primary }}>
                  <Phone className="size-4" />
                </span>
                <span>
                  <span className="block text-xs opacity-55">Phone</span>
                  <span className="font-medium">{text(content.phone) || event.contactPhone}</span>
                </span>
              </a>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  return null;
}

function ClosedRegistration({ event, registration }: { event: PublicEvent; registration: RegistrationState }) {
  return (
    <section id="register" className="scroll-mt-20 border-b border-black/[0.07]">
      <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-20">
        <div className="rounded-2xl border border-black/10 bg-card p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-55">Registration</p>
              <h2 className="event-heading mt-3 text-3xl font-semibold tracking-tight">Registration is closed</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed opacity-70">{registration.reason}</p>
              {(text(event.contactEmail)) ? (
                <a
                  href={`mailto:${event.contactEmail}`}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4"
                >
                  <Mail className="size-4" />
                  Contact the organizer
                </a>
              ) : null}
            </div>
            <div className="w-full shrink-0 rounded-xl border border-black/10 bg-background p-4 sm:w-64">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] opacity-50">Tickets</p>
              <div className="mt-3 flex flex-col gap-2">
                {event.tickets.map((ticket) => (
                  <div key={ticket.id} className="flex items-center justify-between gap-3 text-sm">
                    <span>{ticket.name}</span>
                    <span className="text-xs opacity-60">
                      {ticket.remaining > 0 ? `${ticket.remaining} left` : "Sold out"}
                    </span>
                  </div>
                ))}
                {event.tickets.length === 0 ? <p className="text-xs opacity-60">Ticket details coming soon.</p> : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function RegistrationDialog({
  event,
  registration,
  preview,
  onClose,
}: {
  event: PublicEvent;
  registration: RegistrationState;
  preview: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-6"
      onMouseDown={(mouseEvent) => {
        if (mouseEvent.target === mouseEvent.currentTarget) onClose();
      }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-dialog-title"
        className="animate-fade-in flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Registration</p>
            <h2 id="register-dialog-title" className="mt-1 text-xl font-semibold tracking-tight">
              Reserve your seat
            </h2>
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {event.name} · {formatDateRange(event.startsAt, event.endsAt)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close registration"
            onClick={onClose}
            className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          <RegistrationForm event={event} registration={registration} preview={preview} />
        </div>
      </div>
    </div>
  );
}

export function EventPageView({
  event,
  registration,
  preview = false,
}: {
  event: PublicEvent;
  registration: RegistrationState;
  preview?: boolean;
}) {
  const [registerOpen, setRegisterOpen] = useState(false);
  const theme = event.theme;
  const hero = event.sections.find((section) => section.type === "HERO" && section.isVisible);
  const heroContent = hero?.content ?? {};
  const headline = text(heroContent.headline) || event.name;
  const description = text(heroContent.description) || event.description;
  const eyebrow = text(heroContent.eyebrow) || `${event.organizerName} presents`;
  const sections = event.sections.filter(
    (section) => section.isVisible && section.type !== "HERO" && sectionHasContent(section),
  );
  const hasBanner = Boolean(event.bannerUrl);
  const headingFont = theme.font === "editorial" ? "var(--font-serif)" : "var(--font-sans)";

  const style = {
    "--event-primary": theme.primary,
    "--event-accent": theme.accent,
    "--event-heading": headingFont,
  } as CSSProperties;

  const navItems = sections.map((section) => ({
    id: sectionId(section.type),
    label: SECTION_LABELS[section.type],
  }));

  return (
    <div className="event-page min-h-screen" style={style}>
      <header className="sticky top-0 z-40 border-b border-black/[0.07] bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
          <a href="#top" className="flex min-w-0 items-center gap-2.5">
            {event.logoUrl ? (
              <img src={assetUrl(event.logoUrl)} alt="" className="size-8 rounded-lg object-cover" />
            ) : (
              <span
                className="grid size-8 shrink-0 place-items-center rounded-lg text-white"
                style={{ backgroundColor: theme.primary }}
              >
                <TicketIcon className="size-4" />
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold leading-tight">{event.name}</span>
              <span className="block truncate text-[11px] opacity-55">{event.org.name}</span>
            </span>
          </a>

          <nav className="hidden items-center gap-6 text-sm lg:flex" style={{ opacity: 0.72 }}>
            {navItems.map((item) => (
              <a key={item.id} href={`#${item.id}`} className="transition-opacity hover:opacity-100">
                {item.label.replace(" the event", "").replace(" details", "").replace(" & guests", "")}
              </a>
            ))}
          </nav>

          {registration.open || preview ? (
            <button
              type="button"
              onClick={() => setRegisterOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
              style={{ backgroundColor: theme.primary }}
            >
              Register free
              <ArrowUpRight className="size-3.5" />
            </button>
          ) : (
            <span className="text-sm font-medium opacity-60">Registration closed</span>
          )}
        </div>
      </header>

      <main>
        <section id="top" className="scroll-mt-20">
          {hasBanner ? (
            <div className="relative h-[26rem] w-full overflow-hidden sm:h-[32rem]">
              <img src={assetUrl(event.bannerUrl)} alt="" className="size-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />
              <div className="absolute inset-x-0 bottom-0">
                <div className="mx-auto max-w-6xl px-5 pb-10 text-white md:px-8 md:pb-14">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/65">{eyebrow}</p>
                  <h1 className="event-heading mt-3 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
                    {headline}
                  </h1>
                  {description ? (
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/75">{description}</p>
                  ) : null}
                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-4" />
                      {formatDateRange(event.startsAt, event.endsAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="size-4" />
                      {formatTimeRange(event.startsAt, event.endsAt)} UTC
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      {event.format === "ONLINE" ? <Globe2 className="size-4" /> : <MapPin className="size-4" />}
                      {event.format === "ONLINE" ? "Online event" : event.venue || "Venue to be announced"}
                    </span>
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {registration.open || preview ? (
                      <button
                        type="button"
                        onClick={() => setRegisterOpen(true)}
                        className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
                      >
                        Reserve your free seat
                        <ArrowUpRight className="size-4" />
                      </button>
                    ) : (
                      <a
                        href="#register"
                        className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
                      >
                        Registration details
                        <ArrowUpRight className="size-4" />
                      </a>
                    )}
                    <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white/85 backdrop-blur">
                      {registration.open
                        ? `Free entry · ${registration.remaining} spots left`
                        : registration.reason}
                    </span>
                    {event.promoVideoUrl ? (
                      <a
                        href={event.promoVideoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80 hover:text-white"
                      >
                        <PlayCircle className="size-4" />
                        Watch the film
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="border-b border-black/[0.07]"
              style={{
                background: `linear-gradient(135deg, ${tint(theme.primary, 16)}, ${tint(theme.accent, 55)})`,
              }}
            >
              <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-60">{eyebrow}</p>
                <h1 className="event-heading mt-4 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
                  {headline}
                </h1>
                {description ? (
                  <p className="mt-5 max-w-2xl text-base leading-relaxed opacity-75 sm:text-lg">{description}</p>
                ) : null}
                <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm opacity-75">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-4" />
                    {formatDateRange(event.startsAt, event.endsAt)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-4" />
                    {formatTimeRange(event.startsAt, event.endsAt)} UTC
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    {event.format === "ONLINE" ? <Globe2 className="size-4" /> : <MapPin className="size-4" />}
                    {event.format === "ONLINE" ? "Online event" : event.venue || "Venue to be announced"}
                  </span>
                </div>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {registration.open || preview ? (
                    <button
                      type="button"
                      onClick={() => setRegisterOpen(true)}
                      className="inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                      style={{ backgroundColor: theme.primary }}
                    >
                      Reserve your free seat
                      <ArrowUpRight className="size-4" />
                    </button>
                  ) : (
                    <a
                      href="#register"
                      className="inline-flex h-11 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
                      style={{ backgroundColor: theme.primary }}
                    >
                      Registration details
                      <ArrowUpRight className="size-4" />
                    </a>
                  )}
                  <span
                    className="rounded-full border px-3 py-1.5 text-xs font-medium"
                    style={{
                      borderColor: `color-mix(in oklab, ${theme.primary} 25%, white)`,
                      backgroundColor: tint(theme.accent, 55),
                      color: theme.primary,
                    }}
                  >
                    {registration.open
                      ? `Free entry · ${registration.remaining} spots left`
                      : registration.reason}
                  </span>
                  {event.promoVideoUrl ? (
                    <a
                      href={event.promoVideoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4 opacity-70 hover:opacity-100"
                    >
                      <PlayCircle className="size-4" />
                      Watch the film
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </section>

        {sections.map((section) => (
          <PageSectionBlock key={section.id} section={section} event={event} />
        ))}

        {registration.open || preview ? (
          <section
            id="register"
            className="scroll-mt-20 border-b border-black/[0.07]"
            style={{ backgroundColor: tint(theme.accent, 22) }}
          >
            <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-7 px-5 py-14 md:flex-row md:items-center md:px-8 md:py-16">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] opacity-55">Registration</p>
                <h2 className="event-heading mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Reserve your seat.
                </h2>
                <p className="mt-3 max-w-xl text-base leading-relaxed opacity-70">
                  Free entry. Choose a pass, tell the organizer a little about yourself and we’ll send
                  everything you need.
                </p>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm opacity-75">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-4 opacity-60" />
                    {formatDateRange(event.startsAt, event.endsAt)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    {event.format === "ONLINE" ? (
                      <Globe2 className="size-4 opacity-60" />
                    ) : (
                      <MapPin className="size-4 opacity-60" />
                    )}
                    {event.format === "ONLINE" ? "Online event" : event.venue || "Venue to be announced"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <TicketIcon className="size-4 opacity-60" />
                    {registration.remaining > 0
                      ? `${registration.remaining} of ${registration.capacity} seats remaining`
                      : "All seats are taken"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRegisterOpen(true)}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
                style={{ backgroundColor: theme.primary }}
              >
                {preview ? "Preview registration" : "Reserve your free seat"}
                <ArrowUpRight className="size-4" />
              </button>
            </div>
          </section>
        ) : (
          <ClosedRegistration event={event} registration={registration} />
        )}
      </main>

      <footer className="bg-card">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-5 py-10 md:flex-row md:items-center md:px-8">
          <div>
            <p className="text-sm font-semibold">{event.name}</p>
            <p className="mt-1 text-xs opacity-55">
              Presented by {event.organizerName}
              {event.venue ? ` · ${event.venue}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs opacity-60">
            {event.contactEmail ? (
              <a href={`mailto:${event.contactEmail}`} className="hover:opacity-100">
                {event.contactEmail}
              </a>
            ) : null}
            <span>Powered by GatherUs</span>
          </div>
        </div>
      </footer>

      {registerOpen ? (
        <RegistrationDialog
          event={event}
          registration={registration}
          preview={preview}
          onClose={() => setRegisterOpen(false)}
        />
      ) : null}
    </div>
  );
}
