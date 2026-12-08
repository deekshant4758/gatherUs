import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Eye, ExternalLink } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { EventDetail, PublicEvent } from "@/lib/types";
import { previewRegistrationState } from "@/lib/registration";
import { buttonClass, Spinner } from "@/components/ui";
import { Brand } from "@/components/Brand";
import { EventPageView } from "@/components/public/EventPageView";

export default function PreviewEvent() {
  const { id } = useParams();
  const { organization } = useAuth();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api<{ event: EventDetail }>(`/api/events/${id}`)
      .then((data) => {
        if (!cancelled) setEvent(data.event);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "Could not load the preview.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!event) return;
    const previous = document.title;
    document.title = `Preview · ${event.name}`;
    return () => {
      document.title = previous;
    };
  }, [event]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Spinner className="size-6" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-5 text-center">
        <Brand />
        <p className="mt-8 text-sm text-muted-foreground">{error || "Event not found."}</p>
        <Link to="/dashboard/events" className={buttonClass({ className: "mt-4" })}>
          Back to events
        </Link>
      </div>
    );
  }

  const publicEvent: PublicEvent = {
    id: event.id,
    name: event.name,
    slug: event.slug,
    description: event.description,
    category: event.category,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    venue: event.venue,
    format: event.format,
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    bannerUrl: event.bannerUrl,
    logoUrl: event.logoUrl,
    promoVideoUrl: event.promoVideoUrl,
    maxRegistrations: event.maxRegistrations,
    registrationCount: event.registrationCount,
    registrationStartAt: event.registrationStartAt,
    registrationEndAt: event.registrationEndAt,
    theme: event.theme,
    org: {
      id: event.orgId,
      name: organization?.name ?? event.organizerName,
      logoUrl: organization?.logoUrl ?? null,
      description: organization?.description ?? null,
    },
    sections: event.sections.filter((section) => section.isVisible),
    fields: event.fields,
    tickets: event.tickets.map((ticket) => ({
      id: ticket.id,
      name: ticket.name,
      description: ticket.description,
      remaining: Math.max(0, ticket.quantity - ticket.booked),
    })),
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#191a23] px-4 py-2.5 text-white">
        <div className="flex items-center gap-2 text-xs">
          <Eye className="size-3.5 text-white/60" />
          <span className="font-medium">Preview mode</span>
          <span className="hidden text-white/50 sm:inline">
            · Registration is disabled until the event is published.
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {event.status === "PUBLISHED" ? (
            <a
              href={`/event/${event.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-white/70 hover:text-white"
            >
              Open live page
              <ExternalLink className="size-3" />
            </a>
          ) : null}
          <Link
            to={`/dashboard/events/${event.id}/page`}
            className="inline-flex items-center gap-1 rounded-md border border-white/20 px-2.5 py-1.5 font-medium hover:bg-white/10"
          >
            <ArrowLeft className="size-3" />
            Back to builder
          </Link>
        </div>
      </div>
      <EventPageView event={publicEvent} registration={previewRegistrationState(event)} preview />
    </div>
  );
}
