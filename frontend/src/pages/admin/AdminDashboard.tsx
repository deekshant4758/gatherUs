import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  Eye,
  EyeOff,
  LogOut,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { api, ApiError, clearAdminToken, getAdminToken } from "@/lib/api";
import type { AdminData, AdminEvent, AdminOrganization } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Brand } from "@/components/Brand";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  LoadingBlock,
} from "@/components/ui";

type Tab = "overview" | "organizations" | "events";

function statusBadge(status: string) {
  if (status === "PUBLISHED") return <Badge variant="success">Published</Badge>;
  if (status === "CANCELLED") return <Badge variant="outline">Cancelled</Badge>;
  return <Badge variant="secondary">Draft</Badge>;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminData | null>(null);
  const [organizations, setOrganizations] = useState<AdminOrganization[]>([]);
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("overview");
  const [busyId, setBusyId] = useState("");

  const loadAll = useCallback(async () => {
    setError("");
    try {
      const [statsData, organizationsData, eventsData] = await Promise.all([
        api<AdminData>("/api/admin/stats", { auth: "admin" }),
        api<{ organizations: AdminOrganization[] }>("/api/admin/organizations", { auth: "admin" }),
        api<{ events: AdminEvent[] }>("/api/admin/events", { auth: "admin" }),
      ]);
      setStats(statsData);
      setOrganizations(organizationsData.organizations);
      setEvents(eventsData.events);
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 401) {
        clearAdminToken();
        navigate("/admin/login");
        return;
      }
      setError(loadError instanceof ApiError ? loadError.message : "Could not load platform data.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (!getAdminToken()) return;
    void loadAll();
  }, [loadAll]);

  if (!getAdminToken()) return <Navigate to="/admin/login" replace />;

  async function toggleOrganization(organization: AdminOrganization) {
    const action = organization.isActive ? "deactivate" : "activate";
    if (!window.confirm(`${action === "deactivate" ? "Deactivate" : "Activate"} ${organization.name}? ${action === "deactivate" ? "Their public events will stop being available." : "Their events will become available again."}`)) {
      return;
    }
    setBusyId(organization.id);
    setError("");
    try {
      await api(`/api/admin/organizations/${organization.id}`, {
        method: "PATCH",
        auth: "admin",
        body: { isActive: !organization.isActive },
      });
      await loadAll();
    } catch (actionError) {
      setError(actionError instanceof ApiError ? actionError.message : "Could not update the organization.");
    } finally {
      setBusyId("");
    }
  }

  async function toggleEvent(event: AdminEvent) {
    const action = event.takenDown ? "restore" : "take down";
    if (!window.confirm(`${action === "take down" ? "Take down" : "Restore"} “${event.name}”? ${action === "take down" ? "The public page will be unavailable until restored." : "The event will be available again if it is published."}`)) {
      return;
    }
    setBusyId(event.id);
    setError("");
    try {
      await api(`/api/admin/events/${event.id}`, {
        method: "PATCH",
        auth: "admin",
        body: { takenDown: !event.takenDown },
      });
      await loadAll();
    } catch (actionError) {
      setError(actionError instanceof ApiError ? actionError.message : "Could not update the event.");
    } finally {
      setBusyId("");
    }
  }

  function signOut() {
    clearAdminToken();
    navigate("/admin/login");
  }

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: "overview", label: "Overview" },
    { key: "organizations", label: `Organizations (${organizations.length})` },
    { key: "events", label: `Events (${events.length})` },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-[#191a23] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 md:px-8">
          <div className="flex items-center gap-3">
            <Brand />
            <span className="hidden rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-white/50 sm:inline">
              Platform admin
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="hidden text-xs text-white/50 hover:text-white sm:inline">
              View site
            </Link>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white/70 hover:bg-white/10 hover:text-white"
            >
              <LogOut className="size-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 md:px-8 lg:py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
              <ShieldCheck className="size-4" />
              Platform control
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">The whole picture</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Organizations, events and registrations across GatherUs.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  tab === item.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {error ? <Alert className="mt-5">{error}</Alert> : null}

        {loading ? (
          <LoadingBlock label="Loading platform data…" />
        ) : (
          <>
            <div className="mt-6 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: "Organizations", value: stats?.stats.organizations ?? 0, icon: Building2 },
                { label: "Active orgs", value: stats?.stats.activeOrganizations ?? 0, icon: ShieldCheck },
                { label: "Events", value: stats?.stats.events ?? 0, icon: CalendarDays },
                { label: "Published", value: stats?.stats.publishedEvents ?? 0, icon: Ticket },
                { label: "Registrations", value: stats?.stats.registrations ?? 0, icon: Users },
              ].map((item) => (
                <div key={item.label} className="bg-card p-5">
                  <item.icon className="size-4 text-muted-foreground" />
                  <p className="mt-3 text-2xl font-semibold tracking-tight">{item.value}</p>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                </div>
              ))}
            </div>

            {tab === "overview" ? (
              <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Newest organizations</CardTitle>
                  </CardHeader>
                  <CardContent className="divide-y divide-border p-0">
                    {stats?.recentOrganizations.length ? (
                      stats.recentOrganizations.map((organization) => (
                        <div key={organization.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{organization.name}</p>
                            <p className="truncate text-xs text-muted-foreground">{organization.email}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="text-[11px] text-muted-foreground">{formatDate(organization.createdAt)}</span>
                            <Badge variant={organization.isActive ? "success" : "destructive"}>
                              {organization.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        </div>
                      ))
                    ) : (
                      <EmptyState icon={Building2} title="No organizations yet" className="py-10" />
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Newest events</CardTitle>
                  </CardHeader>
                  <CardContent className="divide-y divide-border p-0">
                    {stats?.recentEvents.length ? (
                      stats.recentEvents.map((event) => (
                        <div key={event.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{event.name}</p>
                            <p className="truncate text-xs text-muted-foreground">{event.org.name}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {statusBadge(event.status)}
                            <span className="text-[11px] text-muted-foreground">{formatDate(event.createdAt)}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <EmptyState icon={CalendarDays} title="No events yet" className="py-10" />
                    )}
                  </CardContent>
                </Card>

                <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
                  <h2 className="text-sm font-semibold">Moderation notes</h2>
                  <div className="mt-3 grid gap-4 text-xs leading-relaxed text-muted-foreground sm:grid-cols-3">
                    <p>
                      <span className="font-medium text-foreground">Deactivating an organization</span> blocks its
                      sign-in and removes its events from public view. Data is kept.
                    </p>
                    <p>
                      <span className="font-medium text-foreground">Taking down an event</span> hides the public
                      page and ticket lookups immediately. The organizer keeps their data and cannot republish.
                    </p>
                    <p>
                      <span className="font-medium text-foreground">Restoring an event</span> makes it available
                      again if it was already published.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {tab === "organizations" ? (
              <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[52rem] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted-foreground">
                        <th className="px-4 py-3 font-medium">Organization</th>
                        <th className="px-4 py-3 font-medium">Email</th>
                        <th className="px-4 py-3 font-medium">Events</th>
                        <th className="px-4 py-3 font-medium">Registrations</th>
                        <th className="px-4 py-3 font-medium">Joined</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {organizations.map((organization) => (
                        <tr key={organization.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-3">
                            <p className="font-medium">{organization.name}</p>
                            <p className="max-w-56 truncate text-xs text-muted-foreground">
                              {organization.description || organization.phone}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{organization.email}</td>
                          <td className="px-4 py-3">{organization._count.events}</td>
                          <td className="px-4 py-3">{organization.totalRegistrations}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                            {formatDate(organization.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={organization.isActive ? "success" : "destructive"}>
                              {organization.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => void toggleOrganization(organization)}
                              disabled={busyId === organization.id}
                            >
                              {organization.isActive ? "Deactivate" : "Activate"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {organizations.length === 0 ? (
                  <EmptyState icon={Building2} title="No organizations" />
                ) : null}
              </div>
            ) : null}

            {tab === "events" ? (
              <div className="mt-6 overflow-hidden rounded-xl border border-border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[54rem] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted-foreground">
                        <th className="px-4 py-3 font-medium">Event</th>
                        <th className="px-4 py-3 font-medium">Organization</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Registrations</th>
                        <th className="px-4 py-3 font-medium">Created</th>
                        <th className="px-4 py-3 font-medium">Visibility</th>
                        <th className="px-4 py-3 text-right font-medium">Moderation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {events.map((event) => (
                        <tr key={event.id} className="border-b border-border last:border-0">
                          <td className="px-4 py-3">
                            <p className="max-w-56 truncate font-medium">{event.name}</p>
                            <p className="text-xs text-muted-foreground">/event/{event.slug}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">
                            {event.org.name}
                            {!event.org.isActive ? <span className="ml-1 text-red-700">(inactive)</span> : null}
                          </td>
                          <td className="px-4 py-3">{statusBadge(event.status)}</td>
                          <td className="px-4 py-3">{event.registrationCount}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                            {formatDate(event.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            {event.takenDown ? (
                              <Badge variant="destructive">Taken down</Badge>
                            ) : (
                              <Badge variant="outline">Visible</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Button
                              variant={event.takenDown ? "outline" : "destructive"}
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => void toggleEvent(event)}
                              disabled={busyId === event.id}
                            >
                              {event.takenDown ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                              {event.takenDown ? "Restore" : "Take down"}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {events.length === 0 ? <EmptyState icon={CalendarDays} title="No events" /> : null}
              </div>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
