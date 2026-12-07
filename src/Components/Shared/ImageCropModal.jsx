import { useState, useEffect, useCallback } from "react";
import Cropper from "react-easy-crop";
import { Loader2 } from "lucide-react";
import { getCroppedImageFile } from "../../utils/cropImage.js";
import { Button } from "../ui/button.jsx";
import { Label } from "../ui/label.jsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog.jsx";

// A reusable crop step dropped in front of any photo upload: lets the user
// drag/zoom to choose exactly what gets uploaded, instead of the raw file
// being stretched or auto-resized to fit wherever it ends up displayed.
export default function ImageCropModal({ imageFile, aspect, cropShape = "rect", onCancel, onConfirm }) {
  const [imageSrc, setImageSrc] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Creating AND revoking the object URL inside the same effect (rather
  // than creating it once in a state initializer, with only the revoke in
  // an effect) matters here: React StrictMode mounts effects, tears them
  // down, then mounts them again, so a cleanup-only effect would revoke the
  // one-and-only URL without anything recreating it — the image would then
  // fail to load, rendering as solid black. That's why setting state in this
  // effect is intentional.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const previewUrl = URL.createObjectURL(imageFile);
    setImageSrc(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [imageFile]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleCropComplete = useCallback((_croppedArea, pixelCrop) => {
    setCroppedAreaPixels(pixelCrop);
  }, []);

  const handleConfirm = async () => {
    if (!croppedAreaPixels) return;

    setSaving(true);
    setError("");

    try {
      const croppedFile = await getCroppedImageFile(
        imageSrc,
        croppedAreaPixels,
        imageFile.name,
        imageFile.type || "image/jpeg"
      );
      onConfirm(croppedFile);
    } catch (cropError) {
      console.error("Error cropping image:", cropError);
      setError("Could not crop this image. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    // Always open while mounted; any close request (overlay click, Escape, X)
    // cancels the crop, same as the old modal's overlay click.
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust your photo</DialogTitle>
          <DialogDescription>Drag to reposition and use the slider to zoom.</DialogDescription>
        </DialogHeader>

        <div className="relative h-80 w-full overflow-hidden rounded-lg bg-black">
          {imageSrc && (
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              cropShape={cropShape}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={handleCropComplete}
            />
          )}
        </div>

        <div className="grid gap-2">
          <Label htmlFor="crop-zoom">Zoom</Label>
          <input
            id="crop-zoom"
            type="range"
            min={1}
            max={3}
            step={0.1}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full accent-primary"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={saving}>
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            {saving ? "Cropping..." : "Use Photo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
