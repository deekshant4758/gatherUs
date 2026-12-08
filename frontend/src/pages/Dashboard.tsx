import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Clock3,
  ExternalLink,
  MapPin,
  Users,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api, ApiError, assetUrl } from "@/lib/api";
import type { DashboardData } from "@/lib/types";
import {
  formatDate,
  formatDateRange,
  formatTimeRange,
  relativeTime,
} from "@/lib/format";
import { PageContainer, eventStatusBadge } from "@/components/dashboard/common";
import { EmptyState, LoadingBlock, buttonClass as uiButtonClass } from "@/components/ui";

function EventCard({ event }: { event: DashboardData["upcoming"][number] }) {
  const percent =
    event.capacity > 0 ? Math.min(100, Math.round((event.registrationCount / event.capacity) * 100)) : 0;
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Link to={`/dashboard/events/${event.id}`} className="group block">
        <div className="relative h-48 overflow-hidden bg-muted sm:h-56">
          {event.bannerUrl ? (
            <img
              src={assetUrl(event.bannerUrl)}
              alt=""
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="size-full bg-gradient-to-br from-primary/20 via-primary/5 to-amber-100" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
            <div className="flex items-center gap-2">
              {eventStatusBadge(event)}
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                {event.category}
              </span>
            </div>
            <h3 className="mt-2 font-serif text-2xl font-semibold tracking-tight sm:text-3xl">{event.name}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" />
                {formatDateRange(event.startsAt, event.endsAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5" />
                {event.format === "ONLINE" ? "Online" : event.venue || "Venue to be announced"}
              </span>
            </p>
          </div>
        </div>
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-7">
          <div>
            <p className="text-lg font-semibold">{event.registrationCount}</p>
            <p className="text-xs text-muted-foreground">registrations</p>
          </div>
          <div>
            <p className="text-lg font-semibold">{event.remaining}</p>
            <p className="text-xs text-muted-foreground">spots left</p>
          </div>
          <div className="hidden min-w-36 flex-1 sm:block">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{percent}% full</span>
              <span>{event.capacity} seats</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${Math.max(2, percent)}%` }}
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/dashboard/events/${event.id}/participants`} className={uiButtonClass({ variant: "outline", size: "sm" })}>
            <Users className="size-3.5" />
            Participants
          </Link>
          <Link to={`/dashboard/events/${event.id}`} className={uiButtonClass({ size: "sm" })}>
            Manage
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { organization } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api<DashboardData>("/api/dashboard")
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "Could not load your dashboard.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const featured = data?.upcoming[0];
  const otherUpcoming = data?.upcoming.slice(1) ?? [];

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-5 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {organization?.name ?? "Organizer workspace"}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Your events, in motion</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Everything you need to fill the room, in one calm place.
          </p>
        </div>
        <Link to="/dashboard/events/new" className={uiButtonClass({ size: "md" })}>
          <CalendarPlus className="size-4" />
          New event
        </Link>
      </div>

      {error ? (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
      ) : null}

      {loading ? (
        <LoadingBlock label="Gathering your events…" />
      ) : data ? (
        <>
          <div className="grid gap-8 border-b border-border py-7 sm:grid-cols-3">
            <div>
              <p className="text-3xl font-semibold tracking-tight">{data.stats.totalEvents}</p>
              <p className="mt-1 text-sm font-medium">Events</p>
              <p className="text-sm text-muted-foreground">Total created</p>
            </div>
            <div>
              <p className="text-3xl font-semibold tracking-tight">{data.stats.activeEvents}</p>
              <p className="mt-1 text-sm font-medium">Active now</p>
              <p className="text-sm text-muted-foreground">Published and not yet finished</p>
            </div>
            <div>
              <p className="text-3xl font-semibold tracking-tight">{data.stats.totalRegistrations}</p>
              <p className="mt-1 text-sm font-medium">Registrations</p>
              <p className="text-sm text-muted-foreground">Across all events</p>
            </div>
          </div>

          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h2 className="text-lg font-semibold">Up next</h2>
              <Link to="/dashboard/events" className="text-sm font-medium text-primary hover:underline">
                All events
              </Link>
            </div>
            {featured ? (
              <EventCard event={featured} />
            ) : (
              <div className="rounded-xl border border-border bg-card">
                <EmptyState
                  icon={CalendarDays}
                  title="No upcoming events yet"
                  description="Create your first event, design the page and open registration. You can save it as a draft while it comes together."
                  action={
                    <Link to="/dashboard/events/new" className={uiButtonClass({ size: "sm" })}>
                      <CalendarPlus className="size-4" />
                      Create an event
                    </Link>
                  }
                />
              </div>
            )}

            {otherUpcoming.length > 0 ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {otherUpcoming.map((event) => (
                  <Link
                    key={event.id}
                    to={`/dashboard/events/${event.id}`}
                    className="group rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{event.name}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock3 className="size-3.5" />
                          {formatDate(event.startsAt)} · {formatTimeRange(event.startsAt, event.endsAt)}
                        </p>
                      </div>
                      {eventStatusBadge(event)}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{event.registrationCount} registered</span>
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : null}
          </section>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1.65fr_1fr]">
            <section className="min-w-0">
              <div className="mb-3 flex items-center justify-between gap-4">
                <h2 className="text-lg font-semibold">All events</h2>
                <Link to="/dashboard/events" className="text-sm font-medium text-primary hover:underline">
                  View all
                </Link>
              </div>
              {data.events.length === 0 ? (
                <div className="rounded-xl border border-border bg-card">
                  <EmptyState
                    icon={CalendarDays}
                    title="Nothing here yet"
                    description="Events you create will appear here with their status and registration count."
                    action={
                      <Link to="/dashboard/events/new" className={uiButtonClass({ size: "sm" })}>
                        Create an event
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[34rem] text-left text-sm">
                      <thead>
                        <tr className="border-b border-border text-xs text-muted-foreground">
                          <th className="px-4 py-3 font-medium">Event</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium">Date</th>
                          <th className="px-4 py-3 text-right font-medium">Registrations</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.events.slice(0, 8).map((event) => (
                          <tr key={event.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                            <td className="px-4 py-3">
                              <Link to={`/dashboard/events/${event.id}`} className="flex items-center gap-3">
                                <span className="size-9 shrink-0 overflow-hidden rounded-md bg-muted">
                                  {event.bannerUrl ? (
                                    <img src={assetUrl(event.bannerUrl)} alt="" className="size-full object-cover" />
                                  ) : null}
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate font-medium">{event.name}</span>
                                  <span className="block text-xs text-muted-foreground">{event.category}</span>
                                </span>
                              </Link>
                            </td>
                            <td className="px-4 py-3">{eventStatusBadge(event)}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                              {formatDate(event.startsAt)}
                            </td>
                            <td className="px-4 py-3 text-right font-medium">
                              {event.registrationCount}
                              <span className="ml-1 text-xs font-normal text-muted-foreground">/ {event.capacity}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>

            <section className="min-w-0">
              <h2 className="mb-3 text-lg font-semibold">Recent registrations</h2>
              <div className="rounded-xl border border-border bg-card">
                {data.recentRegistrations.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No registrations yet"
                    description="When someone registers, their name, pass and timing will appear here."
                    className="py-10"
                  />
                ) : (
                  <div className="divide-y divide-border">
                    {data.recentRegistrations.map((registration) => (
                      <div key={registration.id} className="flex items-start justify-between gap-3 px-4 py-3.5">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">
                            {registration.name.slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{registration.name}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {registration.ticket.name} · {registration.event.name}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {relativeTime(registration.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {data.past.length > 0 ? (
            <section className="mt-10">
              <h2 className="mb-3 text-lg font-semibold">Past events</h2>
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="divide-y divide-border">
                  {data.past.map((event) => (
                    <Link
                      key={event.id}
                      to={`/dashboard/events/${event.id}/participants`}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/30"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{event.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatDateRange(event.startsAt, event.endsAt)} · {event.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-muted-foreground">{event.registrationCount} registered</span>
                        <ExternalLink className="size-3.5 text-muted-foreground" />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </PageContainer>
  );
}
