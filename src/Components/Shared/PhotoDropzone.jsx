import { ImagePlus, RefreshCw } from "lucide-react";
import { buttonVariants } from "../ui/button.jsx";
import { cn } from "../../lib/utils.js";

/**
 * Styled image file input (meal photos in CreatePost, avatars in
 * ProfileHeader). The real <input type="file"> stays in the DOM (visually
 * hidden but focusable) and its <label> is the visible control, so clicking
 * or pressing Enter/Space opens the file picker.
 * - variant "dropzone": large dashed 4:3 area that shows the preview once set.
 * - variant "replace": compact outline button for picking/swapping a photo.
 * Picking a file calls onFileSelected(file) and clears the input so the same
 * file can be picked again, exactly like the original inline inputs.
 */
export default function PhotoDropzone({
  id,
  label,
  disabled = false,
  previewUrl = "",
  previewAlt = "Selected meal preview",
  variant = "dropzone",
  onFileSelected,
}) {
  const handleChange = (e) => {
    const file = e.target.files[0] || null;
    if (file) onFileSelected(file);
    e.target.value = "";
  };

  const input = (
    <input
      id={id}
      type="file"
      accept="image/*"
      disabled={disabled}
      onChange={handleChange}
      className="peer sr-only"
    />
  );

  if (variant === "replace") {
    return (
      <div>
        {input}
        <label
          htmlFor={id}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "cursor-pointer peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-disabled:pointer-events-none peer-disabled:opacity-50"
          )}
        >
          <RefreshCw aria-hidden="true" />
          {label}
        </label>
      </div>
    );
  }

  return (
    <div>
      {input}
      <label
        htmlFor={id}
        className="flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed border-border bg-muted/50 p-6 text-center transition-colors hover:border-primary hover:bg-secondary peer-focus-visible:border-primary peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50 peer-disabled:cursor-not-allowed peer-disabled:opacity-60"
      >
        {previewUrl ? (
          <>
            <span className="sr-only">{label}</span>
            <img src={previewUrl} alt={previewAlt} className="size-full rounded-lg object-cover" />
          </>
        ) : (
          <>
            <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
              <ImagePlus className="size-6" aria-hidden="true" />
            </span>
            <span className="font-semibold">{label}</span>
            <span className="text-sm text-muted-foreground">Click to choose a photo of your meal</span>
          </>
        )}
      </label>
    </div>
  );
}
