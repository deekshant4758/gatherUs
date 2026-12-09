import { useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth";
import { api, ApiError } from "@/lib/api";
import type { Organization } from "@/lib/types";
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
  Textarea,
} from "@/components/ui";
import { PageContainer } from "@/components/dashboard/common";

export default function Settings() {
  const { organization, setOrganization } = useAuth();
  const [name, setName] = useState(organization?.name ?? "");
  const [phone, setPhone] = useState(organization?.phone ?? "");
  const [description, setDescription] = useState(organization?.description ?? "");
  const [logoUrl, setLogoUrl] = useState<string | null>(organization?.logoUrl ?? null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!organization) return null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      const data = await api<{ organization: Organization }>("/api/organization", {
        method: "PATCH",
        body: {
          name: name.trim(),
          phone: phone.trim(),
          description: description.trim(),
          logoUrl,
        },
      });
      setOrganization({ ...data.organization, stats: organization?.stats });
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof ApiError ? saveError.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageContainer>
      <div className="border-b border-border pb-6">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">Settings</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Your organization</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          The details guests see when they register, and the account you use to run your events.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-7 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Organization profile</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {error ? <Alert>{error}</Alert> : null}
            {saved ? <Alert variant="success">Your organization profile is saved.</Alert> : null}

            <Field label="Organization name" htmlFor="org-name" required>
              <Input
                id="org-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                required
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Contact email" htmlFor="org-email" hint="Used for sign-in. Contact support to change it.">
                <Input id="org-email" value={organization.email} readOnly disabled />
              </Field>
              <Field label="Phone" htmlFor="org-phone" required>
                <Input
                  id="org-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  minLength={7}
                  required
                />
              </Field>
            </div>

            <ImageUpload
              label="Organization logo"
              hint="A square image works best. Shown on your event pages and workspace."
              value={logoUrl}
              onChange={setLogoUrl}
              aspect="logo"
              maxDimension={800}
            />

            <Field
              label="Short description"
              htmlFor="org-description"
              optional
              hint="A sentence or two about what your organization does."
            >
              <Textarea
                id="org-description"
                rows={4}
                maxLength={1000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </Field>

            <div className="flex justify-end border-t border-border pt-4">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </PageContainer>
  );
}
