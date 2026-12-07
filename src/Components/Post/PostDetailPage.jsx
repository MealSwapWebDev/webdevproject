import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Parse from "parse";
import { getPostById, likePost, unlikePost } from "../../Services/PostService.js";
import { createOrGetSwapSession } from "../../Services/SwapService.js";
import { getUserDisplayName } from "../../Services/MessageService.js";
import Navbar from "../Navigation/Navbar.jsx";
import PostActions from "../Home/PostActions.jsx";
import CommentSection from "../Home/CommentSection.jsx";
import TransactionBadge from "../Shared/TransactionBadge.jsx";
import { CalendarDays, ChevronLeft, DollarSign, Loader2, MapPin, Repeat, Users } from "lucide-react";
import { Badge } from "../ui/badge.jsx";
import { Button } from "../ui/button.jsx";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "../ui/card.jsx";
import { Separator } from "../ui/separator.jsx";
import { formatPrepDate } from "../../utils/formatPrepDate.js";
import { formatPrice } from "../../utils/formatPrice.js";

// The full single-post page: everything that doesn't fit on the
// minimalistic feed card (description, extra details, comments) lives here.
export default function PostDetailPage() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isLiked, setIsLiked] = useState(false);

  // Guards against double-firing a swap request (e.g. a fast double-click)
  // creating two SwapSession rows for the same (post, requester) pair.
  const swapRequestPendingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const loadPost = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getPostById(postId);
        if (!cancelled) {
          setPost(data);
          const currentUser = Parse.User.current();
          const likedBy = data.get("likedBy") || [];
          setIsLiked(Boolean(currentUser) && likedBy.includes(currentUser.id));
        }
      } catch (loadError) {
        console.error("Error loading post:", loadError);
        if (!cancelled) setError("Could not load this post.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPost();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  // Adds/removes the post from the current user's liked posts, persisted
  // on the Post itself (likedBy array) — same pattern as Home.jsx.
  const handleLike = async () => {
    const currentUser = Parse.User.current();

    if (!currentUser) {
      alert("Please log in to like a post.");
      return;
    }

    const alreadyLiked = isLiked;

    try {
      if (alreadyLiked) {
        await unlikePost(post.id, currentUser.id);
      } else {
        await likePost(post.id, currentUser.id);
      }

      const likedBy = post.get("likedBy") || [];
      const updatedLikedBy = alreadyLiked
        ? likedBy.filter((id) => id !== currentUser.id)
        : [...likedBy, currentUser.id];
      post.set("likedBy", updatedLikedBy);
      setIsLiked(!alreadyLiked);
    } catch (likeError) {
      console.error("Error updating like:", likeError);
      alert("Could not update like. Please try again.");
    }
  };

  // Same swap-request flow as the feed (Home.jsx's handleSwapRequest).
  const handleRequestSwap = async (id, cookName, ownerId) => {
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

    if (swapRequestPendingRef.current) {
      return;
    }
    swapRequestPendingRef.current = true;

    try {
      const session = await createOrGetSwapSession({
        postId: id,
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
      swapRequestPendingRef.current = false;
    }
  };

  if (loading) {
    return (
      <div className="min-h-svh">
        <Navbar />
        <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          Loading post...
        </p>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-svh">
        <Navbar />
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-24 text-center">
          <p role="alert" className="text-destructive">{error || "Post not found."}</p>
          <Button asChild variant="outline">
            <Link to="/">Back to feed</Link>
          </Button>
        </div>
      </div>
    );
  }

  const ownerId = post.get("userId") || null;
  const cookName = post.get("cookName") || "Unknown cook";
  const location = post.get("location") || "";
  const imageUrl = post.get("imageUrl") || null;
  const title = post.get("title") || "Untitled meal";
  const description = post.get("description") || "";
  const dietaryTags = post.get("dietaryTags") || [];
  const servingsAvailable = post.get("servingsAvailable");
  const prepDate = post.get("prepDate");
  const transactionType = post.get("transactionType");
  const swapPreference = post.get("swapPreference");
  const price = formatPrice(post.get("price"));

  return (
    <div className="min-h-svh">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4">
          <Link to="/">
            <ChevronLeft aria-hidden="true" />
            Back to feed
          </Link>
        </Button>

        {/* Listing header */}
        <h1>{title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span>
            by{" "}
            {ownerId ? (
              <Link to={`/Profile/${ownerId}`} className="font-medium text-foreground hover:underline">
                {cookName}
              </Link>
            ) : (
              <span className="font-medium text-foreground">{cookName}</span>
            )}
          </span>
          {location && (
            <>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1">
                <MapPin className="size-4" aria-hidden="true" />
                {location}
              </span>
            </>
          )}
        </p>

        <div className="mt-5 aspect-[4/3] w-full overflow-hidden rounded-2xl bg-muted sm:aspect-[16/9]">
          {imageUrl ? (
            <img src={imageUrl} alt={title} className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center text-6xl opacity-60" aria-hidden="true">
              🍽️
            </div>
          )}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
          {/* Left column: about + discussion */}
          <div className="grid gap-8">
            <section className="grid gap-4" aria-labelledby="about-heading">
              <h2 id="about-heading" className="text-lg">About this meal</h2>
              {description && <p className="leading-relaxed text-foreground/90">{description}</p>}

              {dietaryTags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {dietaryTags.map((tag) => (
                    <Badge key={tag} variant="outline">{tag}</Badge>
                  ))}
                </div>
              )}
            </section>

            <Separator />

            <CommentSection postId={post.id} />
          </div>

          {/* Right column: Airbnb-style sticky details card */}
          <Card className="gap-4 lg:sticky lg:top-20">
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2 text-base">
                Swap details
                <TransactionBadge type={transactionType} />
              </CardTitle>
            </CardHeader>

            <CardContent>
              <dl className="grid gap-3 text-sm">
                {price && (
                  <div className="flex items-start gap-3">
                    <DollarSign className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <dt className="text-muted-foreground">Price</dt>
                    <dd className="ml-auto font-medium">{price}</dd>
                  </div>
                )}
                {servingsAvailable != null && servingsAvailable !== "" && (
                  <div className="flex items-start gap-3">
                    <Users className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <dt className="text-muted-foreground">Servings available</dt>
                    <dd className="ml-auto font-medium">{servingsAvailable}</dd>
                  </div>
                )}
                {prepDate && (
                  <div className="flex items-start gap-3">
                    <CalendarDays className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <dt className="text-muted-foreground">Prepared on</dt>
                    <dd className="ml-auto font-medium">{formatPrepDate(prepDate)}</dd>
                  </div>
                )}
                {transactionType && (
                  <div className="flex items-start gap-3">
                    <Repeat className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <dt className="text-muted-foreground">Transaction type</dt>
                    <dd className="ml-auto font-medium">{transactionType}</dd>
                  </div>
                )}
                {swapPreference && (
                  <div className="grid gap-1 rounded-lg bg-muted p-3">
                    <dt className="text-muted-foreground">Looking to swap for</dt>
                    <dd className="font-medium">{swapPreference}</dd>
                  </div>
                )}
              </dl>
            </CardContent>

            <CardFooter className="border-t [.border-t]:pt-4">
              <PostActions
                postId={post.id}
                ownerId={ownerId}
                cookName={cookName}
                isLiked={isLiked}
                onLike={handleLike}
                onRequestSwap={handleRequestSwap}
              />
            </CardFooter>
          </Card>
        </div>
      </main>
    </div>
  );
}
