import { Router } from "express";
import { prisma } from "../lib/prisma";
import { ApiError, asyncHandler } from "../lib/errors";

const router = Router();

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const image = await prisma.upload.findUnique({
      where: { id: req.params.id },
      select: { mime: true, data: true, createdAt: true },
    });
    if (!image) throw new ApiError(404, "Image not found.");

    res.setHeader("Content-Type", image.mime);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Last-Modified", image.createdAt.toUTCString());
    res.send(Buffer.from(image.data));
  }),
);

export default router;
