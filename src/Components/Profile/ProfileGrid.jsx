import { useState, useEffect } from "react";
import { getPostsByProfile } from "../../Services/PostService.js";

/**
 * ProfileGrid Component
 * Renders the profiles's picture, bio, and a grid of the profile's posted meals
 */
export default function ProfileGrid({ userId }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadPosts = async () => {
      try {
        const data = await getPostsByProfile(userId);
        setPosts(data);
      } catch (error) {
        console.error("Error fetching profile posts:", error);
      } finally {
        setLoading(false);
      }
    };

    loadPosts();
  }, [userId]);

  if (loading) {
    return <p>Loading profile posts...</p>;
  }

  return (
    <div className="profileGrid">
      {posts.length === 0 ? (
        <p>No posts yet.</p>
      ) : (
        posts.map((post) => (
          <div key={post.id}>
            {post.get("imageUrl") && (
              <img
                src={post.get("imageUrl")}
                alt={post.get("title")}
              />
            )}
            <h3>{post.get("title")}</h3>
            <p>{post.get("description")}</p>
          </div>
        ))
      )}
    </div>
  );
}
