import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getPostsByProfile } from "../../Services/PostService.js";
import "./Profile.css";

/**
 * ProfileGrid Component
 * Renders the profile's posts as an Instagram-style grid of image
 * thumbnails; clicking one opens that post's detail page.
 */
export default function ProfileGrid({ userId }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    const loadPosts = async () => {
      try {
        const data = await getPostsByProfile(userId);
        if (!cancelled) setPosts(data);
      } catch (error) {
        console.error("Error fetching profile posts:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPosts();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) {
    return <p>Loading profile posts...</p>;
  }

  if (posts.length === 0) {
    return <p>No posts yet.</p>;
  }

  return (
    <div className="profile-grid">
      {posts.map((post) => {
        const imageUrl = post.get("imageUrl");
        const title = post.get("title") || "Untitled meal";

        return (
          <Link key={post.id} to={`/post/${post.id}`} className="profile-grid-item">
            {imageUrl ? (
              <img src={imageUrl} alt={title} />
            ) : (
              <div className="profile-grid-placeholder" aria-hidden="true">🍽️</div>
            )}
          </Link>
        );
      })}
    </div>
  );
}
