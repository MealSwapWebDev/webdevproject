import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Parse from "parse";
import { getAllPosts } from "../../Services/PostService.js";
import { createOrGetSwapSession } from "../../Services/SwapService.js";
import FeedList from "./FeedList.jsx";
import Navbar from "../Navigation/Navbar.jsx";
import CreatePost from "../CreatePost/CreatePost.jsx"
import FeedMap from "../Map/FeedMap.jsx";
import "./Feed.css";

/**
 * The Home component, which displays the feed of meals and allows users to filter, search, like, and request swaps for meals.
 * @returns {JSX.Element} The Home component.
 */
function Home() {
  const navigate = useNavigate();

  // State variables
  const [posts, setPosts] = useState([]);
  const [filter, setFilter] = useState("All");
  const [transactionType, setTransactionType] = useState("All"); 
  const [query, setQuery] = useState("");
  const [likes, setLikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [hoveredPostId, setHoveredPostId] = useState(null);
  const [selectedPostId, setSelectedPostId] = useState(null);

  // Draggable split between the map and the card list when they're
  // stacked (narrow viewport) — has no effect in the side-by-side layout.
  const [mapPaneHeight, setMapPaneHeight] = useState(320);
  const layoutRef = useRef(null);
  const isDraggingRef = useRef(false);

  const handleResizeStart = useCallback((e) => {
    e.preventDefault();
    isDraggingRef.current = true;
  }, []);

  useEffect(() => {
    const handlePointerMove = (e) => {
      if (!isDraggingRef.current || !layoutRef.current) return;
      const rect = layoutRef.current.getBoundingClientRect();
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const newHeight = Math.min(Math.max(clientY - rect.top, 160), rect.height - 160);
      setMapPaneHeight(newHeight);
    };

    const handlePointerUp = () => {
      isDraggingRef.current = false;
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  // Load posts from Parse when component mounts
  useEffect(() => {
    const loadPosts = async () => {
      try {
        const data = await getAllPosts();
        setPosts(data);
      } catch (error) {
        console.error("Error loading posts:", error);
        setError("Could not load posts. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadPosts();
  }, []);

  // Updates filter when user selects different option
  const handleFilterChange = (e) => {
    setFilter(e.target.value);
  };

  // Updates transaction type when user selects different option
  const handleTransactionChange = (e) => {
    setTransactionType(e.target.value);
  };

  // Updates search query when user types
  const handleSearchChange = (e) => {
    setQuery(e.target.value);
  };

  // Adds/removes post from user's liked posts
  const handleLike = (postId) => {
    if (likes.includes(postId)) {
      setLikes(likes.filter((id) => id !== postId));
    } else {
      setLikes([...likes, postId]);
    }
  };

  // Starts (or reopens) a swap chat with the post's owner, then takes the
  // user straight into it.
  const handleSwapRequest = async (postId, cookName, ownerId) => {
    const currentUser = Parse.User.current();

    if (!currentUser) {
      alert("Please log in to request a swap.");
      return;
    }

    if (!ownerId) {
      alert(`Sorry, ${cookName}'s post isn't linked to a user account yet, so a swap chat can't be started.`);
      return;
    }

    if (ownerId === currentUser.id) {
      alert("You can't request a swap on your own post.");
      return;
    }

    try {
      const session = await createOrGetSwapSession({
        postId,
        requesterId: currentUser.id,
        requesterName: currentUser.get("firstName") || currentUser.get("username") || "A user",
        ownerId,
        ownerName: cookName,
      });
      navigate(`/messages/${session.id}`);
    } catch (swapError) {
      console.error("Error starting swap chat:", swapError);
      alert("Could not start a swap chat. Please try again.");
    }
  };

  // Filter posts using fileds from parse post objects
  const filteredMeals = posts.filter((post) => {
    const dietaryTags = post.get("dietaryTags") || [];
    const title = post.get("title") || "";
    const cookName = post.get("cookName") || "";
    // const postTransactionType = post.get("transactionType");

    if (filter !== "All" && !dietaryTags.includes(filter)) {
      return false;
    }

    if (
      query.trim() !== "" && !title.toLowerCase().includes(query.toLowerCase()) && !cookName.toLowerCase().includes(query.toLowerCase())
    ) {
      return false;
    }

    return true;
  });

  if (loading) {
    return <p>Loading posts...</p>
  }

  if (error) {
    return (
      <div role="alert">
        <p>{error}</p>
        <button
          type="button"
          onClick={() => {
            setError("");
            setLoading(true);
            getAllPosts()
              .then(setPosts)
              .catch((loadError) => {
                console.error("Error retrying posts:", loadError);
                setError("Could not load posts. Please try again.");
              })
              .finally(() => setLoading(false));
          }}
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="feed">
      <Navbar />

      <h1>Campus Food Feed</h1>
      <p>See what people are cooking around campus!</p>

      <hr />

    <button onClick={() => setShowCreatePost(!showCreatePost)}>
      {showCreatePost ? "Cancel" : "+ Create Post"}
    </button>

    <hr />

    {showCreatePost && (
      <CreatePost />
    )}

      <label htmlFor="dietary-filter">Filter Meals: </label>

      <select id="dietary-filter" value={filter} onChange={handleFilterChange}>
        <option value="All">All</option>
        <option value="High-Protein">High-Protein</option>
        <option value="Nut-Free">Nut-Free</option>
        <option value="Vegetarian">Vegetarian</option>
        <option value="Vegan">Vegan</option>
      </select>

      <br />

      <label htmlFor="transaction-filter">Transaction Type: </label>

      <select id="transaction-filter" value={transactionType} onChange={handleTransactionChange}>
        <option value="All">All</option>
        <option value="Swap Only">Swap Only</option>
        <option value="Sell Only">Sell Only</option>
        <option value="Swap or Sell">Swap or Sell</option>
      </select>

      <br />
      <hr />

      <label htmlFor="meal-search">Search Meals or Cooks: </label>

      <input
        id="meal-search"
        type="text"
        value={query}
        onChange={handleSearchChange}
        placeholder="Search"
      />

      <hr />

      <div
        className="feed-layout"
        ref={layoutRef}
        style={{ "--map-pane-height": `${mapPaneHeight}px` }}
      >
        <div className="feed-map-pane">
          <FeedMap
            posts={filteredMeals}
            hoveredPostId={hoveredPostId}
            onHoverPost={setHoveredPostId}
            selectedPostId={selectedPostId}
            onSelectPost={setSelectedPostId}
          />
        </div>

        <div
          className="feed-resize-handle"
          onPointerDown={handleResizeStart}
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize map and card list"
        />

        <div className="feed-posts-pane">
          <FeedList
            meals={filteredMeals}
            likes={likes}
            onLike={handleLike}
            onRequestSwap={handleSwapRequest}
            hoveredPostId={hoveredPostId}
            onHoverPost={setHoveredPostId}
            selectedPostId={selectedPostId}
          />
        </div>
      </div>
  </div>
  );
}

export default Home;