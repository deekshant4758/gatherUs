import { useEffect, useState } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  House,
  LogOut,
  Menu,
  Plus,
  Settings2,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import { useAuth } from "@/lib/auth";
import { assetUrl } from "@/lib/api";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import { Button, Spinner } from "@/components/ui";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Home", icon: House, end: true },
  { to: "/dashboard/events", label: "Events", icon: CalendarDays, end: false },
  { to: "/dashboard/audience", label: "Audience", icon: Users, end: false },
  { to: "/dashboard/settings", label: "Settings", icon: Settings2, end: false },
];

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { organization, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <>
      <div className="mb-8 px-2">
        <Brand to="/dashboard" />
      </div>
      <Button
        className="mb-4 w-full justify-start"
        onClick={() => {
          onNavigate?.();
          navigate("/dashboard/events/new");
        }}
      >
        <Plus className="size-4" />
        New event
      </Button>
      <nav aria-label="Main navigation" className="flex flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )
            }
          >
            <item.icon className="size-5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto border-t border-sidebar-border pt-4">
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-2.5">
          {organization?.logoUrl ? (
            <img
              src={assetUrl(organization.logoUrl)}
              alt=""
              className="size-9 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold">
              {initials(organization?.name ?? "GatherUs")}
            </span>
          )}
          <NavLink to="/dashboard/settings" onClick={onNavigate} className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{organization?.name}</span>
            <span className="block text-xs text-muted-foreground">Organizer workspace</span>
          </NavLink>
          <button
            type="button"
            title="Sign out"
            aria-label="Sign out"
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </>
  );
}

export function DashboardLayout() {
  const { organization, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
          <Spinner className="size-6" />
          <span>Opening your workspace…</span>
        </div>
      </div>
    );
  }

  if (!organization) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar px-4 py-6 lg:flex">
        <SidebarBody />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
        <Brand to="/dashboard" />
        <button
          type="button"
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="grid size-10 place-items-center rounded-lg border border-border bg-card"
        >
          <Menu className="size-5" />
        </button>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="animate-fade-in relative flex h-full w-[17rem] max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar px-4 py-6">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent"
            >
              <X className="size-4" />
            </button>
            <SidebarBody onNavigate={() => setMobileOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="min-w-0 lg:pl-60">
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
