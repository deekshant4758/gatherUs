import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Alert, Button, Field, Input } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";

export default function Login() {
  const { login, organization, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && organization) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate("/dashboard");
    } catch (submitError) {
      setError(submitError instanceof ApiError ? submitError.message : "Could not sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function useDemo() {
    setEmail("hello@northstarlabs.co");
    setPassword("Password123!");
    setError("");
  }

  return (
    <AuthLayout
      eyebrow="Organizer sign in"
      headline={
        <>
          The room is waiting.
          <br />
          <span className="italic text-primary">Pick up where you left off.</span>
        </>
      }
      description="Your events, pages, registrations and people — all in one workspace that stays out of the way."
      steps={["Build your event", "Publish your page", "Welcome your people"]}
      mobileAction={{ label: "Create account", to: "/signup" }}
      footer={
        <span>
          New to GatherUs?{" "}
          <Link to="/signup" className="font-medium text-foreground underline-offset-4 hover:underline">
            Create your workspace
          </Link>
        </span>
      }
    >
      <div className="mb-8">
        <h2 className="text-3xl font-semibold tracking-tight">Welcome back</h2>
        <p className="mt-2 text-sm text-muted-foreground">Sign in to your organizer workspace.</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {error ? <Alert>{error}</Alert> : null}

        <Field label="Email address" htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@organization.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </Field>

        <Field label="Password" htmlFor="password">
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </Field>

        <Button type="submit" size="lg" className="mt-1 w-full" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
          {!submitting ? <ArrowRight className="size-4" /> : null}
        </Button>
      </form>

      <div className="mt-6 rounded-xl border border-border bg-muted/40 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 size-4 text-primary" />
            <div>
              <p className="text-sm font-medium">Reviewing the assignment?</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Use the seeded demo organizer. The password is{" "}
                <code className="rounded bg-card px-1 py-0.5 text-[11px]">Password123!</code>.
              </p>
            </div>
          </div>
        </div>
        <Button variant="outline" size="sm" className="mt-3" onClick={useDemo}>
          Use demo account
        </Button>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4 text-sm">
        <span className="text-muted-foreground">
          New here?{" "}
          <Link to="/signup" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </span>
        <Link to="/admin/login" className="text-xs text-muted-foreground hover:text-foreground">
          Platform admin
        </Link>
      </div>
    </AuthLayout>
  );
}
