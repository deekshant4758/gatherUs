import { useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { assetUrl, uploadImage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui";

export function ImageUpload({
  value,
  onChange,
  label = "Image",
  hint = "JPG, PNG or WebP. Up to 2 MB after compression.",
  aspect = "banner",
  maxDimension = 1600,
  uploadPath = "/api/uploads",
  className,
}: {
  value: string | null;
  onChange: (value: string | null) => void;
  label?: string;
  hint?: string;
  aspect?: "banner" | "logo" | "square";
  maxDimension?: number;
  uploadPath?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const url = await uploadImage(file, maxDimension, uploadPath);
      onChange(url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The image could not be uploaded.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">Optional</span>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />
      {value ? (
        aspect === "logo" ? (
          <div className="flex items-center gap-4 rounded-lg border border-border bg-muted/20 p-3">
            <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-card">
              <img src={assetUrl(value)} alt="" className="size-full object-contain p-1" />
              {uploading ? (
                <div className="absolute inset-0 grid place-items-center bg-black/40">
                  <Loader2 className="size-5 animate-spin text-white" />
                </div>
              ) : null}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs leading-relaxed text-muted-foreground">
                Square logo. It appears in the workspace and on your event pages.
              </p>
              <div className="mt-2 flex gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => inputRef.current?.click()}
                  disabled={uploading}
                >
                  Replace
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                  onClick={() => onChange(null)}
                  disabled={uploading}
                >
                  <Trash2 className="size-3.5" />
                  Remove
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-muted/30">
            <div
              className={cn(
                "relative w-full overflow-hidden bg-muted",
                aspect === "banner" ? "aspect-[3/1]" : "aspect-square",
              )}
            >
              <img src={assetUrl(value)} alt="" className="size-full object-cover" />
              {uploading ? (
                <div className="absolute inset-0 grid place-items-center bg-black/40">
                  <Loader2 className="size-6 animate-spin text-white" />
                </div>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border p-2">
              <span className="pl-1 text-xs text-muted-foreground">Image saved</span>
              <div className="flex gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => inputRef.current?.click()}
                  disabled={uploading}
                >
                  Replace
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                  onClick={() => onChange(null)}
                  disabled={uploading}
                >
                  <Trash2 className="size-3.5" />
                  Remove
                </Button>
              </div>
            </div>
          </div>
        )
      ) : aspect === "logo" ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex w-full items-center gap-4 rounded-lg border-2 border-dashed border-border bg-muted/20 p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/[0.03] disabled:opacity-60"
        >
          <span className="grid size-20 shrink-0 place-items-center rounded-xl border border-border bg-card text-muted-foreground">
            {uploading ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium">{uploading ? "Uploading…" : "Upload logo"}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{hint}</span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/20 px-4 text-center transition-colors hover:border-primary/40 hover:bg-primary/[0.03] disabled:opacity-60",
            aspect === "banner" ? "min-h-28" : "min-h-24",
          )}
        >
          {uploading ? (
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          ) : (
            <Upload className="size-5 text-muted-foreground" />
          )}
          <span className="text-sm font-medium">{uploading ? "Uploading…" : "Upload image"}</span>
          <span className="max-w-xs text-xs leading-relaxed text-muted-foreground">{hint}</span>
        </button>
      )}
      {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}
    </div>
  );
}
