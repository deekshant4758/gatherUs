import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, ApiError } from "@/lib/api";
import type { PublicEvent as PublicEventType, RegistrationState } from "@/lib/types";
import { EventPageView } from "@/components/public/EventPageView";
import { Brand } from "@/components/Brand";
import { buttonClass, Spinner } from "@/components/ui";

type PublicEventResponse = {
  event: PublicEventType;
  registration: RegistrationState;
};

export default function PublicEvent() {
  const { slug } = useParams();
  const [data, setData] = useState<PublicEventResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (!slug) return;
    let cancelled = false;
    api<PublicEventResponse>(`/api/public/events/${slug}`, { auth: "none" })
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "This event page is not available.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!data) return;
    const previous = document.title;
    document.title = `${data.event.name} · GatherUs`;
    return () => {
      document.title = previous;
    };
  }, [data]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
          <Spinner className="size-6" />
          Opening the event page…
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-5 text-center">
        <Brand />
        <p className="mt-10 font-mono text-xs uppercase tracking-[0.2em] text-primary">Event unavailable</p>
        <h1 className="mt-3 max-w-lg font-serif text-4xl tracking-tight">This page isn’t open right now.</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          {error ||
            "The event may be a draft, unpublished, cancelled or taken down. Check the link with the organizer."}
        </p>
        <Link to="/" className={buttonClass({ className: "mt-7" })}>
          Back to GatherUs
        </Link>
      </div>
    );
  }

  return <EventPageView event={data.event} registration={data.registration} />;
}
