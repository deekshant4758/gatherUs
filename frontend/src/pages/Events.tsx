import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, CalendarPlus, Search, Users } from "lucide-react";
import { api, ApiError, assetUrl } from "@/lib/api";
import type { EventSummary } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { PageContainer, eventStatusBadge } from "@/components/dashboard/common";
import { EmptyState, Input, LoadingBlock, buttonClass } from "@/components/ui";

type Filter = "ALL" | "PUBLISHED" | "DRAFT" | "PAST";

export default function Events() {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    api<{ events: EventSummary[] }>("/api/events")
      .then((data) => {
        if (!cancelled) setEvents(data.events);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "Could not load events.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const now = Date.now();
    return events.filter((event) => {
      if (query) {
        const haystack = `${event.name} ${event.category} ${event.venue}`.toLowerCase();
        if (!haystack.includes(query.toLowerCase())) return false;
      }
      if (filter === "PUBLISHED") return event.status === "PUBLISHED" && new Date(event.endsAt).getTime() >= now;
      if (filter === "DRAFT") return event.status === "DRAFT";
      if (filter === "PAST") return new Date(event.endsAt).getTime() < now;
      return true;
    });
  }, [events, filter, query]);

  const counts = useMemo(() => {
    const now = Date.now();
    return {
      ALL: events.length,
      PUBLISHED: events.filter((event) => event.status === "PUBLISHED" && new Date(event.endsAt).getTime() >= now).length,
      DRAFT: events.filter((event) => event.status === "DRAFT").length,
      PAST: events.filter((event) => new Date(event.endsAt).getTime() < now).length,
    };
  }, [events]);

  const FILTERS: Array<{ key: Filter; label: string }> = [
    { key: "ALL", label: "All events" },
    { key: "PUBLISHED", label: "Published" },
    { key: "DRAFT", label: "Drafts" },
    { key: "PAST", label: "Past" },
  ];

  return (
    <PageContainer>
      <div className="flex flex-col justify-between gap-5 border-b border-border pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Events</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Every event you’re building</h1>
          <p className="mt-2 text-sm text-muted-foreground">Drafts, live pages and everything that already happened.</p>
        </div>
        <Link to="/dashboard/events/new" className={buttonClass({ size: "md" })}>
          <CalendarPlus className="size-4" />
          New event
        </Link>
      </div>

      {error ? (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                filter === item.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent",
              )}
            >
              {item.label}
              <span className={cn("text-[10px]", filter === item.key ? "text-primary-foreground/70" : "text-muted-foreground/70")}>
                {counts[item.key]}
              </span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search events"
            placeholder="Search events…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Loading events…" />
      ) : events.length === 0 ? (
        <div className="mt-6 rounded-xl border border-border bg-card">
          <EmptyState
            icon={CalendarDays}
            title="Your first event starts here"
            description="Create the event, design its public page and open free registration in a few minutes."
            action={
              <Link to="/dashboard/events/new" className={buttonClass({ size: "sm" })}>
                <CalendarPlus className="size-4" />
                Create an event
              </Link>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-xl border border-border bg-card">
          <EmptyState
            icon={Search}
            title="No events match that"
            description="Try another search or switch back to all events."
            action={
              <button
                type="button"
                className={buttonClass({ variant: "outline", size: "sm" })}
                onClick={() => {
                  setQuery("");
                  setFilter("ALL");
                }}
              >
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Registrations</th>
                  <th className="px-4 py-3 text-right font-medium">Manage</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((event) => {
                  const percent =
                    event.capacity > 0
                      ? Math.min(100, Math.round((event.registrationCount / event.capacity) * 100))
                      : 0;
                  return (
                    <tr key={event.id} className="border-b border-border last:border-0 hover:bg-muted/25">
                      <td className="px-4 py-3">
                        <Link to={`/dashboard/events/${event.id}`} className="flex items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
                            {event.bannerUrl ? (
                              <img src={assetUrl(event.bannerUrl)} alt="" className="size-full object-cover" />
                            ) : (
                              <CalendarDays className="size-4 text-muted-foreground" />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block max-w-64 truncate font-medium">{event.name}</span>
                            <span className="block max-w-64 truncate text-xs text-muted-foreground">
                              {event.format === "ONLINE" ? "Online" : event.venue || "Venue TBA"}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{event.category}</td>
                      <td className="px-4 py-3">{eventStatusBadge(event)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                        {formatDate(event.startsAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums font-medium">{event.registrationCount}</span>
                          <span className="text-xs text-muted-foreground">/ {event.capacity}</span>
                        </div>
                        <div className="mt-1.5 h-1 w-24 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, percent)}%` }} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/dashboard/events/${event.id}`}
                          className={buttonClass({ variant: "outline", size: "sm", className: "h-7 px-2 text-xs" })}
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && events.length > 0 ? (
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Users className="size-3.5" />
          {counts.ALL} events · {events.reduce((total, event) => total + event.registrationCount, 0)} registrations in total
        </p>
      ) : null}
    </PageContainer>
  );
}
