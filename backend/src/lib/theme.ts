import { z } from "zod";

export type PageTheme = {
  template: "editorial" | "modern";
  primary: string;
  accent: string;
  font: "editorial" | "modern";
};

export const DEFAULT_THEME: PageTheme = {
  template: "editorial",
  primary: "#4f46e5",
  accent: "#eef2ff",
  font: "editorial",
};

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

const themeSchema = z.object({
  template: z.enum(["editorial", "modern"]).catch("editorial"),
  primary: hex.catch(DEFAULT_THEME.primary),
  accent: hex.catch(DEFAULT_THEME.accent),
  font: z.enum(["editorial", "modern"]).catch("editorial"),
});

export function parseTheme(value: unknown): PageTheme {
  const result = themeSchema.safeParse(value ?? {});
  return result.success ? result.data : DEFAULT_THEME;
}
