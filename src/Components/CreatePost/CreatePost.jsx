import { useState, useEffect } from "react";
import { createPost, uploadPostImage } from "../../Services/PostService.js";
import { getCurrentUser } from "../../Services/AuthService.js";
import { analyzeMealPhoto } from "../../Services/MealAnalysisService.js";
import { DIETARY_TAGS } from "../../constants/dietaryTags.js";
import LocationPicker from "./LocationPicker.jsx";
import PhotoDropzone from "../Shared/PhotoDropzone.jsx";
import ImageCropModal from "../Shared/ImageCropModal.jsx";
import { Loader2 } from "lucide-react";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { Label } from "../ui/label.jsx";
import { Textarea } from "../ui/textarea.jsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select.jsx";

const TRANSACTION_TYPES = ["Swap Only", "Sell Only", "Swap or Sell"];

// Section heading style shared by the form's fieldsets.
const LEGEND_CLASS = "mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase";

export default function CreatePost({ onCancel, onCreated }) {
  // "upload" - only the photo picker is shown.
  // "form" - the full form is shown, pre-filled from the photo analysis
  // (or left blank if the user skipped it / analysis failed).
  const [step, setStep] = useState("upload");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [geoLocation, setGeoLocation] = useState(null);
  const [dietaryTags, setDietaryTags] = useState([]);
  const [servingsAvailable, setServingsAvailable] = useState("");
  const [prepDate, setPrepDate] = useState("");
  const [transactionType, setTransactionType] = useState("Swap or Sell");
  const [swapPreference, setSwapPreference] = useState("");
  const [price, setPrice] = useState("");

  const requiresPrice = transactionType === "Sell Only" || transactionType === "Swap or Sell";

  // image upload states
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [pendingImageFile, setPendingImageFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // AI photo-analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");

  // image preview effect. Setting state here is intentional: the object URL
  // is an external resource that must be created and revoked together in
  // one effect to stay StrictMode-safe (see ImageCropModal.jsx).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!imageFile) {
        setImagePreview("");
        return;
    }

    const previewUrl = URL.createObjectURL(imageFile);
    setImagePreview(previewUrl);

    return () => {
        URL.revokeObjectURL(previewUrl);
    };
  }, [imageFile]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Analyze a newly-selected photo with Gemini, pre-fill the form from the
  // result, then reveal the form either way — a failed/unavailable
  // analysis should never block creating a post, just mean a blank form.
  const handleImageSelected = async (file) => {
    if (!file) return;

    setImageFile(file);
    setAnalyzeError("");
    setAnalyzing(true);

    try {
      const result = await analyzeMealPhoto(file);
      // Only fill in fields that are still empty, so adding/replacing a
      // photo from the manual-entry form never overwrites what the user
      // already typed.
      setTitle((prev) => prev || result.title || "");
      setDescription((prev) => prev || result.description || "");
      setDietaryTags((prev) => (prev.length > 0 ? prev : result.tags || []));
    } catch (suggestError) {
      console.error("Error analyzing photo:", suggestError);
      setAnalyzeError("Could not analyze the photo automatically — fill in the details below.");
    } finally {
      setAnalyzing(false);
      setStep("form");
    }
  };

  // Add or remove a dietary tag
  const handleTagChange = (e) => {
    const tag = e.target.value;

    if (e.target.checked) {
      setDietaryTags([...dietaryTags, tag]);
    } else {
      setDietaryTags(dietaryTags.filter((item) => item !== tag));
    }
  };

  // Submit the new post
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const currentUser = getCurrentUser();

    if (!currentUser) {
      setError("You must be logged in to create a post.");
      return;
    }

    if (!location || !geoLocation) {
      setError("Please select a location from the search results.");
      return;
    }

    if (requiresPrice && (!price || Number(price) <= 0)) {
      setError("Please set a price for your meal.");
      return;
    }

    setLoading(true);

    try {
      const firstName = currentUser.get("firstName") || "";
      const lastName = currentUser.get("lastName") || "";
      const cookName = `${firstName} ${lastName}`.trim() || currentUser.get("username");

      // upload image and get its URL
      const imageUrl = await uploadPostImage(imageFile);


      await createPost({
        userId: currentUser.id,
        cookName,
        location,
        geoLocation,
        mealId: crypto.randomUUID(),
        title,
        description,
        imageUrl: imageUrl,
        dietaryTags,
        servingsAvailable: Number(servingsAvailable),
        prepDate,
        transactionType,
        swapPreference,
        price: requiresPrice ? Number(price) : undefined,
      });

      alert("Your post was created successfully!");

      if (onCreated) {
        onCreated();
      }

      if (onCancel) {
        onCancel();
      }
    } catch (error) {
      console.error("Error creating post:", error);
      setError("Could not create your post. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Crop step shown in front of either photo picker (initial upload or
  // "Replace photo"); same handlers as before.
  const cropModal = pendingImageFile && (
    <ImageCropModal
      imageFile={pendingImageFile}
      aspect={4 / 3}
      cropShape="rect"
      onCancel={() => setPendingImageFile(null)}
      onConfirm={(croppedFile) => {
        setPendingImageFile(null);
        handleImageSelected(croppedFile);
      }}
    />
  );

  if (step === "upload") {
    return (
      <div className="create-post-form grid gap-4">
        <p className="text-sm text-muted-foreground">
          Upload a photo of your meal and we'll suggest a title, description, and dietary tags for you to review.
        </p>

        <PhotoDropzone
          id="post-image"
          label="Upload a Meal Photo"
          disabled={analyzing}
          previewUrl={imagePreview}
          onFileSelected={setPendingImageFile}
        />

        {cropModal}

        {analyzing && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Analyzing your photo...
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="secondary" onClick={() => setStep("form")} disabled={analyzing}>
            Skip and fill out manually
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="create-post-form">
      {analyzeError && (
        <p role="alert" className="mb-4 rounded-lg bg-sell px-3 py-2 text-sm text-sell-foreground">
          {analyzeError}
        </p>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6">
        <fieldset>
          <legend className={LEGEND_CLASS}>Meal Photo</legend>
          {imagePreview ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <img
                src={imagePreview}
                alt="Selected meal preview"
                className="aspect-[4/3] w-full rounded-xl object-cover sm:w-56"
              />
              <div className="grid gap-2">
                <PhotoDropzone
                  id="post-image-replace"
                  label="Replace photo"
                  variant="replace"
                  disabled={analyzing}
                  onFileSelected={setPendingImageFile}
                />
                {analyzing && (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Re-analyzing your photo...
                  </p>
                )}
              </div>
            </div>
          ) : (
            <PhotoDropzone
              id="post-image"
              label="Upload a Meal Photo"
              disabled={analyzing}
              onFileSelected={setPendingImageFile}
            />
          )}
          {cropModal}
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className={LEGEND_CLASS}>Details</legend>

          <div className="grid gap-2">
            <Label htmlFor="post-title">Meal Name</Label>
            <Input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="post-description">Description</Label>
            <Textarea
              id="post-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="min-h-24"
            />
          </div>
        </fieldset>

        <fieldset className="grid gap-2">
          <legend className={LEGEND_CLASS}>Location</legend>
          <LocationPicker
            value={location}
            onSelect={(label, geo) => {
              setLocation(label);
              setGeoLocation(geo);
            }}
          />
        </fieldset>

        <fieldset>
          <legend className={LEGEND_CLASS}>Dietary Tags</legend>
          <div className="flex flex-wrap gap-2">
            {DIETARY_TAGS.map((tag) => {
              const tagId = `post-tag-${tag.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

              return (
                <label
                  key={tag}
                  htmlFor={tagId}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-accent has-[:checked]:border-primary has-[:checked]:bg-secondary has-[:checked]:text-secondary-foreground has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50"
                >
                  <input
                    id={tagId}
                    type="checkbox"
                    value={tag}
                    checked={dietaryTags.includes(tag)}
                    onChange={handleTagChange}
                    className="size-4 accent-primary"
                  />
                  {tag}
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="grid gap-4">
          <legend className={LEGEND_CLASS}>Servings & Swap</legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="post-servings">Servings Available</Label>
              <Input
                id="post-servings"
                type="number"
                min="1"
                value={servingsAvailable}
                onChange={(e) => setServingsAvailable(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="post-date">Preparation Date</Label>
              <Input
                id="post-date"
                type="date"
                value={prepDate}
                onChange={(e) => setPrepDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="post-transaction">Transaction Type</Label>
            <Select value={transactionType} onValueChange={setTransactionType}>
              <SelectTrigger id="post-transaction" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TRANSACTION_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {requiresPrice && (
            <div className="grid gap-2">
              <Label htmlFor="post-price">Price</Label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                >
                  $
                </span>
                <Input
                  id="post-price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="pl-6"
                  required
                />
              </div>
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="post-swap">What would you like to swap for?</Label>
            <Input
              id="post-swap"
              type="text"
              value={swapPreference}
              onChange={(e) => setSwapPreference(e.target.value)}
              placeholder="Optional"
            />
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
            {loading ? "Creating Post..." : "Share Post"}
          </Button>
        </div>
      </form>
    </div>
  );
}
