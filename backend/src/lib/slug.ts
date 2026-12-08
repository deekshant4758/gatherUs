import { randomBytes } from "node:crypto";

export function slugify(value: string, maxLength = 64): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return slug || "event";
}

export async function uniqueSlug(
  desired: string,
  exists: (candidate: string) => Promise<boolean>,
  maxLength = 64,
): Promise<string> {
  const base = slugify(desired, maxLength);
  if (!(await exists(base))) return base;
  for (let suffix = 2; suffix < 500; suffix += 1) {
    const candidate = `${base.slice(0, maxLength - String(suffix).length - 1)}-${suffix}`;
    if (!(await exists(candidate))) return candidate;
  }
  return `${base.slice(0, 40)}-${randomBytes(4).toString("hex")}`;
}

export function registrationCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  let code = "";
  for (const byte of bytes) code += alphabet[byte % alphabet.length];
  return `GU-${code}`;
}

export function formatEventDate(value: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}
