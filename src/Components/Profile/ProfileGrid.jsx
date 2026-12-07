import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getPostsByProfile } from "../../Services/PostService.js";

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
    return <p className="text-muted-foreground">Loading profile posts...</p>;
  }

  if (posts.length === 0) {
    return (
      <p className="rounded-xl border border-dashed bg-card p-10 text-center text-muted-foreground">
        No posts yet.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
      {posts.map((post) => {
        const imageUrl = post.get("imageUrl");
        const title = post.get("title") || "Untitled meal";

        return (
          <Link
            key={post.id}
            to={`/post/${post.id}`}
            className="group block aspect-square overflow-hidden rounded-xl bg-muted shadow-sm transition-shadow hover:shadow-lg"
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={title}
                className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-3xl opacity-60" aria-hidden="true">
                🍽️
              </div>
            )}
          </Link>
        );
      })}
    </div>
  );
}
