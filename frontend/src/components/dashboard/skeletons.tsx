export function EventHeaderSkeleton() {
  return (
    <div className="border-b border-border bg-card/60">
      <div className="mx-auto w-full max-w-7xl space-y-4 px-5 py-5 md:px-8">
        <div className="h-3 w-48 animate-pulse rounded bg-muted" />
        <div className="h-6 w-72 animate-pulse rounded bg-muted" />
        <div className="flex gap-3">
          <div className="h-8 w-20 animate-pulse rounded bg-muted" />
          <div className="h-8 w-20 animate-pulse rounded bg-muted" />
          <div className="h-8 w-20 animate-pulse rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}

export function EventRowSkeleton() {
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
      </div>
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
        <div className="h-32 animate-pulse rounded-xl border border-border bg-card" />
      </div>
    </div>
  );
}
