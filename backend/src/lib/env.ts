import "dotenv/config";

const appUrl = (process.env.APP_URL ?? "http://localhost:5173").replace(/\/+$/, "");

const origins = new Set(
  [
    ...(process.env.FRONTEND_URL ?? "").split(","),
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]
    .map((value) => value.trim().replace(/\/+$/, ""))
    .filter(Boolean),
);

if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
  console.warn("[gatherus] SESSION_SECRET is not set. Set a long random value before deploying.");
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  sessionSecret:
    process.env.SESSION_SECRET ?? "gatherus-local-development-secret-please-change-123456",
  appUrl,
  frontendOrigins: [...origins],
  brevoApiKey: process.env.BREVO_API_KEY?.trim() ?? "",
  emailFrom: process.env.EMAIL_FROM?.trim() || "GatherUs <no-reply@gatherus.app>",
  cloudinaryUrl: process.env.CLOUDINARY_URL?.trim() ?? "",
  isProduction: process.env.NODE_ENV === "production",
};
