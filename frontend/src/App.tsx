import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import Dashboard from "@/pages/Dashboard";
import Events from "@/pages/Events";
import NewEvent from "@/pages/NewEvent";
import EditEvent from "@/pages/EditEvent";
import EventOverview from "@/pages/EventOverview";
import PageBuilder from "@/pages/PageBuilder";
import FormBuilder from "@/pages/FormBuilder";
import Tickets from "@/pages/Tickets";
import Participants from "@/pages/Participants";
import Audience from "@/pages/Audience";
import Settings from "@/pages/Settings";
import PreviewEvent from "@/pages/PreviewEvent";
import PublicEvent from "@/pages/PublicEvent";
import TicketPage from "@/pages/TicketPage";
import NotFound from "@/pages/NotFound";
import AdminLogin from "@/pages/admin/AdminLogin";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const element = document.getElementById(hash.slice(1));
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo({ top: 0 });
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="events" element={<Events />} />
          <Route path="events/new" element={<NewEvent />} />
          <Route path="events/:id" element={<EventOverview />} />
          <Route path="events/:id/edit" element={<EditEvent />} />
          <Route path="events/:id/page" element={<PageBuilder />} />
          <Route path="events/:id/form" element={<FormBuilder />} />
          <Route path="events/:id/tickets" element={<Tickets />} />
          <Route path="events/:id/participants" element={<Participants />} />
          <Route path="events/:id/preview" element={<PreviewEvent />} />
          <Route path="audience" element={<Audience />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        <Route path="/event/:slug" element={<PublicEvent />} />
        <Route path="/ticket/:code" element={<TicketPage />} />

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
