import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Users, X } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatDateTime, initials } from "@/lib/format";
import type { Participant } from "@/lib/types";
import {
  Alert,
  Badge,
  EmptyState,
  Input,
  LoadingBlock,
  Select,
  buttonClass,
} from "@/components/ui";
import { PageContainer } from "@/components/dashboard/common";

type AudienceRegistration = Participant & {
  event: { id: string; name: string; slug: string; startsAt: string };
};

type AudienceData = {
  registrations: AudienceRegistration[];
  events: Array<{ id: string; name: string }>;
};

export default function Audience() {
  const [data, setData] = useState<AudienceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [eventId, setEventId] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    setLoading(true);
    const params = new URLSearchParams();
    if (debouncedQ) params.set("q", debouncedQ);
    if (eventId) params.set("eventId", eventId);
    api<AudienceData>(`/api/audience?${params.toString()}`, { signal: controller.signal })
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((loadError) => {
        if ((loadError as Error).name === "AbortError") return;
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "Could not load your audience.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [debouncedQ, eventId]);

  return (
    <PageContainer>
      <div className="border-b border-border pb-6">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Audience</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">All the people you’ve gathered</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Every registration across your events, searchable in one place. Open an event to see complete
          answers or export its list.
        </p>
      </div>

      {error ? <Alert className="mt-5">{error}</Alert> : null}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search audience"
            placeholder="Search name, email or phone…"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Select
            aria-label="Filter by event"
            value={eventId}
            onChange={(event) => setEventId(event.target.value)}
            className="min-w-48"
          >
            <option value="">All events</option>
            {data?.events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
              </option>
            ))}
          </Select>
          {q || eventId ? (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setEventId("");
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
              Clear
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <LoadingBlock label="Gathering your audience…" />
      ) : !data || data.registrations.length === 0 ? (
        <div className="mt-6 rounded-xl border border-border bg-card">
          <EmptyState
            icon={Users}
            title={q || eventId ? "No one matches those filters" : "Your audience will appear here"}
            description={
              q || eventId
                ? "Try a different search, or switch back to all events."
                : "Publish an event and share its public page. Every registration flows into this list."
            }
            action={
              <Link to="/dashboard/events/new" className={buttonClass({ size: "sm" })}>
                Create an event
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-5 overflow-hidden rounded-xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Person</th>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Ticket</th>
                  <th className="px-4 py-3 font-medium">Registered</th>
                  <th className="px-4 py-3 text-right font-medium">Open</th>
                </tr>
              </thead>
              <tbody>
                {data.registrations.map((registration) => (
                  <tr key={registration.id} className="border-b border-border last:border-0 hover:bg-muted/25">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {initials(registration.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{registration.name}</p>
                          <p className="truncate text-xs text-muted-foreground">{registration.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-48 truncate">{registration.event.name}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(registration.event.startsAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{registration.ticket.name}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {formatDateTime(registration.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/dashboard/events/${registration.event.id}/participants`}
                        className={buttonClass({ variant: "outline", size: "sm", className: "h-7 px-2 text-xs" })}
                      >
                        Event list
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
            Showing {data.registrations.length} registration{data.registrations.length === 1 ? "" : "s"}
            {data.registrations.length === 200 ? " (most recent 200)" : ""}.
          </div>
        </div>
      )}
    </PageContainer>
  );
}
