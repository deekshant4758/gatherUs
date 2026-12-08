import { Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";

export function Brand({
  className,
  to = "/",
  compact = false,
}: {
  className?: string;
  to?: string;
  compact?: boolean;
}) {
  return (
    <Link to={to} className={cn("flex items-center gap-2.5", className)}>
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-xs">
        <Ticket className="size-5" />
      </span>
      {!compact ? <span className="text-lg font-semibold tracking-tight">GatherUs</span> : null}
    </Link>
  );
}
