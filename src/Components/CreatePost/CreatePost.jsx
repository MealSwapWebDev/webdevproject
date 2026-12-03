import { useState, useEffect } from "react";
import { createPost, uploadPostImage } from "../../Services/PostService.js";
import { getCurrentUser } from "../../Services/AuthService.js";
import { suggestDietaryTags } from "../../Services/AutoTagService.js";
import { DIETARY_TAGS } from "../../constants/dietaryTags.js";

export default function CreatePost({ onCancel, onCreated }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [dietaryTags, setDietaryTags] = useState([]);
  const [servingsAvailable, setServingsAvailable] = useState("");
  const [prepDate, setPrepDate] = useState("");
  const [transactionType, setTransactionType] = useState("Swap or Sell");
  const [swapPreference, setSwapPreference] = useState("");

  // image upload states
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // AI auto-tag suggestion state
  const [tagSuggestLoading, setTagSuggestLoading] = useState(false);
  const [tagSuggestError, setTagSuggestError] = useState("");

  // image preview effect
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

  // Add or remove a dietary tag
  const handleTagChange = (e) => {
    const tag = e.target.value;

    if (e.target.checked) {
      setDietaryTags([...dietaryTags, tag]);
    } else {
      setDietaryTags(dietaryTags.filter((item) => item !== tag));
    }
  };

  // Ask the AI auto-tag endpoint for suggested dietary tags based on the
  // title/description/photo entered so far, then check those boxes —
  // the user can still add/remove tags by hand before submitting.
  const handleSuggestTags = async () => {
    setTagSuggestError("");
    setTagSuggestLoading(true);

    try {
      const { tags } = await suggestDietaryTags({ title, description, imageFile });
      setDietaryTags((previousTags) => Array.from(new Set([...previousTags, ...tags])));
    } catch (suggestError) {
      console.error("Error suggesting tags:", suggestError);
      setTagSuggestError(suggestError.message || "Could not get tag suggestions.");
    } finally {
      setTagSuggestLoading(false);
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

  return (
    <div className="create-post-form">
      <h2>Create a Food Post</h2>

      <form onSubmit={handleSubmit}>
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

        <label htmlFor="post-image">Upload a Meal Photo</label>
        <input id="post-image" type="file" accept="image/" onChange={(e) => setImageFile(e.target.files[0] || null)} />

        {imagePreview && (
            <div>
                <p>Image Preview:</p>
                <img src={imagePreview} alt="Selected meal preview" style={{ width: "200px", height: "auto" }} />
            </div>
        )}

        <label htmlFor="post-location">Location</label>
        <input
          id="post-location"
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          required
        />

        <p>Dietary Tags</p>

        <button
          type="button"
          onClick={handleSuggestTags}
          disabled={tagSuggestLoading || (!title && !description && !imageFile)}
        >
          {tagSuggestLoading ? "Suggesting..." : "✨ Suggest Tags"}
        </button>

        {tagSuggestError && <p role="alert">{tagSuggestError}</p>}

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