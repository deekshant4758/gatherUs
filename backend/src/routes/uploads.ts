import { createHash } from "node:crypto";
import { Router, type Request, type Response } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma";
import { env } from "../lib/env";
import { asyncHandler } from "../lib/errors";
import { readImageUpload } from "../lib/uploads";
import { requireActiveOrganization, requireAuth } from "../lib/auth";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

const publicUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many image uploads. Please wait a little while and try again." },
});

async function uploadToCloudinary(buffer: Buffer, mime: string): Promise<string> {
  const parsed = new URL(env.cloudinaryUrl);
  const cloudName = parsed.hostname;
  const apiKey = decodeURIComponent(parsed.username);
  const apiSecret = decodeURIComponent(parsed.password);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHash("sha1").update(`timestamp=${timestamp}${apiSecret}`).digest("hex");

  const body = new FormData();
  body.append("file", `data:${mime};base64,${buffer.toString("base64")}`);
  body.append("api_key", apiKey);
  body.append("timestamp", timestamp);
  body.append("signature", signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body,
  });
  if (!response.ok) {
    throw new Error(`Cloudinary responded ${response.status}: ${await response.text()}`);
  }
  const data = (await response.json()) as { secure_url?: string };
  if (!data.secure_url) throw new Error("Cloudinary did not return an image URL.");
  return data.secure_url;
}

async function storeImage(req: Request, res: Response) {
  const { buffer, mime } = readImageUpload(req.file);

  if (env.cloudinaryUrl) {
    try {
      const url = await uploadToCloudinary(buffer, mime);
      res.status(201).json({ url });
      return;
    } catch (error) {
      console.error("[gatherus:uploads] Cloudinary upload failed, falling back to database:", error);
    }
  }

  const bytes = new Uint8Array(buffer.byteLength);
  bytes.set(buffer);
  const image = await prisma.upload.create({
    data: { mime, data: bytes, size: bytes.byteLength },
    select: { id: true },
  });
  res.status(201).json({ url: `/api/images/${image.id}`, id: image.id });
}

// A new organization needs to upload a logo before it has a session.
router.post(
  "/signup",
  publicUploadLimiter,
  upload.single("file"),
  asyncHandler(storeImage),
);

router.post(
  "/",
  requireAuth("ORG"),
  requireActiveOrganization,
  upload.single("file"),
  asyncHandler(storeImage),
);

export default router;
