const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

function detectMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  if (buffer.length >= 6 && buffer.toString("ascii", 0, 3) === "GIF") {
    return "image/gif";
  }
  return null;
}

export function readImageUpload(file: Express.Multer.File | undefined): { buffer: Buffer; mime: string } {
  if (!file) {
    const error = new Error("Choose an image to upload.") as Error & { status?: number };
    error.status = 400;
    throw error;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    const error = new Error("Images must be 2 MB or smaller.") as Error & { status?: number };
    error.status = 400;
    throw error;
  }
  const mime = detectMime(file.buffer);
  if (!mime) {
    const error = new Error("Upload a JPG, PNG, WebP or GIF image.") as Error & { status?: number };
    error.status = 400;
    throw error;
  }
  return { buffer: file.buffer, mime };
}
