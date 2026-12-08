import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { Prisma } from "@prisma/client";
import { env } from "./lib/env";
import { ApiError } from "./lib/errors";
import { requireActiveOrganization, requireAuth } from "./lib/auth";
import authRouter from "./routes/auth";
import adminRouter from "./routes/admin";
import organizationRouter from "./routes/organization";
import eventsRouter from "./routes/events";
import publicRouter from "./routes/public";
import uploadsRouter from "./routes/uploads";
import imagesRouter from "./routes/images";

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: false,
  }),
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.frontendOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "gatherus-api" });
});

app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/public", publicRouter);
app.use("/api/images", imagesRouter);
app.use("/api/uploads", uploadsRouter);

app.use("/api", requireAuth("ORG"), requireActiveOrganization, organizationRouter);
app.use("/api", requireAuth("ORG"), requireActiveOrganization, eventsRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof ApiError) {
    res.status(error.status).json({ error: error.message, fieldErrors: error.fieldErrors });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      res.status(409).json({ error: "That value is already in use. Please try something else." });
      return;
    }
    if (error.code === "P2025") {
      res.status(404).json({ error: "The requested record was not found." });
      return;
    }
  }

  if (typeof error === "object" && error !== null) {
    const candidate = error as { status?: number; code?: string; message?: string; type?: string };
    if (candidate.type === "entity.parse.failed") {
      res.status(400).json({ error: "The request body is not valid JSON." });
      return;
    }
    if (candidate.code === "LIMIT_FILE_SIZE") {
      res.status(400).json({ error: "Images must be 2 MB or smaller." });
      return;
    }
    if (candidate.status && candidate.status >= 400 && candidate.status < 500) {
      res.status(candidate.status).json({ error: candidate.message ?? "Invalid request." });
      return;
    }
  }

  console.error("[gatherus:api] Unhandled error:", error);
  res.status(500).json({ error: "Something went wrong on our side. Please try again." });
});

app.listen(env.port, () => {
  console.info(`[gatherus:api] Listening on http://localhost:${env.port}`);
});

export { app };
