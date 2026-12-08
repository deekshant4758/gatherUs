import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/Brand";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 text-center">
      <Brand />
      <p className="mt-12 font-mono text-xs uppercase tracking-[0.2em] text-primary">404</p>
      <h1 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">This page left the venue.</h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
        The link may be wrong or the event page may have been unpublished. Let’s get you back to
        somewhere useful.
      </p>
      <Link to="/" className={buttonClass({ className: "mt-8" })}>
        <ArrowLeft className="size-4" />
        Back to GatherUs
      </Link>
    </div>
  );
}
