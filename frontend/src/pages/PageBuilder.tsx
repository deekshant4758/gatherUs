import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  ExternalLink,
  GripVertical,
  ImagePlus,
  LayoutTemplate,
  Palette,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api, ApiError, assetUrl } from "@/lib/api";
import type { EventDetail, PageSection, PageSectionContent, PageTheme } from "@/lib/types";
import {
  CONTENT_SECTION_TYPES,
  SECTION_DESCRIPTIONS,
  SECTION_LABELS,
  emptySectionContent,
  sectionHasContent,
  type ContentSectionType,
} from "@/lib/sections";
import { formatDateRange, formatTimeRange, initials } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ImageUpload } from "@/components/ImageUpload";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  LoadingBlock,
  Textarea,
  buttonClass,
} from "@/components/ui";
import { EventWorkspaceHeader, PageContainer } from "@/components/dashboard/common";
import { EventHeaderSkeleton } from "@/components/dashboard/skeletons";

type DraftSection = PageSection & { isNew?: boolean };

const DEFAULT_THEME: PageTheme = {
  template: "editorial",
  primary: "#4f46e5",
  accent: "#eef2ff",
  font: "editorial",
};

const PRIMARY_SWATCHES = ["#4f46e5", "#0f766e", "#b45309", "#be123c", "#1d4ed8", "#191a23"];
const ACCENT_SWATCHES = ["#eef2ff", "#ccfbf1", "#fef3c7", "#ffe4e6", "#dbeafe", "#f1f5f9"];

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function arrayItems(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? (value as Array<Record<string, unknown>>) : [];
}

function truncate(value: string, length = 120): string {
  return value.length > length ? `${value.slice(0, length)}…` : value;
}

