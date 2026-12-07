import { useState, useEffect } from "react";
import { createPost, uploadPostImage } from "../../Services/PostService.js";
import { getCurrentUser } from "../../Services/AuthService.js";
import { analyzeMealPhoto } from "../../Services/MealAnalysisService.js";
import { DIETARY_TAGS } from "../../constants/dietaryTags.js";
import LocationPicker from "./LocationPicker.jsx";
import ImageCropModal from "../Shared/ImageCropModal.jsx";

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
      setTitle(result.title || "");
      setDescription(result.description || "");
      setDietaryTags(result.tags || []);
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

  if (step === "upload") {
    return (
      <div className="create-post-form">
        <h2>Create a Food Post</h2>
        <p>Upload a photo of your meal and we'll suggest a title, description, and dietary tags for you to review.</p>

        <label htmlFor="post-image">Upload a Meal Photo</label>
        <input
          id="post-image"
          type="file"
          accept="image/*"
          disabled={analyzing}
          onChange={(e) => {
            const file = e.target.files[0] || null;
            if (file) setPendingImageFile(file);
            e.target.value = "";
          }}
        />

        {pendingImageFile && (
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
        )}

        {analyzing && <p>Analyzing your photo...</p>}

        {imagePreview && (
          <div>
            <p>Image Preview:</p>
            <img src={imagePreview} alt="Selected meal preview" style={{ width: "200px", height: "auto" }} />
          </div>
        )}

        <button type="button" onClick={() => setStep("form")} disabled={analyzing}>
          Skip and fill out manually
        </button>

        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="create-post-form">
      <h2>Create a Food Post</h2>

      {analyzeError && <p role="alert">{analyzeError}</p>}

      <form onSubmit={handleSubmit}>
        {imagePreview && (
          <div>
            <p>Meal Photo:</p>
            <img src={imagePreview} alt="Selected meal preview" style={{ width: "200px", height: "auto" }} />
            <label htmlFor="post-image-replace">Replace photo</label>
            <input
              id="post-image-replace"
              type="file"
              accept="image/*"
              disabled={analyzing}
              onChange={(e) => {
                const file = e.target.files[0] || null;
                if (file) setPendingImageFile(file);
                e.target.value = "";
              }}
            />
            {pendingImageFile && (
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
            )}
            {analyzing && <p>Re-analyzing your photo...</p>}
          </div>
        )}

        <label htmlFor="post-title">Meal Name</label>
        <input
          id="post-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <label htmlFor="post-description">Description</label>
        <textarea
          id="post-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        <LocationPicker
          value={location}
          onSelect={(label, geo) => {
            setLocation(label);
            setGeoLocation(geo);
          }}
        />

        <p>Dietary Tags</p>

        {DIETARY_TAGS.map((tag) => (
          <label key={tag}>
            <input
              type="checkbox"
              value={tag}
              checked={dietaryTags.includes(tag)}
              onChange={handleTagChange}
            />
            {tag}
          </label>
        ))}

        <label htmlFor="post-servings">Servings Available</label>
        <input
          id="post-servings"
          type="number"
          min="1"
          value={servingsAvailable}
          onChange={(e) => setServingsAvailable(e.target.value)}
          required
        />

        <label htmlFor="post-date">Preparation Date</label>
        <input
          id="post-date"
          type="date"
          value={prepDate}
          onChange={(e) => setPrepDate(e.target.value)}
          required
        />

        <label htmlFor="post-transaction">Transaction Type</label>
        <select
          id="post-transaction"
          value={transactionType}
          onChange={(e) => setTransactionType(e.target.value)}
        >
          <option value="Swap Only">Swap Only</option>
          <option value="Sell Only">Sell Only</option>
          <option value="Swap or Sell">Swap or Sell</option>
        </select>

        <label htmlFor="post-swap">What would you like to swap for?</label>
        <input
          id="post-swap"
          type="text"
          value={swapPreference}
          onChange={(e) => setSwapPreference(e.target.value)}
          placeholder="Optional"
        />

        {error && <p role="alert">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Creating Post..." : "Share Post"}
        </button>

        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </form>
    </div>
  );
}
