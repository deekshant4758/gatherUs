import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { CalendarDays, Download, Mail, Phone, Search, Ticket, Users, X } from "lucide-react";
import { api, ApiError, downloadCsv } from "@/lib/api";
import type { EventDetail, FormField, Participant, ParticipantsData } from "@/lib/types";
import { formatDate, formatDateTime, initials, toDateInput } from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DatePicker,
  EmptyState,
  Input,
  LoadingBlock,
  Select,
} from "@/components/ui";
import { EventWorkspaceHeader, PageContainer } from "@/components/dashboard/common";
import { EventHeaderSkeleton } from "@/components/dashboard/skeletons";

function answerText(value: unknown): string {
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

function RegistrationsChart({ participants }: { participants: Participant[] }) {
  const days = useMemo(() => {
    const counts = new Map<string, number>();
    for (const participant of participants) {
      const key = toDateInput(participant.createdAt);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const today = new Date();
    return Array.from({ length: 14 }, (_, index) => {
      const date = new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (13 - index)),
      );
      const key = date.toISOString().slice(0, 10);
      return { key, label: formatDate(date), count: counts.get(key) ?? 0 };
    });
  }, [participants]);

  const max = Math.max(1, ...days.map((day) => day.count));
  const total = days.reduce((sum, day) => sum + day.count, 0);

  return (
    <Card className="mt-4">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Registrations over time</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {total} registration{total === 1 ? "" : "s"} in the last 14 days
            </p>
          </div>
          <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
            Daily
          </span>
        </div>
        <div className="mt-5 flex h-28 items-end gap-1.5">
          {days.map((day) => (
            <div key={day.key} className="group flex h-full min-w-0 flex-1 flex-col justify-end gap-1">
              <div
                className="w-full rounded-t bg-primary/20 transition-colors group-hover:bg-primary/40"
                style={{ height: `${Math.max(4, (day.count / max) * 100)}%` }}
                title={`${day.label}: ${day.count}`}
              />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
          <span>{days[0]?.label}</span>
          <span>{days[days.length - 1]?.label}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function ParticipantDialog({
  participant,
  fields,
  onClose,
}: {
  participant: Participant;
  fields: FormField[];
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Details for ${participant.name}`}
        onClick={(event) => event.stopPropagation()}
        className="animate-fade-up max-h-[90vh] w-full overflow-y-auto rounded-t-2xl border border-border bg-card shadow-xl sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {initials(participant.name)}
            </span>
            <div>
              <h2 className="text-base font-semibold">{participant.name}</h2>
              <p className="text-xs text-muted-foreground">{participant.code}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close participant details"
            className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="space-y-5 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <a
              href={`mailto:${participant.email}`}
              className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm hover:bg-muted/40"
            >
              <Mail className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{participant.email}</span>
            </a>
            <div className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm">
              <Phone className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{participant.phone || "No phone given"}</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm">
              <Ticket className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{participant.ticket.name}</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-border p-3 text-sm">
              <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{formatDateTime(participant.createdAt)} UTC</span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Registration answers
            </h3>
            <dl className="mt-3 divide-y divide-border rounded-lg border border-border">
              {fields.map((field) => (
                <div key={field.id} className="grid grid-cols-[1fr_1.2fr] gap-4 px-4 py-3 text-sm">
                  <dt className="text-muted-foreground">{field.label}</dt>
                  <dd className="break-words text-right font-medium">{answerText(participant.answers?.[field.id])}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Participants() {
  const { id } = useParams();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [data, setData] = useState<ParticipantsData | null>(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<Participant | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => window.clearTimeout(timeout);
  }, [q]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api<{ event: EventDetail }>(`/api/events/${id}`)
      .then((result) => {
        if (!cancelled) setEvent(result.event);
      })
      .catch(() => {
        if (!cancelled) setEvent(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingEvent(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams();
    if (debouncedQ) params.set("q", debouncedQ);
    if (ticketId) params.set("ticketId", ticketId);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    return params.toString();
  }, [debouncedQ, ticketId, from, to]);

  const loadParticipants = useCallback(
    async (signal?: AbortSignal) => {
      if (!id) return;
      setLoading(true);
      setError("");
      try {
        const result = await api<ParticipantsData>(`/api/events/${id}/participants?${buildQuery()}`, { signal });
        setData(result);
      } catch (loadError) {
        if ((loadError as Error).name === "AbortError") return;
        setError(loadError instanceof ApiError ? loadError.message : "Could not load participants.");
      } finally {
        setLoading(false);
      }
    },
    [id, buildQuery],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadParticipants(controller.signal);
    return () => controller.abort();
  }, [loadParticipants]);

  const activeFilters = Boolean(q || ticketId || from || to);

  async function handleExport() {
    if (!id || !event) return;
    setExporting(true);
    setError("");
    try {
      await downloadCsv(
        `/api/events/${id}/participants/export.csv?${buildQuery()}`,
        `${event.slug}-participants.csv`,
      );
    } catch (exportError) {
      setError(exportError instanceof ApiError ? exportError.message : "Could not export participants.");
    } finally {
      setExporting(false);
    }
  }

  const topStats = useMemo(() => {
    if (!data) return null;
    return data.stats;
  }, [data]);

  if (loadingEvent) {
    return (
      <>
        <EventHeaderSkeleton />
        <PageContainer>
          <LoadingBlock />
        </PageContainer>
      </>
    );
  }

  if (!event) {
    return (
      <PageContainer>
        <Alert>Event not found or you do not have access to it.</Alert>
      </PageContainer>
    );
  }

  return (
    <>
      <EventWorkspaceHeader event={event} />
      <PageContainer>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Participants</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Everyone in the room</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Search, filter and export the people who registered. Each row holds the complete answers
              submitted with the registration.
            </p>
          </div>
          <Button variant="outline" onClick={() => void handleExport()} disabled={exporting || !data?.participants.length}>
            <Download className="size-4" />
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
        </div>

        {error ? <Alert className="mt-5">{error}</Alert> : null}

        {topStats ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-5">
                <p className="text-2xl font-semibold tracking-tight">{topStats.totalRegistrations}</p>
                <p className="mt-1 text-sm font-medium">Registrations</p>
                <p className="text-xs text-muted-foreground">of {topStats.capacity || "—"} seats</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-2xl font-semibold tracking-tight">{topStats.remaining}</p>
                <p className="mt-1 text-sm font-medium">Seats remaining</p>
                <p className="text-xs text-muted-foreground">live across ticket categories</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-2xl font-semibold tracking-tight">{topStats.byTicket.length}</p>
                <p className="mt-1 text-sm font-medium">Ticket categories</p>
                <div className="mt-1 space-y-0.5">
                  {topStats.byTicket.map((ticket) => (
                    <button
                      key={ticket.id}
                      type="button"
                      onClick={() => setTicketId(ticket.id)}
                      title={`Show only ${ticket.name}`}
                      className={cn(
                        "block max-w-full truncate text-left text-xs transition-colors hover:text-foreground",
                        ticketId === ticket.id ? "font-medium text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {ticket.registrations} {ticket.name}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}

        {data && data.stats.totalRegistrations > 0 ? (
          <RegistrationsChart participants={data.participants} />
        ) : null}

        <div className="mt-6 rounded-xl border border-border bg-card">
          <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search participants"
                placeholder="Search by name, email or phone…"
                value={q}
                onChange={(changeEvent) => setQ(changeEvent.target.value)}
                className="pl-9"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
              <Select
                aria-label="Filter by ticket category"
                value={ticketId}
                onChange={setTicketId}
                className="min-w-40"
                options={[
                  { value: "", label: "All ticket categories" },
                  ...(data?.tickets ?? []).map((ticket) => ({ value: ticket.id, label: ticket.name })),
                ]}
              />
              <DatePicker
                aria-label="Registered from"
                value={from}
                onChange={setFrom}
                placeholder="From date"
                compact
                className="sm:w-44"
              />
              <DatePicker
                aria-label="Registered to"
                value={to}
                onChange={setTo}
                placeholder="To date"
                compact
                className="sm:w-44"
              />
            </div>
            {activeFilters ? (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setTicketId("");
                  setFrom("");
                  setTo("");
                }}
                className="flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
                Clear
              </button>
            ) : null}
          </div>

          {loading ? (
            <LoadingBlock label="Loading participants…" />
          ) : !data || data.participants.length === 0 ? (
            <EmptyState
              icon={Users}
              title={activeFilters ? "No participants match those filters" : "No registrations yet"}
              description={
                activeFilters
                  ? "Try a different search or remove the date and ticket filters."
                  : "Share the public event link. New registrations will appear here with every answer they submitted."
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[44rem] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="px-4 py-3 font-medium">Participant</th>
                      <th className="px-4 py-3 font-medium">Ticket</th>
                      <th className="px-4 py-3 font-medium">Phone</th>
                      <th className="px-4 py-3 font-medium">Registered</th>
                      <th className="px-4 py-3 text-right font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.participants.map((participant) => (
                      <tr
                        key={participant.id}
                        tabIndex={0}
                        aria-label={`View registration for ${participant.name}`}
                        className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/30 focus-visible:bg-muted/40 focus-visible:outline-none"
                        onClick={() => setSelected(participant)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setSelected(participant);
                          }
                        }}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                              {initials(participant.name)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium">{participant.name}</p>
                              <p className="truncate text-xs text-muted-foreground">{participant.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="secondary">{participant.ticket.name}</Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{participant.phone || "—"}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                          {formatDateTime(participant.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-xs font-medium text-primary">View</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
                <span>
                  Showing {data.participants.length} of {data.total}{" "}
                  {activeFilters ? "matching registrations" : "registrations"}
                </span>
                <span>{data.total > 500 ? "Showing the 500 most recent. Export CSV for the full filtered list." : "Export CSV for a portable copy."}</span>
              </div>
            </>
          )}
        </div>
      </PageContainer>

      {selected ? (
        <ParticipantDialog participant={selected} fields={data?.fields ?? event.fields} onClose={() => setSelected(null)} />
      ) : null}
    </>
  );
}
