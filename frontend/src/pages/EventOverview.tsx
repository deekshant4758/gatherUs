import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Circle,
  ClipboardList,
  Copy,
  ExternalLink,
  LayoutTemplate,
  Pencil,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { EventDetail } from "@/lib/types";
import { formatDateRange, formatDateTime, formatTimeRange, publicEventPath } from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  Alert,
  Badge,
  Button,
  buttonClass,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  LoadingBlock,
  Switch,
} from "@/components/ui";
import {
  CopyLinkButton,
  EventWorkspaceHeader,
  PageContainer,
  eventPhase,
  eventStatusBadge,
} from "@/components/dashboard/common";
import { EventRowSkeleton, EventHeaderSkeleton } from "@/components/dashboard/skeletons";

export default function EventOverview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [action, setAction] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api<{ event: EventDetail }>(`/api/events/${id}`)
      .then((data) => {
        if (!cancelled) setEvent(data.event);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "Could not load the event.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function updateStatus(payload: { status?: string; registrationOpen?: boolean }, label: string) {
    if (!event) return;
    setError("");
    setAction(label);
    try {
      const data = await api<{ event: EventDetail }>(`/api/events/${event.id}/status`, {
        method: "PATCH",
        body: payload,
      });
      setEvent(data.event);
    } catch (actionError) {
      setError(actionError instanceof ApiError ? actionError.message : "Could not update the event.");
    } finally {
      setAction("");
    }
  }

  async function handleDelete() {
    if (!event) return;
    if (
      !window.confirm(
        "Delete this event permanently? Its page, ticket categories and all registrations will be removed.",
      )
    ) {
      return;
    }
    setError("");
    setAction("delete");
    try {
      await api(`/api/events/${event.id}`, { method: "DELETE" });
      navigate("/dashboard/events");
    } catch (deleteError) {
      setError(deleteError instanceof ApiError ? deleteError.message : "Could not delete the event.");
      setAction("");
    }
  }

  async function handleCancel() {
    if (!event) return;
    if (!window.confirm("Cancel this event? Registration closes and the public page is taken offline.")) return;
    await updateStatus({ status: "CANCELLED" }, "cancel");
  }

  async function copyLink() {
    if (!event) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${publicEventPath(event.slug)}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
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
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">{error || "Event not found."}</p>
          <Link to="/dashboard/events" className={buttonClass({ variant: "outline", size: "sm", className: "mt-4" })}>
            Back to events
          </Link>
        </div>
      </PageContainer>
    );
  }

  const seatsLeftPerTicket = event.tickets.reduce(
    (total, ticket) => total + Math.max(0, ticket.quantity - ticket.booked),
    0,
  );
  const capacity = Math.min(
    event.maxRegistrations,
    event.tickets.reduce((total, ticket) => total + ticket.quantity, 0),
  );
  const remaining = Math.max(
    0,
    Math.min(event.maxRegistrations - event.registrationCount, seatsLeftPerTicket),
  );
  const registeredPercent = capacity > 0 ? Math.min(100, Math.round((event.registrationCount / capacity) * 100)) : 0;
  const hero = event.sections.find((section) => section.type === "HERO");
  const heroReady = Boolean(hero?.isVisible && String(hero.content?.headline ?? "").trim());
  const live = event.status === "PUBLISHED" && !event.takenDown;
  const phase = eventPhase(event);
  const publicUrl = `${window.location.origin}${publicEventPath(event.slug)}`;

  const checklist = [
    {
      label: "Event details",
      description: "Name, date, venue and banner",
      done: Boolean(event.name && event.startsAt),
      to: `/dashboard/events/${event.id}/edit`,
    },
    {
      label: "Landing page",
      description: "Hero, story and sections",
      done: heroReady,
      to: `/dashboard/events/${event.id}/page`,
    },
    {
      label: "Registration form",
      description: `${event.fields.length} field${event.fields.length === 1 ? "" : "s"} collecting`,
      done: event.fields.length > 0,
      to: `/dashboard/events/${event.id}/form`,
    },
    {
      label: "Ticket categories",
      description: `${event.tickets.length} pass${event.tickets.length === 1 ? "" : "es"} · ${capacity} seats`,
      done: event.tickets.length > 0,
      to: `/dashboard/events/${event.id}/tickets`,
    },
    {
      label: "Publish",
      description: live ? "Page is live and accepting registrations" : "Make the page public",
      done: live,
      to: `/dashboard/events/${event.id}`,
    },
  ];

  return (
    <>
      <EventWorkspaceHeader event={event} />
      <PageContainer>
        {error ? <Alert className="mb-5">{error}</Alert> : null}
        {event.takenDown ? (
          <Alert className="mb-5">
            This event was taken down by the platform admin. It cannot be published or viewed publicly until
            restored.
          </Alert>
        ) : null}
        {event.status === "CANCELLED" ? (
          <Alert className="mb-5" variant="info">
            This event is cancelled. Registration is closed and the public page is offline.
          </Alert>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">
              {phase === "past"
                ? "This event has ended"
                : phase === "cancelled"
                  ? "This event was cancelled"
                  : phase === "draft"
                    ? "Finish setting up your event"
                    : "Your event is live"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {phase === "past"
                ? "The page stays online as an archive. Registration is closed and the numbers are final."
                : phase === "cancelled"
                  ? "Registration is closed and the public page is offline."
                  : phase === "draft"
                    ? "Work through the steps below, then publish when the page feels right."
                    : "Share the link, watch registrations arrive and keep the details current."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/dashboard/events/${event.id}/edit`}
              className={buttonClass({ variant: "outline", size: "sm" })}
            >
              <Pencil className="size-3.5" />
              Edit details
            </Link>
            {live ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void updateStatus({ status: "DRAFT" }, "unpublish")}
                disabled={Boolean(action)}
              >
                {action === "unpublish" ? "Unpublishing…" : "Unpublish"}
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => void updateStatus({ status: "PUBLISHED" }, "publish")}
                disabled={Boolean(action) || event.takenDown || event.status === "CANCELLED"}
              >
                {action === "publish" ? "Publishing…" : "Publish event"}
                <ArrowRight className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-6 border-y border-border py-6 sm:grid-cols-3">
          <div>
            <div className="flex items-end gap-2">
              <span className="text-3xl font-semibold tracking-tight">{event.registrationCount}</span>
              <span className="pb-1 text-sm text-muted-foreground">/ {capacity || "—"}</span>
            </div>
            <p className="mt-1 text-sm font-medium">Registrations</p>
            <div className="mt-2 h-1.5 max-w-48 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, registeredPercent)}%` }} />
            </div>
          </div>
          <div>
            <p className="text-3xl font-semibold tracking-tight">{remaining}</p>
            <p className="mt-1 text-sm font-medium">Spots left</p>
            <p className="text-sm text-muted-foreground">
              {event.registrationOpen ? "Registration is open" : "Registration is closed"}
            </p>
          </div>
          <div>
            <p className="text-3xl font-semibold tracking-tight">{event.tickets.length}</p>
            <p className="mt-1 text-sm font-medium">Ticket categories</p>
            <p className="text-sm text-muted-foreground">
              {event.maxRegistrations} max registrations
            </p>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="flex min-w-0 flex-col gap-6">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Setup checklist</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {checklist.filter((item) => item.done).length} of {checklist.length} complete
                  </p>
                </div>
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  {Math.round((checklist.filter((item) => item.done).length / checklist.length) * 100)}%
                </span>
              </CardHeader>
              <CardContent className="divide-y divide-border p-0">
                {checklist.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          "grid size-6 shrink-0 place-items-center rounded-full",
                          item.done ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground",
                        )}
                      >
                        {item.done ? <Check className="size-3.5" /> : <Circle className="size-2.5 fill-current" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{item.label}</p>
                        <p className="truncate text-xs text-muted-foreground">{item.description}</p>
                      </div>
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Event details</CardTitle>
                <Link
                  to={`/dashboard/events/${event.id}/edit`}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Edit details
                </Link>
              </CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Date & time</p>
                  <p className="mt-1 text-sm font-medium">{formatDateRange(event.startsAt, event.endsAt)}</p>
                  <p className="text-sm text-muted-foreground">{formatTimeRange(event.startsAt, event.endsAt)} UTC</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Format</p>
                  <p className="mt-1 text-sm font-medium">
                    {event.format === "ONLINE" ? "Online event" : "In person"}
                  </p>
                  <p className="text-sm text-muted-foreground">{event.category}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-muted-foreground">Venue</p>
                  <p className="mt-1 text-sm font-medium">{event.venue || "To be announced"}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Organizer</p>
                  <p className="mt-1 text-sm font-medium">{event.organizerName}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Contact</p>
                  <p className="mt-1 truncate text-sm font-medium">{event.contactEmail}</p>
                  {event.contactPhone ? <p className="text-sm text-muted-foreground">{event.contactPhone}</p> : null}
                </div>
                {event.description ? (
                  <div className="sm:col-span-2">
                    <p className="text-xs text-muted-foreground">Description</p>
                    <p className="mt-1 text-sm leading-relaxed">{event.description}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card className="border-red-200/70">
              <CardHeader className="border-red-100">
                <CardTitle className="flex items-center gap-2 text-red-800">
                  <AlertTriangle className="size-4" />
                  Event actions
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">Cancel this event</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Takes the public page offline and closes registration.</p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCancel()}
                    disabled={Boolean(action) || event.status === "CANCELLED"}
                  >
                    Cancel event
                  </Button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div>
                    <p className="text-sm font-medium">Delete permanently</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Removes the page and every registration.</p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => void handleDelete()}
                    disabled={action === "delete"}
                  >
                    <Trash2 className="size-3.5" />
                    {action === "delete" ? "Deleting…" : "Delete event"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Public page</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {live ? (
                  <>
                    <p className="break-all rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                      {publicUrl}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={publicUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={buttonClass({ size: "sm" })}
                      >
                        <ExternalLink className="size-3.5" />
                        Open page
                      </a>
                      <Button variant="outline" size="sm" onClick={() => void copyLink()}>
                        {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                        {copied ? "Copied" : "Copy link"}
                      </Button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Publish the event to activate its public link. You can preview the page at any time.
                    </p>
                    <Link
                      to={`/dashboard/events/${event.id}/preview`}
                      className={buttonClass({ variant: "outline", size: "sm" })}
                    >
                      <ExternalLink className="size-3.5" />
                      Preview page
                    </Link>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Registration</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <Switch
                  checked={event.registrationOpen}
                  onChange={(checked) => void updateStatus({ registrationOpen: checked }, "registration")}
                  label="Accept registrations"
                  description="Turn this off to stop new sign-ups without unpublishing the page."
                  disabled={Boolean(action) || event.status !== "PUBLISHED"}
                />
                <div className="border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                  {event.registrationStartAt ? (
                    <p>Opens {formatDateTime(event.registrationStartAt)} UTC</p>
                  ) : (
                    <p>No opening date set</p>
                  )}
                  {event.registrationEndAt ? (
                    <p>Closes {formatDateTime(event.registrationEndAt)} UTC</p>
                  ) : (
                    <p>No closing date set</p>
                  )}
                </div>
                <Link
                  to={`/dashboard/events/${event.id}/tickets`}
                  className={buttonClass({ variant: "outline", size: "sm" })}
                >
                  Edit tickets & window
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick actions</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1 p-2">
                {[
                  { to: "page", icon: LayoutTemplate, label: "Edit landing page", hint: "Sections, colors and copy" },
                  { to: "form", icon: ClipboardList, label: "Registration form", hint: `${event.fields.length} fields` },
                  { to: "tickets", icon: Ticket, label: "Tickets & capacity", hint: `${remaining} seats left` },
                  { to: "participants", icon: Users, label: "Participants", hint: `${event.registrationCount} registered` },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={`/dashboard/events/${event.id}/${item.to}`}
                    className="flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-muted/40"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                      <item.icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{item.label}</span>
                      <span className="block truncate text-xs text-muted-foreground">{item.hint}</span>
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                  </Link>
                ))}
              </CardContent>
            </Card>

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">ID {event.id.slice(-8)}</Badge>
              {eventStatusBadge(event)}
            </div>
          </div>
        </div>
      </PageContainer>
    </>
  );
}
