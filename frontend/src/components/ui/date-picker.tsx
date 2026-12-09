import {
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock3, X } from "lucide-react";
import { cn } from "@/lib/cn";

const controlClass =
  "w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-colors placeholder:text-muted-foreground/70 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toISO(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseISO(value?: string | null): Date | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

function displayDate(date: Date, compact = false) {
  return new Intl.DateTimeFormat(
    "en-US",
    compact
      ? { month: "short", day: "numeric", year: "numeric" }
      : { weekday: "short", month: "short", day: "numeric", year: "numeric" },
  ).format(date);
}

type MenuPosition = { left: number; top?: number; bottom?: number };

export function DatePicker({
  value,
  onChange,
  id,
  placeholder = "Select a date",
  disabled,
  clearable = true,
  compact = false,
  className,
  "aria-label": ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  compact?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const [view, setView] = useState(() => {
    const selected = parseISO(value);
    const base = selected ?? new Date();
    return { year: base.getFullYear(), month: base.getMonth() };
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selected = parseISO(value);
  const today = new Date();
  const todayISO = toISO(today);

  function openMenu() {
    if (disabled) return;
    const base = parseISO(value) ?? new Date();
    setView({ year: base.getFullYear(), month: base.getMonth() });
    setOpen(true);
  }

  function closeMenu() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function choose(date: Date) {
    onChange(toISO(date));
    setOpen(false);
    triggerRef.current?.focus();
  }

  function shiftMonth(delta: number) {
    setView((current) => {
      const next = new Date(current.year, current.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  useEffect(() => {
    if (!open) return;

    function place() {
      const element = triggerRef.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const width = 300;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < 380 && rect.top > spaceBelow;
      setPosition({
        left: Math.min(Math.max(8, rect.left), window.innerWidth - width - 8),
        top: openUp ? undefined : rect.bottom + 6,
        bottom: openUp ? window.innerHeight - rect.top + 6 : undefined,
      });
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const firstWeekday = new Date(view.year, view.month, 1).getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const currentMonth = view.month === today.getMonth() && view.year === today.getFullYear();

  return (
    <div className={cn("relative", className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className={cn(
          controlClass,
          "flex h-10 items-center gap-2 pr-9 text-left",
          open && "border-primary/50 ring-2 ring-primary/20",
          !selected && "text-muted-foreground/70",
        )}
      >
        <CalendarDays className={cn("size-4 shrink-0", selected ? "text-primary" : "text-muted-foreground")} />
        <span className="min-w-0 flex-1 truncate">{selected ? displayDate(selected, compact) : placeholder}</span>
      </button>

      {selected && clearable && !disabled ? (
        <button
          type="button"
          aria-label="Clear date"
          onClick={() => {
            onChange("");
            setOpen(false);
            triggerRef.current?.focus();
          }}
          className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-3.5" />
        </button>
      ) : (
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/70" />
      )}

      {open && position
        ? createPortal(
            <div
              ref={menuRef}
              role="dialog"
              aria-label={ariaLabel ? `${ariaLabel} calendar` : "Choose a date"}
              style={{ position: "fixed", left: position.left, top: position.top, bottom: position.bottom }}
              className="z-[100] w-[300px] rounded-xl border border-border bg-card p-3 shadow-xl shadow-black/10"
            >
              <div className="flex items-center justify-between gap-2 px-1 pb-3">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => shiftMonth(-1)}
                  className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <div className="text-center">
                  <p className="text-sm font-semibold leading-tight">
                    {MONTHS[view.month]} {view.year}
                  </p>
                  {!currentMonth ? (
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date();
                        setView({ year: now.getFullYear(), month: now.getMonth() });
                      }}
                      className="mt-0.5 text-[10px] font-medium text-primary hover:underline"
                    >
                      Jump to today
                    </button>
                  ) : (
                    <p className="mt-0.5 text-[10px] text-muted-foreground">Today</p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => shiftMonth(1)}
                  className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-0.5 px-0.5 pb-1">
                {WEEKDAYS.map((day, index) => (
                  <span
                    key={`${day}-${index}`}
                    className="grid h-7 place-items-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
                  >
                    {day.slice(0, 1)}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5">
                {cells.map((day, index) => {
                  if (day === null) return <span key={`blank-${index}`} />;
                  const date = new Date(view.year, view.month, day);
                  const iso = toISO(date);
                  const isSelected = selected ? iso === toISO(selected) : false;
                  const isToday = iso === todayISO;
                  return (
                    <button
                      key={iso}
                      type="button"
                      aria-label={displayDate(date)}
                      aria-pressed={isSelected}
                      onClick={() => choose(date)}
                      className={cn(
                        "grid h-9 place-items-center rounded-lg text-sm transition-colors",
                        isSelected
                          ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                          : isToday
                            ? "border border-primary/40 font-medium text-primary hover:bg-primary/[0.06]"
                            : "text-foreground hover:bg-accent",
                      )}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                <button
                  type="button"
                  onClick={() => choose(new Date())}
                  className="rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/[0.06]"
                >
                  Today
                </button>
                {clearable ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChange("");
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className="rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

export function TimeInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={cn("relative", className)}>
      <input
        ref={inputRef}
        type="time"
        className={cn(
          controlClass,
          "h-10 pr-9 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:size-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0",
        )}
        {...props}
      />
      <Clock3 className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
