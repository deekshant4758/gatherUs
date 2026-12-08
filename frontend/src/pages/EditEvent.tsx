import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, ApiError } from "@/lib/api";
import type { EventDetail } from "@/lib/types";
import { buttonClass, LoadingBlock } from "@/components/ui";
import { PageContainer } from "@/components/dashboard/common";
import { EventForm } from "@/components/EventForm";

export default function EditEvent() {
  const { id } = useParams();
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
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "Could not load the event.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <PageContainer>
        <LoadingBlock label="Loading event details…" />
      </PageContainer>
    );
  }

  if (error || !event) {
    return (
      <PageContainer>
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-sm text-muted-foreground">{error || "Event not found."}</p>
          <Link to="/dashboard/events" className={buttonClass({ variant: "outline", size: "sm", className: "mt-4" })}>
            Back to events
          </Link>
        </div>
      </PageContainer>
    );
  }

  return <EventForm mode="edit" initial={event} />;
}
