import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Alert, Button, Field, Input, Textarea } from "@/components/ui";
import { ImageUpload } from "@/components/ImageUpload";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";

export default function Signup() {
  const { signup, organization, loading } = useAuth();
  const navigate = useNavigate();
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && organization) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    setSubmitting(true);
    try {
      await signup({ organizationName, email, phone, password, description, logoUrl });
      navigate("/dashboard");
    } catch (submitError) {
      setError(
        submitError instanceof ApiError ? submitError.message : "Could not create your workspace. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Create your workspace"
      headline={
        <>
          Make your next event easy to say <span className="italic text-primary">yes</span> to.
        </>
      }
      description="Create an organization, build an event page, collect free registrations and understand your audience — all in one place."
      steps={["Create workspace", "Design the event", "Welcome your people"]}
      mobileAction={{ label: "Sign in", to: "/login" }}
      footer={
        <span>
          Already have a workspace?{" "}
          <Link to="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Sign in
          </Link>
        </span>
      }
    >
      <div className="mb-7">
        <h2 className="text-3xl font-semibold tracking-tight">Create your workspace</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Start with the organization that hosts your events. Your events stay private to you.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {error ? <Alert>{error}</Alert> : null}

        <Field label="Organization name" htmlFor="organizationName" required>
          <Input
            id="organizationName"
            autoComplete="organization"
            placeholder="Northstar Labs"
            value={organizationName}
            onChange={(event) => setOrganizationName(event.target.value)}
            minLength={2}
            maxLength={100}
            required
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Work email" htmlFor="email" required>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="hello@organization.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </Field>
          <Field label="Phone" htmlFor="phone" required>
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+1 415 555 0184"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              minLength={7}
              required
            />
          </Field>
        </div>

        <Field
          label="Password"
          htmlFor="password"
          required
          hint="Use at least 8 characters. Passwords are hashed before they are stored."
        >
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="Choose a password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
        </Field>

        <ImageUpload
          label="Organization logo"
          hint="Square images work best. You can change this later."
          value={logoUrl}
          onChange={setLogoUrl}
          aspect="logo"
          maxDimension={800}
          uploadPath="/api/uploads/signup"
        />

        <Field
          label="Short description"
          htmlFor="description"
          optional
          hint="A sentence or two about your organization."
        >
          <Textarea
            id="description"
            placeholder="A small studio for design, culture and the conversations in between."
            rows={3}
            maxLength={1000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? "Creating workspace…" : "Create workspace"}
          {!submitting ? <ArrowRight className="size-4" /> : null}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
        Your events and attendee data stay private to your organization.
      </p>
    </AuthLayout>
  );
}
