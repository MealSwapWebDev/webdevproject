import { useState, useEffect, useCallback } from "react";
import Cropper from "react-easy-crop";
import CreatePostModal from "../CreatePost/CreatePostModal.jsx";
import { getCroppedImageFile } from "../../utils/cropImage.js";
import "./ImageCropModal.css";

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
    <CreatePostModal isOpen onClose={onCancel}>
      <div className="image-crop-modal">
        <h2>Adjust your photo</h2>

        <div className="image-crop-area">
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

        <label htmlFor="crop-zoom">Zoom</label>
        <input
          id="crop-zoom"
          type="range"
          min={1}
          max={3}
          step={0.1}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
        />

        {error && <p role="alert">{error}</p>}

        <div className="image-crop-actions">
          <button type="button" onClick={handleConfirm} disabled={saving}>
            {saving ? "Cropping..." : "Use Photo"}
          </button>
          <button type="button" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        </div>
      </div>
    </CreatePostModal>
  );
}
