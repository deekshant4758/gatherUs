import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ClipboardList,
  ExternalLink,
  GripVertical,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { EventDetail, FieldType, FormField } from "@/lib/types";
import { buildInitialValues } from "@/lib/validation";
import { FIELD_LABELS, FIELD_PRESETS, FIELD_TYPES } from "@/lib/fields";
import { cn } from "@/lib/cn";
import {
  Alert,
  Badge,
  Button,
  buttonClass,
  Field,
  Input,
  LoadingBlock,
  Select,
  Switch,
  Textarea,
} from "@/components/ui";
import { EventWorkspaceHeader, PageContainer } from "@/components/dashboard/common";
import { EventHeaderSkeleton } from "@/components/dashboard/skeletons";
import { DynamicFields } from "@/components/public/RegistrationForm";

type DraftField = FormField & { isNew?: boolean };

function newField(type: FieldType, label?: string): DraftField {
  const options = type === "DROPDOWN" || type === "RADIO" || type === "CHECKBOX" ? ["Option 1", "Option 2"] : [];
  return {
    id: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    key: "",
    label: label ?? FIELD_LABELS[type],
    type,
    systemKey: null,
    required: false,
    placeholder: null,
    helpText: null,
    options,
    minLength: null,
    maxLength: null,
    minNumber: null,
    maxNumber: null,
    position: 0,
    isNew: true,
  };
}

