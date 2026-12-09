import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Loader2, Mail, Ticket as TicketIcon } from "lucide-react";
import type { FormField, PublicEvent, RegistrationState } from "@/lib/types";
import { api, ApiError } from "@/lib/api";
import { buildInitialValues, fieldOptions, validateFields } from "@/lib/validation";
import { formatDateRange, formatTimeRange } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Alert, DatePicker, Field, Input, Select, Textarea } from "@/components/ui";

export function DynamicFields({
  fields,
  values,
  errors,
  onChange,
  disabled,
}: {
  fields: FormField[];
  values: Record<string, unknown>;
  errors: Record<string, string>;
  onChange: (fieldId: string, value: unknown) => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const options = fieldOptions(field);
        const isConsent = field.type === "CHECKBOX" && options.length === 0;
        const wide = field.type === "LONG_TEXT" || field.type === "RADIO" || field.type === "CHECKBOX";
        const value = values[field.id];
        const id = `field-${field.id}`;

        if (isConsent) {
          const checked = Boolean(value);
          return (
            <Field
              key={field.id}
              className="sm:col-span-2"
              error={errors[field.id]}
              hint={field.helpText}
            >
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20",
                  checked
                    ? "border-primary/40 bg-primary/[0.04]"
                    : errors[field.id]
                      ? "border-destructive/40 bg-destructive/[0.02]"
                      : "border-border hover:bg-muted/40",
                  disabled && "cursor-not-allowed opacity-70",
                )}
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={(changeEvent) => onChange(field.id, changeEvent.target.checked)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-px grid size-4.5 shrink-0 place-items-center rounded border transition-colors",
                    checked ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card",
                  )}
                >
                  {checked ? <Check className="size-3" strokeWidth={3} /> : null}
                </span>
                <span className="min-w-0 text-sm leading-relaxed">
                  {field.label}
                  {field.required ? <span className="ml-0.5 text-destructive">*</span> : null}
                </span>
              </label>
            </Field>
          );
        }

        return (
          <Field
            key={field.id}
            className={wide ? "sm:col-span-2" : undefined}
            label={field.label}
            htmlFor={id}
            required={field.required}
            hint={field.helpText}
            error={errors[field.id]}
          >
            {field.type === "LONG_TEXT" ? (
              <Textarea
                id={id}
                value={String(value ?? "")}
                onChange={(event) => onChange(field.id, event.target.value)}
                placeholder={field.placeholder ?? ""}
                disabled={disabled}
                rows={3}
              />
            ) : field.type === "DROPDOWN" ? (
              <Select
                id={id}
                value={String(value ?? "")}
                onChange={(nextValue) => onChange(field.id, nextValue)}
                disabled={disabled}
                placeholder={field.placeholder || "Choose an option"}
                options={[
                  { value: "", label: field.placeholder || "Choose an option" },
                  ...options.map((option) => ({ value: option, label: option })),
                ]}
              />
            ) : field.type === "RADIO" ? (
              <div className="flex flex-wrap gap-2">
                {options.map((option) => {
                  const selected = value === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={disabled}
                      onClick={() => onChange(field.id, option)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-sm transition-colors",
                        selected
                          ? "border-primary bg-primary/[0.06] font-medium text-foreground ring-1 ring-primary/20"
                          : "border-border text-muted-foreground hover:bg-muted/50",
                        disabled && "cursor-not-allowed opacity-70",
                      )}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            ) : field.type === "CHECKBOX" && options.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {options.map((option) => {
                  const selected = Array.isArray(value) && value.includes(option);
                  return (
                    <label
                      key={option}
                      className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-muted/40"
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={disabled}
                        onChange={() => {
                          const current = Array.isArray(value) ? value.map(String) : [];
                          onChange(
                            field.id,
                            selected ? current.filter((item) => item !== option) : [...current, option],
                          );
                        }}
                        className="size-4 accent-primary"
                      />
                      {option}
                    </label>
                  );
                })}
              </div>
            ) : field.type === "DATE" ? (
              <DatePicker
                id={id}
                aria-label={field.label}
                value={String(value ?? "")}
                onChange={(nextValue) => onChange(field.id, nextValue)}
                placeholder={field.placeholder || "Choose a date"}
                disabled={disabled}
              />
            ) : (
              <Input
                id={id}
                type={
                  field.type === "EMAIL"
                    ? "email"
                    : field.type === "PHONE"
                      ? "tel"
                      : field.type === "NUMBER"
                        ? "number"
                        : "text"
                }
                value={String(value ?? "")}
                onChange={(event) => onChange(field.id, event.target.value)}
                placeholder={field.placeholder ?? ""}
                disabled={disabled}
                min={field.type === "NUMBER" ? (field.minNumber ?? undefined) : undefined}
                max={field.type === "NUMBER" ? (field.maxNumber ?? undefined) : undefined}
                minLength={field.minLength ?? undefined}
                maxLength={field.maxLength ?? undefined}
              />
            )}
          </Field>
        );
      })}
    </div>
  );
}

