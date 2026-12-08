import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  CalendarDays,
  Check,
  ClipboardList,
  Copy,
  ExternalLink,
  LayoutTemplate,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDateRange, formatTimeRange } from "@/lib/format";
import { publicEventPath } from "@/lib/format";
import type { EventDetail, EventStatus, EventSummary } from "@/lib/types";
import { Badge, Button, buttonClass } from "@/components/ui";

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-5 py-8 md:px-8 lg:py-10", className)}>{children}</div>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-5 border-b border-border pb-6 sm:flex-row sm:items-end">
      <div className="min-w-0">
        {eyebrow ? <div className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">{eyebrow}</div> : null}
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function eventStatusBadge(event: { status: EventStatus; takenDown?: boolean; registrationOpen?: boolean }) {
  if (event.takenDown) return <Badge variant="destructive">Taken down</Badge>;
  if (event.status === "PUBLISHED") {
    return (
      <Badge variant="success">
        <span className="size-1.5 rounded-full bg-emerald-500" />
        Published
      </Badge>
    );
  }
  if (event.status === "CANCELLED") return <Badge variant="outline">Cancelled</Badge>;
  return <Badge variant="secondary">Draft</Badge>;
}

export function StatusBadge(props: { status: EventStatus; takenDown?: boolean }) {
  return eventStatusBadge(props);
}

export function RegistrationBadge({ open }: { open: boolean }) {
  return <Badge variant={open ? "success" : "outline"}>{open ? "Registration open" : "Registration closed"}</Badge>;
}

const EVENT_TABS = [
  { key: "overview", label: "Overview", to: "", icon: CalendarDays },
  { key: "page", label: "Page", to: "page", icon: LayoutTemplate },
  { key: "form", label: "Form", to: "form", icon: ClipboardList },
  { key: "tickets", label: "Tickets", to: "tickets", icon: Ticket },
  { key: "participants", label: "Participants", to: "participants", icon: Users },
];

export function EventWorkspaceHeader({
  event,
  showBack = true,
}: {
  event: Pick<EventDetail, "id" | "name" | "status" | "takenDown" | "registrationOpen" | "slug" | "startsAt" | "endsAt">;
  showBack?: boolean;
}) {
  return (
    <div className="border-b border-border bg-card/60">
      <div className="mx-auto w-full max-w-7xl px-5 pt-5 md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            {showBack ? (
              <Link
                to="/dashboard/events"
                className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Events
                <span className="mx-1.5 text-border">/</span>
                <span className="text-foreground">{event.name}</span>
              </Link>
            ) : null}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="truncate text-xl font-semibold tracking-tight">{event.name}</h1>
              {eventStatusBadge(event)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatDateRange(event.startsAt, event.endsAt)} · {formatTimeRange(event.startsAt, event.endsAt)} UTC
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/dashboard/events/${event.id}/preview`}
              className={buttonClass({ variant: "outline", size: "sm" })}
            >
              <ExternalLink className="size-3.5" />
              Preview
            </Link>
            <Link
              to={`/dashboard/events/${event.id}`}
              className={buttonClass({ variant: "outline", size: "sm" })}
            >
              Manage event
            </Link>
          </div>
        </div>

        <nav className="no-scrollbar mt-4 flex gap-1 overflow-x-auto">
          {EVENT_TABS.map((tab) => (
            <NavLink
              key={tab.key}
              to={tab.to ? `/dashboard/events/${event.id}/${tab.to}` : `/dashboard/events/${event.id}`}
              end={!tab.to}
              className={({ isActive }) =>
                cn(
                  "relative flex items-center gap-2 whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors",
                  isActive
                    ? "text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-primary"
                    : "text-muted-foreground hover:text-foreground",
                )
              }
            >
              <tab.icon className="size-4" />
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function CopyLinkButton({ slug, className }: { slug: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${publicEventPath(slug)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={() => void copy()} className={className}>
      {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : "Copy link"}
    </Button>
  );
}

export function EventMeta({ event }: { event: Pick<EventSummary, "venue" | "format"> }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <MapPin className="size-3.5 shrink-0" />
      <span className="truncate">{event.format === "ONLINE" ? "Online event" : event.venue || "Venue to be announced"}</span>
    </span>
  );
}

export function ProgressSteps({ current }: { current: number }) {
  const steps = ["Details", "Page", "Form", "Tickets", "Publish"];
  return (
    <div aria-label="Event setup progress" className="flex items-center gap-2 sm:gap-3">
      {steps.map((step, index) => {
        const number = index + 1;
        const complete = number < current;
        const active = number === current;
        return (
          <div key={step} className="flex min-w-0 flex-1 items-center gap-2">
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
                active && "bg-primary text-primary-foreground",
                complete && "bg-primary/10 text-primary",
                !active && !complete && "bg-muted text-muted-foreground",
              )}
            >
              {complete ? <Check className="size-3.5" /> : number}
            </span>
            <span
              className={cn(
                "hidden text-xs font-medium sm:block",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {step}
            </span>
            {index < steps.length - 1 ? <div className="h-px flex-1 bg-border" /> : null}
          </div>
        );
      })}
    </div>
  );
}
