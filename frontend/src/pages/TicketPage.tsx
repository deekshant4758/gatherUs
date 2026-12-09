import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Download,
  Mail,
  MapPin,
  Printer,
  Ticket as TicketIcon,
  User,
} from "lucide-react";
import { api, ApiError, assetUrl } from "@/lib/api";
import type { TicketLookup } from "@/lib/types";
import { formatDateRange, formatDateTime, formatTimeRange } from "@/lib/format";
import { Brand } from "@/components/Brand";
import { buttonClass, Spinner } from "@/components/ui";

function answerText(value: unknown): string {
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

function icsDate(value: string): string {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeIcs(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function downloadCalendar(data: TicketLookup) {
  const start = icsDate(data.event.startsAt);
  const end = icsDate(data.event.endsAt);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GatherUs//Event Ticket//EN",
    "BEGIN:VEVENT",
    `UID:${data.registration.code}@gatherus`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcs(data.event.name)}`,
    `LOCATION:${escapeIcs(data.event.format === "ONLINE" ? "Online" : data.event.venue)}`,
    `DESCRIPTION:${escapeIcs(
      `Your registration (${data.registration.code}) for ${data.event.name}. Ticket: ${data.ticket.name}.`,
    )}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${data.event.slug}-ticket.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

export default function TicketPage() {
  const { code } = useParams();
  const [searchParams] = useSearchParams();
  const isNew = searchParams.get("new") === "1";
  const emailSent = searchParams.get("email") === "1";
  const [data, setData] = useState<TicketLookup | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (!code) return;
    let cancelled = false;
    api<TicketLookup>(`/api/public/tickets/${code}`, { auth: "none" })
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "This ticket could not be found.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  useEffect(() => {
    if (!data) return;
    const previous = document.title;
    document.title = `Your ticket · ${data.event.name}`;
    return () => {
      document.title = previous;
    };
  }, [data]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Spinner className="size-6" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-5 text-center">
        <Brand />
        <TicketIcon className="mt-10 size-8 text-muted-foreground" />
        <h1 className="mt-4 font-serif text-3xl tracking-tight">Ticket not found</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          {error || "Check the link from your confirmation email, or contact the organizer."}
        </p>
        <Link to="/" className={buttonClass({ className: "mt-6" })}>
          Back to GatherUs
        </Link>
      </div>
    );
  }

  const filledFields = data.fields.filter((field) => {
    const value = data.registration.answers?.[field.id];
    return value !== undefined && value !== null && value !== "" && !(Array.isArray(value) && value.length === 0);
  });

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-5">
          <Brand />
          <button
            type="button"
            onClick={() => window.print()}
            className={buttonClass({ variant: "ghost", size: "sm" })}
          >
            <Printer className="size-3.5" />
            Print
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
        {isNew ? (
          <div className="animate-fade-up mb-6 flex flex-col items-center text-center">
            <span className="grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-6" />
            </span>
            <h1 className="mt-4 font-serif text-3xl tracking-tight sm:text-4xl">You’re registered.</h1>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {emailSent ? (
                <>
                  Your seat is confirmed and a copy is on its way to {data.registration.email}. Keep this
                  page — it’s your ticket.
                </>
              ) : (
                <>
                  Your seat is confirmed. Save or print this page — it’s your ticket, and it’s the only
                  copy you’ll need at the door.
                </>
              )}
            </p>
          </div>
        ) : (
          <div className="mb-6">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">Your ticket</p>
            <h1 className="mt-2 font-serif text-3xl tracking-tight sm:text-4xl">{data.event.name}</h1>
          </div>
        )}

        <div className="animate-fade-up overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          <div className="relative h-32 overflow-hidden sm:h-40">
            {data.event.bannerUrl ? (
              <img src={assetUrl(data.event.bannerUrl)} alt="" className="size-full object-cover" />
            ) : (
              <div className="size-full bg-gradient-to-br from-primary/25 via-primary/10 to-amber-100" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-black/10" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-white/60">Presented by {data.org.name}</p>
                <h2 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">{data.event.name}</h2>
              </div>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">{data.ticket.name}</span>
            </div>
          </div>

          <div className="grid gap-6 p-5 sm:grid-cols-[1.2fr_0.8fr] sm:p-7">
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <CalendarDays className="mt-0.5 size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Date & time</p>
                    <p className="text-sm font-medium">{formatDateRange(data.event.startsAt, data.event.endsAt)}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatTimeRange(data.event.startsAt, data.event.endsAt)} UTC
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Where</p>
                    <p className="text-sm font-medium">
                      {data.event.format === "ONLINE" ? "Online event" : data.event.venue || "Venue to be announced"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <User className="mt-0.5 size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Registered to</p>
                    <p className="text-sm font-medium">{data.registration.name}</p>
                    <p className="text-xs text-muted-foreground">{data.registration.email}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 size-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Registered</p>
                    <p className="text-sm font-medium">{formatDateTime(data.registration.createdAt)}</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-dashed border-border pt-4">
                <p className="text-xs text-muted-foreground">Registration ID</p>
                <p className="mt-0.5 font-mono text-lg font-semibold tracking-wider">{data.registration.code}</p>
              </div>

              {filledFields.length > 0 ? (
                <div className="border-t border-border pt-4">
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    Your registration
                  </p>
                  <dl className="mt-2 space-y-1.5">
                    {filledFields.map((field) => (
                      <div key={field.id} className="flex justify-between gap-4 text-sm">
                        <dt className="text-muted-foreground">{field.label}</dt>
                        <dd className="max-w-[60%] break-words text-right font-medium">
                          {answerText(data.registration.answers?.[field.id])}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-background p-5">
              {data.qrDataUrl ? (
                <img src={data.qrDataUrl} alt="Ticket QR code" className="size-40 rounded-lg" />
              ) : (
                <div className="grid size-40 place-items-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
                  QR unavailable
                </div>
              )}
              <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                Show this code at the door.
                <br />
                <span className="font-mono">{data.registration.code}</span>
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                <Check className="size-3" />
                Registration confirmed
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadCalendar(data)}
                className={buttonClass({ variant: "outline", size: "sm" })}
              >
                <CalendarPlus className="size-3.5" />
                Add to calendar
              </button>
              <Link to={`/event/${data.event.slug}`} className={buttonClass({ variant: "outline", size: "sm" })}>
                <ArrowLeft className="size-3.5" />
                Event page
              </Link>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className={buttonClass({ variant: "ghost", size: "sm" })}
            >
              <Download className="size-3.5" />
              Save / print
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Questions about your registration? Contact the organizer
          {data.event.format === "ONLINE" ? "" : data.event.venue ? ` · ${data.event.venue}` : ""}.
        </p>
      </main>

      <footer className="border-t border-border bg-background">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-2 px-5 py-6 text-xs text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} GatherUs</span>
          <span>Tickets, registrations and a little less chaos.</span>
        </div>
      </footer>
    </div>
  );
}