export default function FormBuilder() {
  const { id } = useParams();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fields, setFields] = useState<DraftField[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [addType, setAddType] = useState<FieldType>("SHORT_TEXT");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [previewValues, setPreviewValues] = useState<Record<string, unknown>>({});

  function hydrate(next: EventDetail) {
    const nextFields = next.fields
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((field) => ({ ...field, options: Array.isArray(field.options) ? [...field.options] : [] }));
    setFields(nextFields);
    setSelectedId(nextFields[0]?.id ?? "");
    setPreviewValues(buildInitialValues(nextFields));
    setDirty(false);
    setSaved(false);
  }

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api<{ event: EventDetail }>(`/api/events/${id}`)
      .then((data) => {
        if (cancelled) return;
        setEvent(data.event);
        hydrate(data.event);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "Could not load the form.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const fieldIds = fields.map((field) => field.id).join(",");
  useEffect(() => {
    setPreviewValues(buildInitialValues(fields));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldIds]);

  const selected = fields.find((field) => field.id === selectedId);
  const requiredCount = fields.filter((field) => field.required).length;

  function markDirty() {
    setDirty(true);
    setSaved(false);
  }

  function updateField(patch: Partial<DraftField>) {
    if (!selected) return;
    setFields((current) => current.map((field) => (field.id === selected.id ? { ...field, ...patch } : field)));
    markDirty();
  }

  function addCustomField(type: FieldType, label?: string, preset?: Partial<DraftField>) {
    const field = { ...newField(type, label), ...preset };
    setFields((current) => [...current, field]);
    setSelectedId(field.id);
    markDirty();
  }

  function removeField(fieldId: string) {
    const field = fields.find((item) => item.id === fieldId);
    if (!field) return;
    if (field.systemKey) {
      setError("Name, email and phone are core fields used by the ticket and confirmation email, so they can’t be removed.");
      return;
    }
    setError("");
    setFields((current) => current.filter((item) => item.id !== fieldId));
    if (selectedId === fieldId) setSelectedId(fields.find((item) => item.id !== fieldId)?.id ?? "");
    markDirty();
  }

  function moveField(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    setFields((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    markDirty();
  }

  function handleDrop(targetIndex: number) {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    setFields((current) => {
      const next = [...current];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setDragIndex(null);
    markDirty();
  }

  const optionsText = useMemo(() => {
    if (!selected?.options) return "";
    return selected.options.join("\n");
  }, [selected]);

  async function handleSave() {
    if (!event) return;
    setError("");
    for (const field of fields) {
      if (!field.label.trim()) {
        setError("Every field needs a label.");
        return;
      }
      if (["DROPDOWN", "RADIO"].includes(field.type)) {
        const options = (field.options ?? []).map((option) => option.trim()).filter(Boolean);
        if (options.length === 0) {
          setError(`${field.label} needs at least one option.`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const payload = fields.map((field) => ({
        ...(field.isNew ? {} : { id: field.id }),
        label: field.label.trim(),
        type: field.type,
        systemKey: field.systemKey,
        required: field.required,
        placeholder: field.placeholder?.trim() || null,
        helpText: field.helpText?.trim() || null,
        options: (field.options ?? []).map((option) => option.trim()).filter(Boolean),
        minLength: field.minLength,
        maxLength: field.maxLength,
        minNumber: field.minNumber,
        maxNumber: field.maxNumber,
      }));
      const data = await api<{ event: EventDetail }>(`/api/events/${event.id}/form`, {
        method: "PUT",
        body: { fields: payload },
      });
      setEvent(data.event);
      hydrate(data.event);
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof ApiError ? saveError.message : "Could not save the form.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <>
        <EventHeaderSkeleton />
        <PageContainer>
          <LoadingBlock label="Opening the form builder…" />
        </PageContainer>
      </>
    );
  }

  if (!event) {
    return (
      <PageContainer>
        <Alert>{error || "Event not found."}</Alert>
      </PageContainer>
    );
  }

  return (
    <>
      <EventWorkspaceHeader event={event} />
      <div className="mx-auto w-full max-w-[1500px] px-5 py-7 md:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <ClipboardList className="size-3.5" />
              Registration form
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Ask only what you need</h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              This form appears automatically on the public page after a guest chooses a ticket. Build
              the questions once; validation runs in the browser and on the server.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {saved ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="size-3.5" />
                Saved
              </span>
            ) : dirty ? (
              <span className="text-xs text-muted-foreground">Unsaved changes</span>
            ) : null}
            <Link
              to={`/dashboard/events/${event.id}/preview`}
              className={buttonClass({ variant: "outline", size: "sm" })}
            >
              <ExternalLink className="size-3.5" />
              Preview form
            </Link>
            <Button size="sm" onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving…" : "Save form"}
            </Button>
          </div>
        </div>

        {error ? <Alert className="mt-4">{error}</Alert> : null}
        {saved ? <Alert className="mt-4" variant="success">The registration form is updated.</Alert> : null}

        <div className="mt-5 grid items-start gap-4 xl:grid-cols-12">
          <aside className="min-w-0 xl:col-span-3">
            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-3 py-3">
                <div>
                  <p className="text-xs font-semibold">Form fields</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {fields.length} fields · {requiredCount} required
                  </p>
                </div>
                <Badge variant="secondary">{fields.length}</Badge>
              </div>
              <div className="p-2">
                {fields.map((field, index) => (
                  <div
                    key={field.id}
                    draggable
                    onDragStart={() => setDragIndex(index)}
                    onDragOver={(dragEvent) => dragEvent.preventDefault()}
                    onDrop={() => handleDrop(index)}
                    className={cn(
                      "flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-2 text-xs transition-colors",
                      selectedId === field.id
                        ? "bg-accent font-medium text-foreground"
                        : "text-muted-foreground hover:bg-muted/50",
                      dragIndex === index && "opacity-50",
                    )}
                    onClick={() => setSelectedId(field.id)}
                  >
                    <span className="cursor-grab text-muted-foreground/50" title="Drag to reorder">
                      <GripVertical className="size-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{field.label || "Untitled field"}</span>
                      <span className="block text-[10px] font-normal text-muted-foreground">
                        {FIELD_LABELS[field.type]}
                        {field.required ? " · required" : ""}
                      </span>
                    </span>
                    {field.systemKey ? (
                      <span title="Core field">
                        <Lock className="size-3 text-muted-foreground/60" />
                      </span>
                    ) : null}
                    <div className="flex flex-col">
                      <button
                        type="button"
                        aria-label="Move field up"
                        onClick={(clickEvent) => {
                          clickEvent.stopPropagation();
                          moveField(index, -1);
                        }}
                        disabled={index === 0}
                        className="rounded p-0.5 hover:bg-background disabled:opacity-25"
                      >
                        <ArrowUp className="size-2.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move field down"
                        onClick={(clickEvent) => {
                          clickEvent.stopPropagation();
                          moveField(index, 1);
                        }}
                        disabled={index === fields.length - 1}
                        className="rounded p-0.5 hover:bg-background disabled:opacity-25"
                      >
                        <ArrowDown className="size-2.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-border p-3">
                <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Add a field</p>
                <div className="mt-2 flex gap-1.5">
                  <Select
                    aria-label="New field type"
                    value={addType}
                    onChange={(changeEvent) => setAddType(changeEvent.target.value as FieldType)}
                    className="h-8 text-[11px]"
                  >
                    {FIELD_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </Select>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 px-2"
                    onClick={() => addCustomField(addType)}
                    aria-label="Add field"
                  >
                    <Plus className="size-3.5" />
                  </Button>
                </div>
                <p className="mt-4 text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                  Common fields
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {FIELD_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        addCustomField(preset.type, preset.label, {
                          options: preset.options ?? [],
                          minNumber: preset.minNumber ?? null,
                          maxNumber: preset.maxNumber ?? null,
                          placeholder: preset.placeholder ?? null,
                          required: preset.required ?? false,
                        })
                      }
                      className="rounded-full border border-border px-2 py-1 text-[10px] text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <section className="min-w-0 xl:col-span-4">
            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="text-xs font-semibold">Field settings</p>
                {selected ? (
                  <button
                    type="button"
                    onClick={() => removeField(selected.id)}
                    disabled={Boolean(selected.systemKey)}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="size-3" />
                    Delete
                  </button>
                ) : null}
              </div>
              <div className="flex flex-col gap-4 p-4">
                {!selected ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">Select a field to edit it.</p>
                ) : (
                  <>
                    {selected.systemKey ? (
                      <div className="flex items-start gap-2 rounded-md bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
                        <Lock className="mt-0.5 size-3.5 shrink-0" />
                        <span>
                          This is a core field. It powers the confirmation email and ticket, so its type
                          can’t change and it can’t be removed.
                        </span>
                      </div>
                    ) : null}

                    <Field label="Label" htmlFor="field-label" required>
                      <Input
                        id="field-label"
                        value={selected.label}
                        maxLength={80}
                        onChange={(changeEvent) => updateField({ label: changeEvent.target.value })}
                      />
                    </Field>

                    <Field label="Field type" htmlFor="field-type">
                      <Select
                        id="field-type"
                        value={selected.type}
                        disabled={Boolean(selected.systemKey)}
                        onChange={(changeEvent) =>
                          updateField({
                            type: changeEvent.target.value as FieldType,
                            options: ["DROPDOWN", "RADIO", "CHECKBOX"].includes(changeEvent.target.value)
                              ? selected.options?.length
                                ? selected.options
                                : ["Option 1", "Option 2"]
                              : [],
                          })
                        }
                      >
                        {FIELD_TYPES.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </Select>
                    </Field>

                    <Switch
                      checked={selected.required}
                      onChange={(checked) => updateField({ required: checked })}
                      label="Required"
                      description={
                        selected.systemKey === "name" || selected.systemKey === "email"
                          ? "Name and email are always required."
                          : "Guests must answer before they can register."
                      }
                      disabled={selected.systemKey === "name" || selected.systemKey === "email"}
                    />

                    <Field label="Placeholder" htmlFor="field-placeholder" optional>
                      <Input
                        id="field-placeholder"
                        value={selected.placeholder ?? ""}
                        maxLength={120}
                        placeholder="Hint shown inside the field"
                        onChange={(changeEvent) => updateField({ placeholder: changeEvent.target.value })}
                      />
                    </Field>

                    <Field label="Helper text" htmlFor="field-help" optional>
                      <Input
                        id="field-help"
                        value={selected.helpText ?? ""}
                        maxLength={200}
                        placeholder="Why are you asking this?"
                        onChange={(changeEvent) => updateField({ helpText: changeEvent.target.value })}
                      />
                    </Field>

                    {["DROPDOWN", "RADIO", "CHECKBOX"].includes(selected.type) ? (
                      <Field
                        label="Options"
                        htmlFor="field-options"
                        hint={
                          selected.type === "CHECKBOX"
                            ? "One option per line. Leave empty for a single consent checkbox."
                            : "One option per line. At least one is required."
                        }
                      >
                        <Textarea
                          id="field-options"
                          rows={5}
                          value={optionsText}
                          placeholder={"Small\nMedium\nLarge"}
                          onChange={(changeEvent) =>
                            updateField({
                              options: changeEvent.target.value.split("\n"),
                            })
                          }
                        />
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {(selected.options ?? []).filter((option) => option.trim()).length} options
                        </p>
                      </Field>
                    ) : null}

                    {["SHORT_TEXT", "LONG_TEXT", "EMAIL", "PHONE"].includes(selected.type) ? (
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Min length" optional>
                          <Input
                            type="number"
                            min={0}
                            max={5000}
                            value={selected.minLength ?? ""}
                            onChange={(changeEvent) =>
                              updateField({
                                minLength: changeEvent.target.value === "" ? null : Number(changeEvent.target.value),
                              })
                            }
                          />
                        </Field>
                        <Field label="Max length" optional>
                          <Input
                            type="number"
                            min={1}
                            max={5000}
                            value={selected.maxLength ?? ""}
                            onChange={(changeEvent) =>
                              updateField({
                                maxLength: changeEvent.target.value === "" ? null : Number(changeEvent.target.value),
                              })
                            }
                          />
                        </Field>
                      </div>
                    ) : null}

                    {selected.type === "NUMBER" ? (
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Minimum" optional>
                          <Input
                            type="number"
                            value={selected.minNumber ?? ""}
                            onChange={(changeEvent) =>
                              updateField({
                                minNumber: changeEvent.target.value === "" ? null : Number(changeEvent.target.value),
                              })
                            }
                          />
                        </Field>
                        <Field label="Maximum" optional>
                          <Input
                            type="number"
                            value={selected.maxNumber ?? ""}
                            onChange={(changeEvent) =>
                              updateField({
                                maxNumber: changeEvent.target.value === "" ? null : Number(changeEvent.target.value),
                              })
                            }
                          />
                        </Field>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </section>

          <section className="min-w-0 xl:col-span-5">
            <div className="sticky top-6">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold">What attendees will see</p>
                <Link
                  to={`/dashboard/events/${event.id}/preview`}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  Full page
                  <ExternalLink className="size-3" />
                </Link>
              </div>
              <div className="rounded-xl border border-border bg-card">
                <div className="border-b border-border bg-muted/30 px-4 py-3">
                  <p className="text-sm font-semibold">Your details</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Fields marked with * are required. This is an interactive preview.
                  </p>
                </div>
                <div className="max-h-[65vh] overflow-y-auto p-4">
                  {fields.length === 0 ? (
                    <p className="py-10 text-center text-xs text-muted-foreground">
                      Add a field to see the attendee view.
                    </p>
                  ) : (
                    <DynamicFields
                      fields={fields}
                      values={previewValues}
                      errors={{}}
                      onChange={(fieldId, value) =>
                        setPreviewValues((current) => ({ ...current, [fieldId]: value }))
                      }
                    />
                  )}
                </div>
                <div className="border-t border-border p-4">
                  <div className="flex h-10 items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground">
                    Reserve my free seat
                  </div>
                  <p className="mt-2 text-center text-[10px] text-muted-foreground">
                    Email confirmation and QR ticket are sent after registration.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
