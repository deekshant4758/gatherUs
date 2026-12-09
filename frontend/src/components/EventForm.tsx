import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, Globe2, MapPin, Video } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api, ApiError, assetUrl } from "@/lib/api";
import type { EventDetail } from "@/lib/types";
import {
  CATEGORY_OPTIONS,
  combineDateAndTime,
  formatDate,
  toDateInput,
  toTimeInput,
} from "@/lib/format";
import { cn } from "@/lib/cn";
import { ImageUpload } from "@/components/ImageUpload";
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
  Select,
  Textarea,
  TimeInput,
} from "@/components/ui";
import { PageContainer, ProgressSteps } from "@/components/dashboard/common";

type EventFormProps = {
  mode: "create" | "edit";
  initial?: EventDetail;
};

export function EventForm({ mode, initial }: EventFormProps) {
  const { organization } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? "Conference");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [date, setDate] = useState(toDateInput(initial?.startsAt));
  const [startTime, setStartTime] = useState(initial ? toTimeInput(initial.startsAt) : "09:00");
  const [endTime, setEndTime] = useState(initial ? toTimeInput(initial.endsAt) : "17:00");
  const [venue, setVenue] = useState(initial?.venue ?? "");
  const [format, setFormat] = useState<"IN_PERSON" | "ONLINE">(initial?.format ?? "IN_PERSON");
  const [organizerName, setOrganizerName] = useState(initial?.organizerName ?? organization?.name ?? "");
  const [contactEmail, setContactEmail] = useState(initial?.contactEmail ?? organization?.email ?? "");
  const [contactPhone, setContactPhone] = useState(initial?.contactPhone ?? organization?.phone ?? "");
  const [bannerUrl, setBannerUrl] = useState<string | null>(initial?.bannerUrl ?? null);
  const [logoUrl, setLogoUrl] = useState<string | null>(initial?.logoUrl ?? null);
  const [promoVideoUrl, setPromoVideoUrl] = useState(initial?.promoVideoUrl ?? "");
  const [maxRegistrations, setMaxRegistrations] = useState(String(initial?.maxRegistrations ?? 100));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const capacity = Number(maxRegistrations) || 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (!date) {
      setError("Choose a date for the event.");
      return;
    }
    const startsAt = combineDateAndTime(date, startTime || "09:00");
    const endsAt = combineDateAndTime(date, endTime || "17:00");
    if (new Date(endsAt) <= new Date(startsAt)) {
      setError("The end time must be after the start time.");
      return;
    }
    if (capacity < 1) {
      setError("Set a maximum of at least 1 registration.");
      return;
    }
    if (mode === "edit" && initial && capacity < initial.registrationCount) {
      setError(`This event already has ${initial.registrationCount} registrations. The maximum cannot be lower.`);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        description: description.trim(),
        startsAt,
        endsAt,
        venue: venue.trim(),
        format,
        organizerName: organizerName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        bannerUrl,
        logoUrl,
        promoVideoUrl: promoVideoUrl.trim(),
        maxRegistrations: capacity,
      };
      if (mode === "create") {
        const data = await api<{ event: EventDetail }>("/api/events", {
          method: "POST",
          body: payload,
        });
        navigate(`/dashboard/events/${data.event.id}/page?created=1`);
      } else if (initial) {
        await api<{ event: EventDetail }>(`/api/events/${initial.id}`, {
          method: "PATCH",
          body: payload,
        });
        navigate(`/dashboard/events/${initial.id}`);
      }
    } catch (submitError) {
      setError(
        submitError instanceof ApiError ? submitError.message : "Could not save the event. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContainer>
      <div className="flex flex-col gap-3">
        <Link to={mode === "edit" && initial ? `/dashboard/events/${initial.id}` : "/dashboard/events"} className="text-xs font-medium text-muted-foreground hover:text-foreground">
          Events <span className="mx-1.5 text-border">/</span>{" "}
          <span className="text-foreground">{mode === "create" ? "New event" : initial?.name}</span>
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {mode === "create" ? "Start with the essentials" : "Event details"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              These details appear across the public page, the ticket and every confirmation email.
            </p>
          </div>
          <span className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground">
            {mode === "create" ? "Step 1 of 5" : "Editing details"}
          </span>
        </div>
        <div className="mt-3">
          <ProgressSteps current={1} />
        </div>
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.7fr_1fr]">
        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-5">
          {error ? <Alert>{error}</Alert> : null}

          <Card>
            <CardHeader>
              <CardTitle>Event details</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-[1.5fr_1fr]">
                <Field label="Event title" htmlFor="event-name" required>
                  <Input
                    id="event-name"
                    placeholder="Signal Summit 2027"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    minLength={2}
                    maxLength={120}
                    required
                  />
                </Field>
                <Field label="Category" htmlFor="event-category">
                  <Select
                    id="event-category"
                    value={category}
                    onChange={setCategory}
                    options={CATEGORY_OPTIONS.map((option) => ({ value: option, label: option }))}
                  />
                </Field>
              </div>
              <Field
                label="Description"
                htmlFor="event-description"
                hint="A short paragraph. You can write the longer story in the page builder."
              >
                <Textarea
                  id="event-description"
                  placeholder="A one-day gathering for the people shaping the future of technology."
                  rows={4}
                  maxLength={5000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>When & where</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Date" htmlFor="event-date" required className="sm:col-span-2">
                  <DatePicker
                    id="event-date"
                    aria-label="Event date"
                    value={date}
                    onChange={setDate}
                    placeholder="Choose a date"
                  />
                </Field>
                <Field label="Starts" htmlFor="event-start" required>
                  <TimeInput
                    id="event-start"
                    value={startTime}
                    onChange={(event) => setStartTime(event.target.value)}
                    required
                  />
                </Field>
                <Field label="Ends" htmlFor="event-end" required>
                  <TimeInput
                    id="event-end"
                    value={endTime}
                    onChange={(event) => setEndTime(event.target.value)}
                    required
                  />
                </Field>
              </div>
              <p className="-mt-1 text-xs leading-relaxed text-muted-foreground">
                Times are in UTC (Coordinated Universal Time) and are shown the same way to every guest,
                wherever they are.
              </p>

              <div>
                <p className="mb-2 text-sm font-medium">Event format</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { value: "IN_PERSON" as const, label: "In person", icon: MapPin, hint: "A venue guests can walk into" },
                    { value: "ONLINE" as const, label: "Online", icon: Globe2, hint: "Join from anywhere" },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setFormat(option.value)}
                      className={cn(
                        "flex items-start gap-3 rounded-lg border p-3.5 text-left transition-colors",
                        format === option.value
                          ? "border-primary/40 bg-primary/[0.04] ring-1 ring-primary/20"
                          : "border-border hover:bg-muted/40",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 grid size-8 shrink-0 place-items-center rounded-md",
                          format === option.value ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                        )}
                      >
                        <option.icon className="size-4" />
                      </span>
                      <span>
                        <span className="block text-sm font-medium">{option.label}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">{option.hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <Field
                label={format === "ONLINE" ? "Where does it happen?" : "Venue"}
                htmlFor="event-venue"
                hint={format === "ONLINE" ? "Add the platform or a short note for attendees." : "Include the venue name and address."}
              >
                <Input
                  id="event-venue"
                  placeholder={format === "ONLINE" ? "Live on Zoom" : "The Foundry, 315 Wythe Ave, Brooklyn, NY"}
                  value={venue}
                  onChange={(event) => setVenue(event.target.value)}
                  maxLength={300}
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Organizer & contact</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-3">
              <Field label="Organizer" htmlFor="event-organizer" required>
                <Input
                  id="event-organizer"
                  value={organizerName}
                  onChange={(event) => setOrganizerName(event.target.value)}
                  required
                  maxLength={120}
                />
              </Field>
              <Field label="Contact email" htmlFor="event-contact" required>
                <Input
                  id="event-contact"
                  type="email"
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                  required
                />
              </Field>
              <Field label="Contact phone" htmlFor="event-phone" optional>
                <Input
                  id="event-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(event) => setContactPhone(event.target.value)}
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Media</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <ImageUpload
                label="Event banner"
                hint="Wide images work best. Recommended 1600 × 900."
                value={bannerUrl}
                onChange={setBannerUrl}
                aspect="banner"
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <ImageUpload
                  label="Event logo"
                  hint="A square mark for the page header."
                  value={logoUrl}
                  onChange={setLogoUrl}
                  aspect="logo"
                  maxDimension={800}
                />
                <Field
                  label="Promotional video"
                  htmlFor="event-video"
                  optional
                  hint="A YouTube or Vimeo link. Shown on the page when set."
                >
                  <div className="relative">
                    <Video className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="event-video"
                      type="url"
                      placeholder="https://youtube.com/watch?v=…"
                      className="pl-9"
                      value={promoVideoUrl}
                      onChange={(event) => setPromoVideoUrl(event.target.value)}
                    />
                  </div>
                </Field>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Capacity</CardTitle>
            </CardHeader>
            <CardContent>
              <Field
                label="Maximum registrations"
                htmlFor="event-capacity"
                hint="A hard cap across every ticket category. You can split seats in the tickets step."
              >
                <Input
                  id="event-capacity"
                  type="number"
                  min={1}
                  max={100000}
                  value={maxRegistrations}
                  onChange={(event) => setMaxRegistrations(event.target.value)}
                  className="max-w-48"
                />
              </Field>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
            <Link
              to={mode === "edit" && initial ? `/dashboard/events/${initial.id}` : "/dashboard/events"}
              className={buttonClass({ variant: "ghost", size: "sm" })}
            >
              Cancel
            </Link>
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving…"
                : mode === "create"
                  ? "Create & design page"
                  : "Save changes"}
              {!saving ? <ArrowRight className="size-4" /> : null}
            </Button>
          </div>
        </form>

        <aside className="sticky top-6 hidden flex-col gap-4 lg:flex">
          <Card>
            <CardHeader>
              <CardTitle>Your event at a glance</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="overflow-hidden rounded-lg border border-border">
                <div className="relative h-28 bg-muted">
                  {bannerUrl ? (
                    <img src={assetUrl(bannerUrl)} alt="" className="size-full object-cover" />
                  ) : (
                    <div className="size-full bg-gradient-to-br from-primary/20 via-primary/5 to-amber-100" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <p className="absolute inset-x-3 bottom-2 truncate font-serif text-lg font-semibold text-white">
                    {name || "Your event title"}
                  </p>
                </div>
                <div className="space-y-2 p-3 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1.5">
                    <CalendarDays className="size-3.5" />
                    {date ? formatDate(combineDateAndTime(date, startTime || "09:00")) : "Choose a date"}
                  </p>
                  <p className="flex items-center gap-1.5">
                    {format === "ONLINE" ? <Globe2 className="size-3.5" /> : <MapPin className="size-3.5" />}
                    <span className="truncate">{venue || "Venue to be announced"}</span>
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-border pt-4">
                <div>
                  <p className="text-lg font-semibold">{capacity || "—"}</p>
                  <p className="text-xs text-muted-foreground">max registrations</p>
                </div>
                <div>
                  <p className="text-lg font-semibold">{format === "ONLINE" ? "Online" : "In person"}</p>
                  <p className="text-xs text-muted-foreground">event format</p>
                </div>
              </div>
              <p className="rounded-md bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
                Next you’ll design the public page, then choose the registration fields and ticket
                categories before publishing.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </PageContainer>
  );
}
