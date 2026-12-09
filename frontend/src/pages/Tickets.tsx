import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarClock, Plus, Ticket as TicketIcon, Trash2, Users } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { EventDetail } from "@/lib/types";
import {
  combineDatetimeLocal,
  formatDateTime,
  toDatetimeLocal,
} from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  Alert,
  Button,
  buttonClass,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DatePicker,
  Field,
  Input,
  LoadingBlock,
  Switch,
  TimeInput,
} from "@/components/ui";
import { EventWorkspaceHeader, PageContainer, eventPhase, eventStatusBadge } from "@/components/dashboard/common";
import { EventHeaderSkeleton, EventRowSkeleton } from "@/components/dashboard/skeletons";

type DraftTicket = {
  key: string;
  id?: string;
  name: string;
  description: string;
  quantity: number;
  booked: number;
};

function datePart(value: string) {
  return value.slice(0, 10);
}

function timePart(value: string) {
  return value.slice(11, 16);
}

function joinDateTime(date: string, time: string) {
  if (!date) return "";
  return `${date}T${time || "09:00"}`;
}

export default function Tickets() {
  const { id } = useParams();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const [maxRegistrations, setMaxRegistrations] = useState("100");
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [tickets, setTickets] = useState<DraftTicket[]>([]);

  function hydrate(next: EventDetail) {
    setMaxRegistrations(String(next.maxRegistrations));
    setRegistrationOpen(next.registrationOpen);
    setStartAt(toDatetimeLocal(next.registrationStartAt));
    setEndAt(toDatetimeLocal(next.registrationEndAt));
    setTickets(
      next.tickets.map((ticket) => ({
        key: ticket.id,
        id: ticket.id,
        name: ticket.name,
        description: ticket.description ?? "",
        quantity: ticket.quantity,
        booked: ticket.booked,
      })),
    );
  }

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api<{ event: EventDetail }>(`/api/events/${id}`)
      .then((data) => {
        if (cancelled) return;
        setEvent(data.event);
        hydrate(data.event);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "Could not load tickets.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const totals = useMemo(() => {
    const capacity = tickets.reduce((total, ticket) => total + Math.max(0, Number(ticket.quantity) || 0), 0);
    const booked = tickets.reduce((total, ticket) => total + ticket.booked, 0);
    return { capacity, booked, remaining: Math.max(0, capacity - booked) };
  }, [tickets]);

  function updateTicket(key: string, patch: Partial<DraftTicket>) {
    setSaved(false);
    setTickets((current) => current.map((ticket) => (ticket.key === key ? { ...ticket, ...patch } : ticket)));
  }

  function addTicket() {
    setSaved(false);
    setTickets((current) => [
      ...current,
      {
        key: `new-${Date.now()}`,
        name: current.length === 0 ? "General pass" : "New pass",
        description: "",
        quantity: 25,
        booked: 0,
      },
    ]);
  }

  function removeTicket(key: string) {
    const ticket = tickets.find((item) => item.key === key);
    if (!ticket) return;
    if (ticket.booked > 0) {
      setError("A category that already has registrations cannot be removed. Close it by setting its quantity to the number already booked.");
      return;
    }
    if (tickets.length === 1) {
      setError("Keep at least one ticket category.");
      return;
    }
    setError("");
    setSaved(false);
    setTickets((current) => current.filter((item) => item.key !== key));
  }

  async function handleSave() {
    if (!event) return;
    setError("");
    setSaved(false);

    if (!Number(maxRegistrations) || Number(maxRegistrations) < 1) {
      setError("Set a maximum of at least 1 registration.");
      return;
    }
    if (Number(maxRegistrations) < event.registrationCount) {
      setError(`This event already has ${event.registrationCount} registrations. The maximum cannot be lower.`);
      return;
    }
    if (tickets.length === 0) {
      setError("Add at least one ticket category.");
      return;
    }
    for (const ticket of tickets) {
      if (!ticket.name.trim()) {
        setError("Every ticket category needs a name.");
        return;
      }
      if (!Number(ticket.quantity) || Number(ticket.quantity) < ticket.booked) {
        setError(`${ticket.name} cannot be lower than its ${ticket.booked} existing registrations.`);
        return;
      }
    }
    const start = combineDatetimeLocal(startAt);
    const end = combineDatetimeLocal(endAt);
    if (start && end && new Date(end) <= new Date(start)) {
      setError("Registration must close after it opens.");
      return;
    }

    setSaving(true);
    try {
      const data = await api<{ event: EventDetail }>(`/api/events/${event.id}/tickets`, {
        method: "PUT",
        body: {
          maxRegistrations: Number(maxRegistrations),
          registrationStartAt: start,
          registrationEndAt: end,
          registrationOpen,
          tickets: tickets.map((ticket) => ({
            ...(ticket.id ? { id: ticket.id } : {}),
            name: ticket.name.trim(),
            description: ticket.description.trim(),
            quantity: Number(ticket.quantity),
          })),
        },
      });
      setEvent(data.event);
      hydrate(data.event);
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof ApiError ? saveError.message : "Could not save tickets.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <>
        <EventHeaderSkeleton />
        <PageContainer>
          <EventRowSkeleton />
        </PageContainer>
      </>
    );
  }

  if (!event) {
    return (
      <PageContainer>
        <Alert>{error || "Event not found."}</Alert>
      </PageContainer>
    );
  }

  return (
    <>
      <EventWorkspaceHeader event={event} />
      <PageContainer>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Tickets & capacity</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Decide who fits in the room</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              All registrations are free. Categories group your guests, while the maximum and registration
              window control when the page stops accepting sign-ups.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {saved ? <span className="text-xs font-medium text-emerald-700">Saved</span> : null}
            <Button onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving…" : "Save tickets"}
            </Button>
          </div>
        </div>

        {error ? <Alert className="mt-5">{error}</Alert> : null}
        {saved ? <Alert className="mt-5" variant="success">Tickets and capacity are up to date.</Alert> : null}

        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1.65fr_1fr]">
          <div className="flex min-w-0 flex-col gap-6">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Ticket categories</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">Give each group its own seat count.</p>
                </div>
                <Button variant="outline" size="sm" onClick={addTicket}>
                  <Plus className="size-3.5" />
                  Add category
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {tickets.map((ticket, index) => {
                  const remaining = Math.max(0, (Number(ticket.quantity) || 0) - ticket.booked);
                  return (
                    <div key={ticket.key} className="rounded-lg border border-border p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                          <TicketIcon className="size-3.5" />
                          Category {index + 1}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeTicket(ticket.key)}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="size-3.5" />
                          Remove
                        </button>
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-[1.3fr_0.7fr]">
                        <Field label="Name" htmlFor={`ticket-name-${ticket.key}`}>
                          <Input
                            id={`ticket-name-${ticket.key}`}
                            value={ticket.name}
                            maxLength={60}
                            onChange={(event) => updateTicket(ticket.key, { name: event.target.value })}
                          />
                        </Field>
                        <Field label="Seats" htmlFor={`ticket-qty-${ticket.key}`}>
                          <Input
                            id={`ticket-qty-${ticket.key}`}
                            type="number"
                            min={Math.max(1, ticket.booked)}
                            max={100000}
                            value={ticket.quantity}
                            onChange={(event) =>
                              updateTicket(ticket.key, { quantity: Number(event.target.value) })
                            }
                          />
                        </Field>
                      </div>
                      <Field
                        className="mt-3"
                        label="Description"
                        htmlFor={`ticket-desc-${ticket.key}`}
                        optional
                      >
                        <Input
                          id={`ticket-desc-${ticket.key}`}
                          value={ticket.description}
                          placeholder="Who is this pass for?"
                          maxLength={300}
                          onChange={(event) => updateTicket(ticket.key, { description: event.target.value })}
                        />
                      </Field>
                      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                        <span>
                          <span className="font-medium text-foreground">{ticket.booked}</span> registered
                        </span>
                        <span>
                          <span className="font-medium text-foreground">{remaining}</span> seats remaining
                        </span>
                        {ticket.booked > 0 ? <span className="text-amber-700">Quantity can’t go below {ticket.booked}</span> : null}
                      </div>
                    </div>
                  );
                })}

                {tickets.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    No categories yet. Add one so guests have something to choose from.
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarClock className="size-4 text-muted-foreground" />
                  Registration window
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Opens" htmlFor="reg-start" hint="Leave blank to open immediately after publishing.">
                    <div className="flex gap-2">
                      <DatePicker
                        id="reg-start"
                        aria-label="Registration opens on"
                        value={datePart(startAt)}
                        placeholder="Immediately"
                        compact
                        onChange={(date) => {
                          setStartAt(joinDateTime(date, timePart(startAt)));
                          setSaved(false);
                        }}
                        className="min-w-0 flex-1"
                      />
                      <TimeInput
                        aria-label="Registration opens at"
                        value={timePart(startAt)}
                        disabled={!startAt}
                        onChange={(event) => {
                          setStartAt(joinDateTime(datePart(startAt), event.target.value));
                          setSaved(false);
                        }}
                        className="w-28 shrink-0"
                      />
                    </div>
                  </Field>
                  <Field label="Closes" htmlFor="reg-end" hint="Leave blank to accept registrations until seats run out.">
                    <div className="flex gap-2">
                      <DatePicker
                        id="reg-end"
                        aria-label="Registration closes on"
                        value={datePart(endAt)}
                        placeholder="When seats run out"
                        compact
                        onChange={(date) => {
                          setEndAt(joinDateTime(date, timePart(endAt)));
                          setSaved(false);
                        }}
                        className="min-w-0 flex-1"
                      />
                      <TimeInput
                        aria-label="Registration closes at"
                        value={timePart(endAt)}
                        disabled={!endAt}
                        onChange={(event) => {
                          setEndAt(joinDateTime(datePart(endAt), event.target.value));
                          setSaved(false);
                        }}
                        className="w-28 shrink-0"
                      />
                    </div>
                  </Field>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Times are stored and shown as entered (UTC), so the window is the same for every visitor.
                </p>
                <div className="border-t border-border pt-4">
                  <Switch
                    checked={registrationOpen}
                    onChange={(checked) => {
                      setRegistrationOpen(checked);
                      setSaved(false);
                    }}
                    label="Accept registrations"
                    description="A manual close stops new sign-ups even if seats and dates allow them."
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Capacity summary</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <Field
                  label="Maximum registrations"
                  htmlFor="max-registrations"
                  hint="The hard cap across every ticket category."
                >
                  <Input
                    id="max-registrations"
                    type="number"
                    min={Math.max(1, event.registrationCount)}
                    max={100000}
                    value={maxRegistrations}
                    onChange={(event) => {
                      setMaxRegistrations(event.target.value);
                      setSaved(false);
                    }}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
                  <div>
                    <p className="text-2xl font-semibold tracking-tight">{totals.capacity}</p>
                    <p className="text-xs text-muted-foreground">seats across categories</p>
                  </div>
                  <div>
                    <p className="text-2xl font-semibold tracking-tight">{event.registrationCount}</p>
                    <p className="text-xs text-muted-foreground">registrations so far</p>
                  </div>
                </div>
                <div className="rounded-lg bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
                  Effective capacity is the lower of the maximum registrations and the seats offered across
                  categories. The public page shows the remaining seats automatically.
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Publishing</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-muted-foreground">Event status</span>
                  {eventStatusBadge(event)}
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {eventPhase(event) === "past"
                    ? "This event has ended. The page stays online, but registration is closed."
                    : event.status === "PUBLISHED"
                      ? "The public page is live. Changes to tickets take effect immediately after saving."
                      : "Tickets are saved with the event. Publish from the overview when the page is ready."}
                </p>
                <Link
                  to={`/dashboard/events/${event.id}`}
                  className={buttonClass({ variant: "outline", size: "sm" })}
                >
                  Go to overview
                </Link>
              </CardContent>
            </Card>

            <div className={cn("flex items-start gap-2 rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground")}>
              <Users className="mt-0.5 size-4 shrink-0" />
              Participants can be searched, filtered and exported from the participants tab once people
              start registering.
            </div>
          </div>
        </div>
      </PageContainer>
    </>
  );
}