function PreviewPanel({
  event,
  theme,
  name,
  bannerUrl,
  heroVisible,
  heroContent,
  sections,
}: {
  event: EventDetail;
  theme: PageTheme;
  name: string;
  bannerUrl: string | null;
  heroVisible: boolean;
  heroContent: Record<string, unknown>;
  sections: DraftSection[];
}) {
  const headingFont = theme.font === "editorial" ? "font-serif" : "font-sans";
  const visibleSections = sections.filter((section) => section.isVisible && sectionHasContent(section));

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-soft">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
        </div>
        <span className="truncate rounded-full border border-border bg-card px-2.5 py-1 text-[10px] text-muted-foreground">
          event / {event.slug}
        </span>
        <Link
          to={`/dashboard/events/${event.id}/preview`}
          className="inline-flex items-center gap-1 text-[10px] font-medium text-primary"
        >
          Full preview
          <ExternalLink className="size-3" />
        </Link>
      </div>
      <div className="max-h-[70vh] overflow-y-auto">
        <div
          className={cn("px-4 py-3", theme.template === "modern" ? "border-b" : "border-b border-black/5")}
          style={{ backgroundColor: `color-mix(in oklab, ${theme.accent} 35%, white)` }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="grid size-5 place-items-center rounded text-white" style={{ backgroundColor: theme.primary }}>
                <Sparkles className="size-2.5" />
              </span>
              <span className="text-[10px] font-semibold">{event.organizerName}</span>
            </div>
            <span
              className="rounded px-2 py-1 text-[9px] font-semibold text-white"
              style={{ backgroundColor: theme.primary }}
            >
              Register free
            </span>
          </div>
        </div>

        {heroVisible ? (
          <div className="relative h-48 overflow-hidden">
            {bannerUrl ? (
              <img src={assetUrl(bannerUrl)} alt="" className="size-full object-cover" />
            ) : (
              <div
                className="size-full"
                style={{
                  background: `linear-gradient(135deg, color-mix(in oklab, ${theme.primary} 24%, white), color-mix(in oklab, ${theme.accent} 60%, white))`,
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <p className="text-[8px] uppercase tracking-[0.16em] text-white/60">
                {text(heroContent.eyebrow) || `${event.organizerName} presents`}
              </p>
              <p className={cn("mt-1 text-xl font-semibold leading-tight", headingFont)}>
                {text(heroContent.headline) || name || event.name}
              </p>
              <p className="mt-1 text-[9px] text-white/70">
                {formatDateRange(event.startsAt, event.endsAt)} · {event.venue || "Venue TBA"}
              </p>
            </div>
          </div>
        ) : (
          <div className="border-b border-dashed border-border bg-muted/30 px-4 py-6 text-center text-[11px] text-muted-foreground">
            Hero is hidden
          </div>
        )}

        {visibleSections.length === 0 ? (
          <p className="px-4 py-8 text-center text-[11px] text-muted-foreground">
            Sections with content will appear here.
          </p>
        ) : (
          visibleSections.map((section) =>
            section.type === "ABOUT" ? (
              <div
                key={section.id}
                className="border-b border-black/5 px-4 py-4"
                style={{ backgroundColor: `color-mix(in oklab, ${theme.accent} 25%, white)` }}
              >
                <p className="text-[8px] font-semibold uppercase tracking-[0.16em] opacity-50">About</p>
                <p className={cn("mt-1 text-sm font-semibold", headingFont)}>{section.title || "About the event"}</p>
                <p className="mt-1 line-clamp-2 text-[9px] leading-relaxed opacity-65">
                  {text(section.content.body) || "Your story will appear here."}
                </p>
              </div>
            ) : (
              <div key={section.id} className="border-b border-black/5 px-4 py-3.5">
                <p className={cn("text-xs font-semibold", headingFont)}>{section.title || SECTION_LABELS[section.type]}</p>
                <p className="mt-1 line-clamp-1 text-[9px] opacity-55">
                  {section.type === "SCHEDULE"
                    ? `${arrayItems(section.content.items).length} moments on the schedule`
                    : section.type === "SPEAKERS"
                      ? arrayItems(section.content.items)
                          .map((item) => text(item.name))
                          .filter(Boolean)
                          .join(", ") || "Speakers"
                      : section.type === "SPONSORS"
                        ? arrayItems(section.content.items)
                            .map((item) => text(item.name))
                            .filter(Boolean)
                            .join(" · ") || "Sponsors"
                        : section.type === "VENUE"
                          ? truncate(text(section.content.address) || event.venue, 60)
                          : section.type === "FAQ"
                            ? `${arrayItems(section.content.items).length} questions answered`
                            : truncate(text(section.content.note) || text(section.content.email), 60)}
                </p>
              </div>
            ),
          )
        )}

        <div className="px-4 py-4" style={{ backgroundColor: `color-mix(in oklab, ${theme.accent} 20%, white)` }}>
          <div className="rounded-lg border border-black/5 bg-white p-3">
            <p className="text-[10px] font-semibold">Reserve your seat.</p>
            <p className="mt-0.5 text-[8px] opacity-55">Free registration · ticket categories · confirmation email</p>
            <span
              className="mt-2 inline-flex rounded px-2.5 py-1 text-[9px] font-semibold text-white"
              style={{ backgroundColor: theme.primary }}
            >
              Register free
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[10px] text-muted-foreground">
        <span>{visibleSections.length + (heroVisible ? 1 : 0)} visible sections</span>
        <span className="inline-flex items-center gap-1">
          <Palette className="size-3" />
          {theme.template === "editorial" ? "Editorial" : "Modern"}
        </span>
      </div>
    </div>
  );
}

function ItemCard({
  title,
  onRemove,
  children,
}: {
  title: string;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/15 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 className="size-3" />
          Remove
        </button>
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

export default function PageBuilder() {
  const { id } = useParams();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [theme, setTheme] = useState<PageTheme>(DEFAULT_THEME);
  const [heroContent, setHeroContent] = useState<Record<string, unknown>>({});
  const [heroVisible, setHeroVisible] = useState(true);
  const [sections, setSections] = useState<DraftSection[]>([]);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [selected, setSelected] = useState("hero");
  const [tab, setTab] = useState<"content" | "design">("content");
  const [addType, setAddType] = useState<ContentSectionType>("ABOUT");
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  function hydrate(next: EventDetail) {
    const hero = next.sections.find((section) => section.type === "HERO");
    setTheme(next.theme ?? DEFAULT_THEME);
    setHeroContent({ ...(hero?.content ?? {}) });
    setHeroVisible(hero?.isVisible ?? true);
    setSections(
      next.sections
        .filter((section) => section.type !== "HERO")
        .sort((a, b) => a.position - b.position)
        .map((section) => ({ ...section, content: { ...section.content } })),
    );
    setBannerUrl(next.bannerUrl);
    setSelected("hero");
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
        if (new URLSearchParams(window.location.search).get("created")) {
          setSaved(true);
          window.setTimeout(() => setSaved(false), 4000);
        }
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof ApiError ? loadError.message : "Could not load the page.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const selectedSection = sections.find((section) => section.id === selected);
  const availableTypes = useMemo(
    () => CONTENT_SECTION_TYPES.filter((type) => !sections.some((section) => section.type === type)),
    [sections],
  );

  useEffect(() => {
    if (availableTypes.length > 0 && !availableTypes.includes(addType)) {
      setAddType(availableTypes[0]);
    }
  }, [availableTypes, addType]);

  function markDirty() {
    setDirty(true);
    setSaved(false);
  }

  function updateSection(patch: Partial<DraftSection>) {
    if (!selectedSection) return;
    setSections((current) =>
      current.map((section) => (section.id === selectedSection.id ? { ...section, ...patch } : section)),
    );
    markDirty();
  }

  function updateContent(patch: PageSectionContent) {
    if (!selectedSection) return;
    updateSection({ content: { ...selectedSection.content, ...patch } });
  }

  function updateItem(key: string, index: number, patch: Record<string, unknown>) {
    const list = arrayItems(selectedSection?.content[key]).map((item) => ({ ...item }));
    list[index] = { ...list[index], ...patch };
    updateContent({ [key]: list });
  }

  function addItem(key: string, item: Record<string, unknown>) {
    updateContent({ [key]: [...arrayItems(selectedSection?.content[key]), item] });
  }

  function removeItem(key: string, index: number) {
    updateContent({ [key]: arrayItems(selectedSection?.content[key]).filter((_, itemIndex) => itemIndex !== index) });
  }

  function toggleSection(idToToggle: string) {
    setSections((current) =>
      current.map((section) =>
        section.id === idToToggle ? { ...section, isVisible: !section.isVisible } : section,
      ),
    );
    markDirty();
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    setSections((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    markDirty();
  }

  function addSection() {
    const type = addType;
    const draft: DraftSection = {
      id: `new-${Date.now()}`,
      type,
      title: SECTION_LABELS[type],
      content: emptySectionContent(type),
      isVisible: true,
      position: sections.length + 1,
      isNew: true,
    };
    setSections((current) => [...current, draft]);
    setSelected(draft.id);
    setTab("content");
    markDirty();
  }

  function removeSection(idToRemove: string) {
    setSections((current) => current.filter((section) => section.id !== idToRemove));
    if (selected === idToRemove) setSelected("hero");
    markDirty();
  }

  function handleDrop(targetIndex: number) {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      return;
    }
    setSections((current) => {
      const next = [...current];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setDragIndex(null);
    markDirty();
  }

  function setThemeValue(patch: Partial<PageTheme>) {
    setTheme((current) => ({ ...current, ...patch }));
    markDirty();
  }

  async function handleSave() {
    if (!event) return;
    setError("");
    setSaving(true);
    try {
      if (bannerUrl !== event.bannerUrl) {
        await api(`/api/events/${event.id}`, { method: "PATCH", body: { bannerUrl } });
      }
      const payload = {
        theme,
        hero: {
          title: "Hero",
          isVisible: heroVisible,
          content: {
            eyebrow: text(heroContent.eyebrow),
            headline: text(heroContent.headline),
            description: text(heroContent.description),
          },
        },
        sections: sections.map((section) => ({
          ...(section.isNew ? {} : { id: section.id }),
          type: section.type,
          title: section.title,
          isVisible: section.isVisible,
          content: section.content,
        })),
      };
      const data = await api<{ event: EventDetail }>(`/api/events/${event.id}/page`, {
        method: "PUT",
        body: payload,
      });
      setEvent(data.event);
      hydrate(data.event);
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof ApiError ? saveError.message : "Could not save the page.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <>
        <EventHeaderSkeleton />
        <PageContainer>
          <LoadingBlock label="Opening the page builder…" />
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

  const previewEvent = event;
  const previewSectionsCount = sections.filter((section) => section.isVisible && sectionHasContent(section)).length;

  return (
    <>
      <EventWorkspaceHeader event={event} />
      <div className="mx-auto w-full max-w-[1500px] px-5 py-7 md:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <LayoutTemplate className="size-3.5" />
              Page builder
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">Tell the story of the event</h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Edit the hero, arrange the sections and set the page’s colors and type. Preview it before
              you publish.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {saved ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <Check className="size-3.5" />
                {dirty ? "Unsaved changes" : "All changes saved"}
              </span>
            ) : dirty ? (
              <span className="text-xs text-muted-foreground">Unsaved changes</span>
            ) : null}
            <Link
              to={`/dashboard/events/${event.id}/preview`}
              className={buttonClass({ variant: "outline", size: "sm" })}
            >
              <ExternalLink className="size-3.5" />
              Preview page
            </Link>
            <Button size="sm" onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving…" : "Save page"}
            </Button>
          </div>
        </div>

        {error ? <Alert className="mt-4">{error}</Alert> : null}
        {saved ? (
          <Alert className="mt-4" variant="success">
            Page saved. {event.status === "PUBLISHED" ? "Your public page is updated." : "Publish the event when you're ready to share it."}
          </Alert>
        ) : null}

        <div className="mt-5 grid items-start gap-4 xl:grid-cols-12">
          <aside className="min-w-0 xl:col-span-2">
            <div className="rounded-xl border border-border bg-card">
              <div className="border-b border-border px-3 py-3">
                <p className="text-xs font-semibold">Page sections</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {sections.length + 1} total · {previewSectionsCount + (heroVisible ? 1 : 0)} visible
                </p>
              </div>
              <div className="p-2">
                <div
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-xs transition-colors",
                    selected === "hero" ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-muted/50",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelected("hero")}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <ImagePlus className="size-3.5" />
                    Hero
                  </button>
                  <button
                    type="button"
                    aria-label={heroVisible ? "Hide hero" : "Show hero"}
                    onClick={() => {
                      setHeroVisible((current) => !current);
                      markDirty();
                    }}
                    className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                  >
                    {heroVisible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  </button>
                </div>

                <div className="mt-1 flex flex-col gap-0.5">
                  {sections.map((section, index) => (
                    <div
                      key={section.id}
                      draggable
                      onDragStart={() => setDragIndex(index)}
                      onDragOver={(dragEvent) => dragEvent.preventDefault()}
                      onDrop={() => handleDrop(index)}
                      className={cn(
                        "group flex items-center gap-1 rounded-md px-1.5 py-1.5 text-xs transition-colors",
                        selected === section.id
                          ? "bg-accent font-medium text-foreground"
                          : "text-muted-foreground hover:bg-muted/50",
                        dragIndex === index && "opacity-50",
                      )}
                    >
                      <span className="cursor-grab text-muted-foreground/50" title="Drag to reorder">
                        <GripVertical className="size-3" />
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelected(section.id)}
                        className="min-w-0 flex-1 truncate text-left"
                      >
                        {SECTION_LABELS[section.type]}
                      </button>
                      <div className="flex items-center opacity-70">
                        <button
                          type="button"
                          aria-label={section.isVisible ? "Hide section" : "Show section"}
                          onClick={() => toggleSection(section.id)}
                          className="rounded p-0.5 hover:bg-background hover:text-foreground"
                        >
                          {section.isVisible ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                        </button>
                        <button
                          type="button"
                          aria-label="Move section up"
                          onClick={() => moveSection(index, -1)}
                          disabled={index === 0}
                          className="rounded p-0.5 hover:bg-background hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowUp className="size-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Move section down"
                          onClick={() => moveSection(index, 1)}
                          disabled={index === sections.length - 1}
                          className="rounded p-0.5 hover:bg-background hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowDown className="size-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {availableTypes.length > 0 ? (
                  <div className="mt-3 border-t border-border pt-3">
                    <div className="flex items-center gap-1">
                      <div className="relative flex-1">
                        <select
                          aria-label="Section to add"
                          value={addType}
                          onChange={(changeEvent) => setAddType(changeEvent.target.value as ContentSectionType)}
                          className="h-8 w-full appearance-none rounded-md border border-input bg-background pl-2 pr-6 text-[11px]"
                        >
                          {availableTypes.map((type) => (
                            <option key={type} value={type}>
                              {SECTION_LABELS[type]}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
                      </div>
                      <Button size="sm" variant="outline" className="h-8 px-2" onClick={addSection} aria-label="Add section">
                        <Plus className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 border-t border-border pt-3 text-[10px] leading-relaxed text-muted-foreground">
                    Every section is on the page. Use the eye to hide one.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-border bg-card p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-medium">
                <Palette className="size-3.5" />
                Design
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
                {theme.template === "editorial" ? "Editorial" : "Modern"} template ·{" "}
                {theme.font === "editorial" ? "serif" : "sans"} headings
              </p>
              <div className="mt-2 flex items-center gap-1.5">
                <span className="size-4 rounded-full border border-border" style={{ background: theme.primary }} />
                <span className="size-4 rounded-full border border-border" style={{ background: theme.accent }} />
                <button
                  type="button"
                  onClick={() => {
                    setTab("design");
                    setSelected("hero");
                  }}
                  className="ml-auto text-[10px] font-medium text-primary hover:underline"
                >
                  Edit design
                </button>
              </div>
            </div>
          </aside>

          <section className="min-w-0 xl:col-span-4">
            <div className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setTab("content")}
                    className={cn(
                      "rounded-md px-2.5 py-1.5 text-[11px] font-medium",
                      tab === "content" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Content
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("design")}
                    className={cn(
                      "rounded-md px-2.5 py-1.5 text-[11px] font-medium",
                      tab === "design" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    Design
                  </button>
                </div>
                <span className="truncate text-[10px] text-muted-foreground">
                  {tab === "design" ? "Page style" : selected === "hero" ? "Hero" : selectedSection ? SECTION_LABELS[selectedSection.type] : "Page"}
                </span>
              </div>

              <div className="p-4">
                {tab === "design" ? (
                  <div className="flex flex-col gap-6">
                    <div>
                      <p className="text-xs font-medium">Template</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Changes the rhythm and shape of the page.
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {[
                          { value: "editorial" as const, name: "Editorial", hint: "Serif · quiet rules" },
                          { value: "modern" as const, name: "Modern", hint: "Sans · soft cards" },
                        ].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() =>
                              setThemeValue({ template: option.value, font: option.value })
                            }
                            className={cn(
                              "rounded-lg border p-3 text-left transition-colors",
                              theme.template === option.value
                                ? "border-primary/40 bg-primary/[0.04] ring-1 ring-primary/20"
                                : "border-border hover:bg-muted/40",
                            )}
                          >
                            <div
                              className={cn(
                                "mb-2 h-12 overflow-hidden rounded border border-black/5 bg-white p-1.5",
                                option.value === "modern" && "bg-[#0f172a]",
                              )}
                            >
                              <div className={cn("h-1.5 w-10 rounded", option.value === "modern" ? "bg-white/70" : "bg-black/25")} />
                              <div className={cn("mt-1 h-1 w-14 rounded", option.value === "modern" ? "bg-white/40" : "bg-black/15")} />
                              <div className="mt-1.5 flex gap-0.5">
                                <span className={cn("h-3 w-5 rounded", option.value === "modern" ? "bg-white/80" : "bg-primary/60")} />
                                <span className={cn("h-3 w-4 rounded", option.value === "modern" ? "bg-white/20" : "bg-black/10")} />
                              </div>
                            </div>
                            <p className="text-xs font-medium">{option.name}</p>
                            <p className="mt-0.5 text-[10px] text-muted-foreground">{option.hint}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium">Heading font</p>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        {[
                          { value: "editorial" as const, name: "Serif", className: "font-serif" },
                          { value: "modern" as const, name: "Sans", className: "font-sans" },
                        ].map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setThemeValue({ font: option.value })}
                            className={cn(
                              "rounded-lg border px-3 py-2.5 text-sm transition-colors",
                              option.className,
                              theme.font === option.value
                                ? "border-primary/40 bg-primary/[0.04] font-medium ring-1 ring-primary/20"
                                : "border-border hover:bg-muted/40",
                            )}
                          >
                            {option.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium">Primary color</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {PRIMARY_SWATCHES.map((color) => (
                          <button
                            key={color}
                            type="button"
                            aria-label={`Use ${color} as primary`}
                            onClick={() => setThemeValue({ primary: color })}
                            className={cn(
                              "size-7 rounded-full border-2 transition-transform hover:scale-105",
                              theme.primary === color ? "border-foreground" : "border-transparent",
                            )}
                            style={{ background: color }}
                          />
                        ))}
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-2 py-1 text-[10px] text-muted-foreground">
                          <input
                            type="color"
                            value={theme.primary}
                            onChange={(changeEvent) => setThemeValue({ primary: changeEvent.target.value })}
                            className="size-4 cursor-pointer border-0 bg-transparent p-0"
                          />
                          {theme.primary}
                        </label>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium">Accent / section tint</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {ACCENT_SWATCHES.map((color) => (
                          <button
                            key={color}
                            type="button"
                            aria-label={`Use ${color} as accent`}
                            onClick={() => setThemeValue({ accent: color })}
                            className={cn(
                              "size-7 rounded-full border-2 transition-transform hover:scale-105",
                              theme.accent === color ? "border-foreground" : "border-border",
                            )}
                            style={{ background: color }}
                          />
                        ))}
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-2 py-1 text-[10px] text-muted-foreground">
                          <input
                            type="color"
                            value={theme.accent}
                            onChange={(changeEvent) => setThemeValue({ accent: changeEvent.target.value })}
                            className="size-4 cursor-pointer border-0 bg-transparent p-0"
                          />
                          {theme.accent}
                        </label>
                      </div>
                    </div>

                    <p className="rounded-md bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
                      The same colors are used on the page, buttons and section backgrounds. You can
                      preview every change before saving.
                    </p>
                  </div>
                ) : selected === "hero" ? (
                  <div className="flex flex-col gap-4">
                    <div>
                      <h3 className="text-sm font-semibold">Hero</h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        The first impression: a cover image, a headline and a short invitation.
                      </p>
                    </div>
                    <ImageUpload
                      label="Cover image"
                      hint="Wide images work best. Recommended 1600 × 900."
                      value={bannerUrl}
                      onChange={(value) => {
                        setBannerUrl(value);
                        markDirty();
                      }}
                      aspect="banner"
                    />
                    <Field label="Eyebrow" htmlFor="hero-eyebrow" optional>
                      <Input
                        id="hero-eyebrow"
                        value={text(heroContent.eyebrow)}
                        placeholder={`${event.organizerName} presents`}
                        maxLength={100}
                        onChange={(changeEvent) => {
                          setHeroContent((current) => ({ ...current, eyebrow: changeEvent.target.value }));
                          markDirty();
                        }}
                      />
                    </Field>
                    <Field label="Headline" htmlFor="hero-headline">
                      <Input
                        id="hero-headline"
                        value={text(heroContent.headline)}
                        placeholder={event.name}
                        maxLength={150}
                        onChange={(changeEvent) => {
                          setHeroContent((current) => ({ ...current, headline: changeEvent.target.value }));
                          markDirty();
                        }}
                      />
                    </Field>
                    <Field label="Short description" htmlFor="hero-description">
                      <Textarea
                        id="hero-description"
                        value={text(heroContent.description)}
                        placeholder="One or two sentences that make someone want to be in the room."
                        rows={3}
                        maxLength={700}
                        onChange={(changeEvent) => {
                          setHeroContent((current) => ({ ...current, description: changeEvent.target.value }));
                          markDirty();
                        }}
                      />
                    </Field>
                    <div className="rounded-md bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
                      Date, time and venue come from the event details, so they stay accurate everywhere.
                    </div>
                  </div>
                ) : selectedSection ? (
                  <div className="flex flex-col gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold">{SECTION_LABELS[selectedSection.type]}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {SECTION_DESCRIPTIONS[selectedSection.type]}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSection(selectedSection.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] text-muted-foreground hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="size-3" />
                          Remove
                        </button>
                      </div>
                    </div>

                    <Field label="Section heading" htmlFor="section-title" optional>
                      <Input
                        id="section-title"
                        value={selectedSection.title ?? ""}
                        maxLength={120}
                        onChange={(changeEvent) => updateSection({ title: changeEvent.target.value })}
                      />
                    </Field>

                    {selectedSection.type === "ABOUT" ? (
                      <>
                        <Field label="Story" htmlFor="about-body">
                          <Textarea
                            id="about-body"
                            rows={7}
                            maxLength={6000}
                            value={text(selectedSection.content.body)}
                            placeholder="What is this event, who is it for and why does it matter?"
                            onChange={(changeEvent) => updateContent({ body: changeEvent.target.value })}
                          />
                        </Field>
                        <div>
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-medium">Highlights</p>
                            <button
                              type="button"
                              onClick={() => updateContent({ highlights: [...(Array.isArray(selectedSection.content.highlights) ? selectedSection.content.highlights : []), ""] })}
                              className="text-[11px] font-medium text-primary hover:underline"
                            >
                              + Add highlight
                            </button>
                          </div>
                          <div className="mt-2 flex flex-col gap-2">
                            {(Array.isArray(selectedSection.content.highlights) ? selectedSection.content.highlights : []).map(
                              (highlight: unknown, index: number) => (
                                <div key={index} className="flex items-center gap-2">
                                  <Input
                                    value={String(highlight ?? "")}
                                    maxLength={80}
                                    placeholder="12 talks across 3 stages"
                                    onChange={(changeEvent) => {
                                      const list = [...(selectedSection.content.highlights as unknown[])];
                                      list[index] = changeEvent.target.value;
                                      updateContent({ highlights: list });
                                    }}
                                  />
                                  <button
                                    type="button"
                                    aria-label="Remove highlight"
                                    onClick={() =>
                                      updateContent({
                                        highlights: (selectedSection.content.highlights as unknown[]).filter(
                                          (_, itemIndex) => itemIndex !== index,
                                        ),
                                      })
                                    }
                                    className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-700"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </button>
                                </div>
                              ),
                            )}
                          </div>
                        </div>
                      </>
                    ) : null}

                    {selectedSection.type === "SCHEDULE" ? (
                      <div className="flex flex-col gap-3">
                        {arrayItems(selectedSection.content.items).map((item, index) => (
                          <ItemCard key={index} title={`Moment ${index + 1}`} onRemove={() => removeItem("items", index)}>
                            <div className="grid grid-cols-[0.7fr_1.3fr] gap-2">
                              <Field label="Time">
                                <Input
                                  value={text(item.time)}
                                  placeholder="10:00 AM"
                                  maxLength={60}
                                  onChange={(changeEvent) => updateItem("items", index, { time: changeEvent.target.value })}
                                />
                              </Field>
                              <Field label="Title">
                                <Input
                                  value={text(item.title)}
                                  placeholder="The human side of AI"
                                  maxLength={160}
                                  onChange={(changeEvent) => updateItem("items", index, { title: changeEvent.target.value })}
                                />
                              </Field>
                            </div>
                            <Field label="Description" optional>
                              <Textarea
                                rows={2}
                                value={text(item.description)}
                                maxLength={500}
                                onChange={(changeEvent) => updateItem("items", index, { description: changeEvent.target.value })}
                              />
                            </Field>
                          </ItemCard>
                        ))}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => addItem("items", { time: "", title: "", description: "" })}
                        >
                          <Plus className="size-3.5" />
                          Add schedule item
                        </Button>
                      </div>
                    ) : null}

                    {selectedSection.type === "SPEAKERS" ? (
                      <div className="flex flex-col gap-3">
                        {arrayItems(selectedSection.content.items).map((item, index) => (
                          <ItemCard key={index} title={`Speaker ${index + 1}`} onRemove={() => removeItem("items", index)}>
                            <div className="grid grid-cols-2 gap-2">
                              <Field label="Name">
                                <Input
                                  value={text(item.name)}
                                  placeholder="Amina Okafor"
                                  maxLength={120}
                                  onChange={(changeEvent) => updateItem("items", index, { name: changeEvent.target.value })}
                                />
                              </Field>
                              <Field label="Role">
                                <Input
                                  value={text(item.role)}
                                  placeholder="Research Director at Lumen"
                                  maxLength={160}
                                  onChange={(changeEvent) => updateItem("items", index, { role: changeEvent.target.value })}
                                />
                              </Field>
                            </div>
                            <Field label="Short bio" optional>
                              <Textarea
                                rows={2}
                                value={text(item.bio)}
                                maxLength={600}
                                onChange={(changeEvent) => updateItem("items", index, { bio: changeEvent.target.value })}
                              />
                            </Field>
                          </ItemCard>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => addItem("items", { name: "", role: "", bio: "" })}>
                          <Plus className="size-3.5" />
                          Add speaker
                        </Button>
                      </div>
                    ) : null}

                    {selectedSection.type === "SPONSORS" ? (
                      <div className="flex flex-col gap-3">
                        {arrayItems(selectedSection.content.items).map((item, index) => (
                          <ItemCard key={index} title={`Sponsor ${index + 1}`} onRemove={() => removeItem("items", index)}>
                            <Field label="Name">
                              <Input
                                value={text(item.name)}
                                placeholder="Lumen"
                                maxLength={120}
                                onChange={(changeEvent) => updateItem("items", index, { name: changeEvent.target.value })}
                              />
                            </Field>
                            <Field label="Link" optional>
                              <Input
                                type="url"
                                value={text(item.url)}
                                placeholder="https://sponsor.com"
                                maxLength={300}
                                onChange={(changeEvent) => updateItem("items", index, { url: changeEvent.target.value })}
                              />
                            </Field>
                          </ItemCard>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => addItem("items", { name: "", url: "" })}>
                          <Plus className="size-3.5" />
                          Add sponsor
                        </Button>
                      </div>
                    ) : null}

                    {selectedSection.type === "VENUE" ? (
                      <>
                        <Field label="Address" htmlFor="venue-address">
                          <Input
                            id="venue-address"
                            value={text(selectedSection.content.address)}
                            placeholder="The Foundry, 315 Wythe Ave, Brooklyn, NY"
                            maxLength={300}
                            onChange={(changeEvent) => updateContent({ address: changeEvent.target.value })}
                          />
                        </Field>
                        <Field label="Arrival details" htmlFor="venue-details">
                          <Textarea
                            id="venue-details"
                            rows={5}
                            maxLength={2000}
                            value={text(selectedSection.content.details)}
                            placeholder="Doors open at 9:00 AM. Step-free access on Wythe Street."
                            onChange={(changeEvent) => updateContent({ details: changeEvent.target.value })}
                          />
                        </Field>
                      </>
                    ) : null}

                    {selectedSection.type === "FAQ" ? (
                      <div className="flex flex-col gap-3">
                        {arrayItems(selectedSection.content.items).map((item, index) => (
                          <ItemCard key={index} title={`Question ${index + 1}`} onRemove={() => removeItem("items", index)}>
                            <Field label="Question">
                              <Input
                                value={text(item.question)}
                                placeholder="Is the event free?"
                                maxLength={300}
                                onChange={(changeEvent) => updateItem("items", index, { question: changeEvent.target.value })}
                              />
                            </Field>
                            <Field label="Answer">
                              <Textarea
                                rows={2}
                                value={text(item.answer)}
                                maxLength={2000}
                                onChange={(changeEvent) => updateItem("items", index, { answer: changeEvent.target.value })}
                              />
                            </Field>
                          </ItemCard>
                        ))}
                        <Button variant="outline" size="sm" onClick={() => addItem("items", { question: "", answer: "" })}>
                          <Plus className="size-3.5" />
                          Add question
                        </Button>
                      </div>
                    ) : null}

                    {selectedSection.type === "CONTACT" ? (
                      <>
                        <Field label="Email" htmlFor="contact-email" optional>
                          <Input
                            id="contact-email"
                            type="email"
                            value={text(selectedSection.content.email)}
                            placeholder={event.contactEmail}
                            maxLength={200}
                            onChange={(changeEvent) => updateContent({ email: changeEvent.target.value })}
                          />
                        </Field>
                        <Field label="Phone" htmlFor="contact-phone" optional>
                          <Input
                            id="contact-phone"
                            value={text(selectedSection.content.phone)}
                            placeholder={event.contactPhone}
                            maxLength={60}
                            onChange={(changeEvent) => updateContent({ phone: changeEvent.target.value })}
                          />
                        </Field>
                        <Field label="Note" htmlFor="contact-note" optional>
                          <Textarea
                            id="contact-note"
                            rows={3}
                            maxLength={500}
                            value={text(selectedSection.content.note)}
                            placeholder="Questions about the event? We're happy to help."
                            onChange={(changeEvent) => updateContent({ note: changeEvent.target.value })}
                          />
                        </Field>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          <section className="hidden min-w-0 xl:col-span-6 xl:block">
            <div className="sticky top-6">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold">Live preview</p>
                <Link
                  to={`/dashboard/events/${event.id}/preview`}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                >
                  Open full page
                  <ExternalLink className="size-3" />
                </Link>
              </div>
              <PreviewPanel
                event={previewEvent}
                theme={theme}
                name={event.name}
                bannerUrl={bannerUrl}
                heroVisible={heroVisible}
                heroContent={heroContent}
                sections={sections}
              />
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-border pt-5 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            Preview opens the full page as guests will see it. Publishing is controlled from the event overview.
          </p>
          <div className="flex items-center gap-2">
            <Link
              to={`/dashboard/events/${event.id}/preview`}
              className={buttonClass({ variant: "outline", size: "sm" })}
            >
              <ExternalLink className="size-3.5" />
              Preview
            </Link>
            <Button size="sm" onClick={() => void handleSave()} disabled={saving}>
              {saving ? "Saving…" : "Save page"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