export function RegistrationForm({
  event,
  registration,
  preview = false,
}: {
  event: PublicEvent;
  registration: RegistrationState;
  preview?: boolean;
}) {
  const navigate = useNavigate();
  const availableTickets = event.tickets.filter((ticket) => ticket.remaining > 0);
  const [ticketId, setTicketId] = useState(event.tickets[0]?.id ?? "");
  const [values, setValues] = useState<Record<string, unknown>>(() => buildInitialValues(event.fields));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setValues(buildInitialValues(event.fields));
  }, [event.fields]);

  useEffect(() => {
    if (!event.tickets.some((ticket) => ticket.id === ticketId && ticket.remaining > 0)) {
      setTicketId(availableTickets[0]?.id ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.tickets]);

  const selectedTicket = useMemo(
    () => event.tickets.find((ticket) => ticket.id === ticketId),
    [event.tickets, ticketId],
  );

  async function handleSubmit(submitEvent: React.FormEvent) {
    submitEvent.preventDefault();
    if (preview) return;
    setSubmitError("");
    const nextErrors = validateFields(event.fields, values);
    if (!ticketId && availableTickets.length > 0) {
      setSubmitError("Choose a ticket category.");
      return;
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstField = event.fields.find((field) => nextErrors[field.id]);
      if (firstField) {
        document.getElementById(`field-${firstField.id}`)?.focus();
      }
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const data = await api<{ code: string; emailSent?: boolean }>(
        `/api/public/events/${event.slug}/register`,
        {
          method: "POST",
          auth: "none",
          body: {
            ticketId,
            answers: values,
            website: "",
          },
        },
      );
      navigate(`/ticket/${data.code}?new=1&email=${data.emailSent ? "1" : "0"}`);
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : "Could not complete your registration. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {preview ? (
        <Alert variant="info">
          Preview mode — the form is disabled. Publish the event to start accepting registrations.
        </Alert>
      ) : null}
      {submitError ? <Alert>{submitError}</Alert> : null}

      <div>
        <p className="text-sm font-medium">Choose your pass</p>
        <p className="mt-1 text-xs text-muted-foreground">Every ticket for this event is free.</p>
        <div className="mt-3 grid gap-2">
          {event.tickets.map((ticket) => {
            const soldOut = ticket.remaining <= 0;
            const selected = ticket.id === ticketId;
            return (
              <label
                key={ticket.id}
                className={cn(
                  "flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3.5 transition-colors",
                  selected && !soldOut
                    ? "border-primary bg-primary/[0.04] ring-1 ring-primary/20"
                    : "border-border hover:bg-muted/40",
                  soldOut && "cursor-not-allowed opacity-55",
                )}
              >
                <span className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="ticket"
                    value={ticket.id}
                    checked={selected}
                    disabled={soldOut || preview}
                    onChange={() => setTicketId(ticket.id)}
                    className="mt-1 size-4 accent-primary"
                  />
                  <span>
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {ticket.name}
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        Free
                      </span>
                    </span>
                    {ticket.description ? (
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                        {ticket.description}
                      </span>
                    ) : null}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 text-right text-[11px]",
                    soldOut ? "font-medium text-destructive" : "text-muted-foreground",
                  )}
                >
                  {soldOut ? "Sold out" : `${ticket.remaining} left`}
                </span>
              </label>
            );
          })}
          {event.tickets.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              Registration categories will appear here once the organizer adds them.
            </p>
          ) : null}
        </div>
      </div>

      <div className="border-t border-border pt-5">
        <p className="text-sm font-medium">Your details</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Fields marked with <span className="text-destructive">*</span> are required.
        </p>
        <div className="mt-4">
          <DynamicFields
            fields={event.fields}
            values={values}
            errors={errors}
            onChange={(fieldId, value) => {
              setValues((current) => ({ ...current, [fieldId]: value }));
              setErrors((current) => {
                if (!current[fieldId]) return current;
                const next = { ...current };
                delete next[fieldId];
                return next;
              });
            }}
            disabled={preview || submitting}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={preview || submitting || !registration.open || event.tickets.length === 0}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        style={{ backgroundColor: "var(--event-primary)" }}
      >
        {submitting ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        {submitting ? "Reserving your seat…" : "Reserve my free seat"}
      </button>

      <p className="flex items-start justify-center gap-1.5 text-center text-[11px] leading-relaxed text-muted-foreground">
        <Mail className="mt-0.5 size-3 shrink-0" />
        Your ticket and QR code appear right after you register. No payment is required.
      </p>

      {selectedTicket ? (
        <div className="flex items-center justify-center gap-1.5 border-t border-border pt-3 text-[11px] text-muted-foreground">
          <TicketIcon className="size-3" />
          {selectedTicket.name} · {formatDateRange(event.startsAt, event.endsAt)} ·{" "}
          {formatTimeRange(event.startsAt, event.endsAt)} UTC
        </div>
      ) : null}
    </form>
  );
}
