import { Router, type Request, type Response } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { prisma } from "../lib/prisma";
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

async function storeImage(req: Request, res: Response) {
  const { buffer, mime } = readImageUpload(req.file);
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
