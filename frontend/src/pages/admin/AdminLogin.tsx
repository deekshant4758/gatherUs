import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/Brand";
import { Alert, Button, Field, Input } from "@/components/ui";
import { api, ApiError, getAdminToken, setAdminToken } from "@/lib/api";

type AdminLoginResponse = {
  token: string;
  admin: { id: string; name: string; email: string };
};

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@gatherus.app");
  const [password, setPassword] = useState("Admin@12345");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (getAdminToken()) return <Navigate to="/admin" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await api<AdminLoginResponse>("/api/admin/login", {
        method: "POST",
        auth: "none",
        body: { email, password },
      });
      setAdminToken(data.token);
      navigate("/admin");
    } catch (loginError) {
      setError(loginError instanceof ApiError ? loginError.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#191a23] text-white">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 md:px-8">
        <Brand />
        <Link to="/login" className="text-xs text-white/60 hover:text-white">
          Organizer sign in
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-white/45">
            <ShieldCheck className="size-4" />
            Platform administration
          </div>
          <h1 className="font-serif text-4xl leading-tight tracking-tight">The view from above.</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/55">
            Sign in to review organizations, moderate events and see platform-wide registration numbers.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4 rounded-xl border border-white/10 bg-white/[0.04] p-5 sm:p-6">
            {error ? <Alert>{error}</Alert> : null}
            <Field label="Admin email" htmlFor="admin-email">
              <Input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="border-white/15 bg-white/[0.06] text-white placeholder:text-white/30"
              />
            </Field>
            <Field label="Password" htmlFor="admin-password">
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="border-white/15 bg-white/[0.06] text-white placeholder:text-white/30"
              />
            </Field>
            <Button
              type="submit"
              size="lg"
              className="mt-1 w-full bg-white text-[#191a23] hover:bg-white/90"
              disabled={submitting}
            >
              {submitting ? "Signing in…" : "Enter admin"}
              {!submitting ? <ArrowRight className="size-4" /> : null}
            </Button>
            <p className="text-center text-[11px] leading-relaxed text-white/35">
              Demo credentials are pre-filled from the seed. Change them before deploying.
            </p>
          </form>

          <p className="mt-6 text-center text-xs text-white/35">
            <Link to="/" className="underline underline-offset-4 hover:text-white/70">
              Back to GatherUs
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
