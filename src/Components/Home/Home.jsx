import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Parse from "parse";
import { getAllPosts, likePost, unlikePost } from "../../Services/PostService.js";
import { createOrGetSwapSession } from "../../Services/SwapService.js";
import { getUserDisplayName } from "../../Services/MessageService.js";
import FeedList from "./FeedList.jsx";
import Navbar from "../Navigation/Navbar.jsx";
import FeedMap from "../Map/FeedMap.jsx";
import { DIETARY_TAGS } from "../../constants/dietaryTags.js";
import { Loader2, Search } from "lucide-react";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { Label } from "../ui/label.jsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select.jsx";

const TRANSACTION_TYPES = ["Swap Only", "Sell Only", "Swap or Sell"];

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hoveredPostId, setHoveredPostId] = useState(null);
  const [selectedPostId, setSelectedPostId] = useState(null);

  // Current visible bounds of the companion map (a Leaflet LatLngBounds),
  // used to narrow the card list to only what's in view. Null until the
  // map reports its first bounds.
  const [mapBounds, setMapBounds] = useState(null);
  const handleBoundsChange = useCallback((bounds) => {
    setMapBounds(bounds);
  }, []);

  // Draggable split between the map and the card list when they're
  // stacked (narrow viewport) — has no effect in the side-by-side layout.
  const [mapPaneHeight, setMapPaneHeight] = useState(320);
  const layoutRef = useRef(null);
  const isDraggingRef = useRef(false);

  // Guards against double-firing a swap request (e.g. a fast double-click)
  // creating two SwapSession rows for the same (post, requester) pair.
  const pendingSwapRequestsRef = useRef(new Set());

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

  // Updates filter when user selects different option (shadcn Select passes
  // the selected value directly)
  const handleFilterChange = (value) => {
    setFilter(value);
  };

  // Updates transaction type when user selects different option
  const handleTransactionChange = (value) => {
    setTransactionType(value);
  };

  // Updates search query when user types
  const handleSearchChange = (e) => {
    setQuery(e.target.value);
  };

  // Adds/removes post from user's liked posts. Persisted on the Post
  // itself (likedBy array), not just local state, so it survives a reload.
  const handleLike = async (postId) => {
    const currentUser = Parse.User.current();

    if (!currentUser) {
      alert("Please log in to like a post.");
      return;
    }

    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const likedBy = post.get("likedBy") || [];
    const alreadyLiked = likedBy.includes(currentUser.id);

    try {
      if (alreadyLiked) {
        await unlikePost(postId, currentUser.id);
      } else {
        await likePost(postId, currentUser.id);
      }

      setPosts((prevPosts) =>
        prevPosts.map((p) => {
          if (p.id !== postId) return p;

          const updatedLikedBy = alreadyLiked
            ? likedBy.filter((id) => id !== currentUser.id)
            : [...likedBy, currentUser.id];
          p.set("likedBy", updatedLikedBy);
          return p;
        })
      );
    } catch (likeError) {
      console.error("Error updating like:", likeError);
      alert("Could not update like. Please try again.");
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

    if (pendingSwapRequestsRef.current.has(postId)) {
      return;
    }
    pendingSwapRequestsRef.current.add(postId);

    try {
      const session = await createOrGetSwapSession({
        postId,
        requesterId: currentUser.id,
        requesterName: getUserDisplayName(currentUser),
        ownerId,
        ownerName: cookName,
      });
      navigate(`/messages/${session.id}`);
    } catch (swapError) {
      console.error("Error starting swap chat:", swapError);
      alert("Could not start a swap chat. Please try again.");
    } finally {
      pendingSwapRequestsRef.current.delete(postId);
    }
  };

  // Filter posts using fileds from parse post objects
  const filteredMeals = posts.filter((post) => {
    const dietaryTags = post.get("dietaryTags") || [];
    const title = post.get("title") || "";
    const cookName = post.get("cookName") || "";
    const postTransactionType = post.get("transactionType") || "";

    if (filter !== "All" && !dietaryTags.includes(filter)) {
      return false;
    }

    if (transactionType !== "All" && postTransactionType !== transactionType) {
      return false;
    }

    if (
      query.trim() !== "" && !title.toLowerCase().includes(query.toLowerCase()) && !cookName.toLowerCase().includes(query.toLowerCase())
    ) {
      return false;
    }

    return true;
  });

  // Further narrow the card list to posts currently in the map's visible
  // area. Posts without a geoLocation have no pin to be "in view", so they
  // stay visible regardless (same as before this feature existed).
  const visibleMeals = mapBounds
    ? filteredMeals.filter((post) => {
        const geo = post.get("geoLocation");
        if (!geo) return true;
        return mapBounds.contains([geo.latitude, geo.longitude]);
      })
    : filteredMeals;

  const currentUserId = Parse.User.current()?.id;
  const likes = currentUserId
    ? posts.filter((post) => (post.get("likedBy") || []).includes(currentUserId)).map((post) => post.id)
    : [];

  if (loading) {
    return (
      <div className="min-h-svh">
        <Navbar />
        <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          Loading posts...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-svh">
      <Navbar />
      <div role="alert" className="mx-auto flex max-w-md flex-col items-center gap-4 py-24 text-center">
        <p className="text-destructive">{error}</p>
        <Button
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
        </Button>
      </div>
      </div>
    );
  }

  return (
    <div className="min-h-svh">
      <Navbar />

      <main className="mx-auto w-full max-w-[1760px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5">
          <h1>Forkful Feed</h1>
          <p className="mt-1 text-muted-foreground">See what people are cooking around campus!</p>
        </div>

        {/* Filter toolbar */}
        <div className="flex flex-wrap items-end gap-4 rounded-xl border bg-card p-4 shadow-sm">
          <div className="grid gap-1.5">
            <Label htmlFor="dietary-filter">Filter Meals</Label>
            <Select value={filter} onValueChange={handleFilterChange}>
              <SelectTrigger id="dietary-filter" className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All</SelectItem>
                {DIETARY_TAGS.map((tag) => (
                  <SelectItem key={tag} value={tag}>{tag}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="transaction-filter">Transaction Type</Label>
            <Select value={transactionType} onValueChange={handleTransactionChange}>
              <SelectTrigger id="transaction-filter" className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All</SelectItem>
                {TRANSACTION_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid min-w-56 flex-1 gap-1.5">
            <Label htmlFor="meal-search">Search Meals or Cooks</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="meal-search"
                type="text"
                value={query}
                onChange={handleSearchChange}
                placeholder="Search"
                className="pl-9"
              />
            </div>
          </div>
        </div>

        {/* Airbnb-style split: cards left, sticky map right. Below 900px the
            map stacks on top with a draggable divider (--map-pane-height). */}
        <div
          className="mt-6 flex flex-col gap-4 min-[900px]:grid min-[900px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] min-[900px]:items-start min-[900px]:gap-6"
          ref={layoutRef}
          style={{ "--map-pane-height": `${mapPaneHeight}px` }}
        >
          <div className="relative isolate z-0 h-(--map-pane-height) min-h-40 w-full min-[900px]:sticky min-[900px]:top-20 min-[900px]:order-2 min-[900px]:h-[calc(100svh-6.5rem)] min-[900px]:min-h-[420px]">
            <FeedMap
              posts={filteredMeals}
              hoveredPostId={hoveredPostId}
              onHoverPost={setHoveredPostId}
              selectedPostId={selectedPostId}
              onSelectPost={setSelectedPostId}
              onBoundsChange={handleBoundsChange}
            />
          </div>

          <div
            className="-my-2 flex h-4 w-full cursor-row-resize touch-none items-center justify-center min-[900px]:hidden"
            onPointerDown={handleResizeStart}
            role="separator"
            aria-orientation="horizontal"
            aria-label="Resize map and card list"
          >
            <span className="h-1 w-12 rounded-full bg-border" aria-hidden="true" />
          </div>

          <div className="min-w-0 min-[900px]:order-1">
            <FeedList
              meals={visibleMeals}
              likes={likes}
              onLike={handleLike}
              onRequestSwap={handleSwapRequest}
              hoveredPostId={hoveredPostId}
              onHoverPost={setHoveredPostId}
              selectedPostId={selectedPostId}
              emptyMessage={
                filteredMeals.length > 0
                  ? "No meals in the current map view — pan or zoom out to see more."
                  : "No meals match your filters right now."
              }
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default Home;