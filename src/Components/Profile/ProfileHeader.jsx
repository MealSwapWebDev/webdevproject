import { useState, useEffect } from "react";
import { getCurrentUser } from "../../Services/AuthService.js";
import {
  getUserProfile,
  ensureUserProfile,
  updateUserProfile,
  uploadProfilePicture,
} from "../../Services/UserProfileService.js";
import { getFollowCounts, isFollowing, followUser, unfollowUser } from "../../Services/FollowService.js";
import ImageCropModal from "../Shared/ImageCropModal.jsx";
import PhotoDropzone from "../Shared/PhotoDropzone.jsx";
import UserAvatar from "../Shared/UserAvatar.jsx";
import FollowListDialog from "./FollowListDialog.jsx";
import { Loader2, Pencil, UserCheck, UserPlus } from "lucide-react";
import { Button } from "../ui/button.jsx";
import { Card, CardContent } from "../ui/card.jsx";
import { Input } from "../ui/input.jsx";
import { Label } from "../ui/label.jsx";
import { Textarea } from "../ui/textarea.jsx";

// Builds a display name from a UserProfile row, falling back to its
// username, then to a generic placeholder.
const getDisplayName = (profile) => {
  if (!profile) {
    return "Unknown user";
  }

  const fullName = `${profile.get("firstName") || ""} ${profile.get("lastName") || ""}`.trim();
  return fullName || profile.get("username") || "Unknown user";
};

export default function ProfileHeader({ userId, viewerId }) {
  const [profile, setProfile] = useState(null);
  const [counts, setCounts] = useState({ followerCount: 0, followingCount: 0 });
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [followBusy, setFollowBusy] = useState(false);

  // Edit-profile form state (own profile only).
  const [isEditing, setIsEditing] = useState(false);
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editAvatarFile, setEditAvatarFile] = useState(null);
  const [editAvatarPreview, setEditAvatarPreview] = useState("");
  const [pendingAvatarFile, setPendingAvatarFile] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [editError, setEditError] = useState("");

  // Which follow list dialog (if any) is open: "followers", "following", or null.
  const [followListMode, setFollowListMode] = useState(null);

  const isOwnProfile = Boolean(viewerId && userId && viewerId === userId);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    const loadProfile = async () => {
      setLoading(true);

      try {
        let profileResult = await getUserProfile(userId);

        // Backfill for sessions that were already logged in before this
        // account ever got a UserProfile row (ensureUserProfile normally
        // runs at login/signup — see AuthService.js).
        if (!profileResult && isOwnProfile) {
          const currentUser = getCurrentUser();
          if (currentUser) {
            profileResult = await ensureUserProfile(currentUser);
          }
        }

        const [countsResult, followingResult] = await Promise.all([
          getFollowCounts(userId),
          isOwnProfile ? Promise.resolve(false) : isFollowing(viewerId, userId),
        ]);

        if (cancelled) return;

        setProfile(profileResult);
        setCounts(countsResult);
        setFollowing(Boolean(followingResult));
      } catch (error) {
        console.error("Error loading profile:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [userId, viewerId, isOwnProfile]);

  // Preview the newly-picked avatar file, same pattern as CreatePost's
  // meal-photo preview (setting state in the effect is intentional there too).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!editAvatarFile) {
      setEditAvatarPreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(editAvatarFile);
    setEditAvatarPreview(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [editAvatarFile]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleFollowToggle = async () => {
    if (!viewerId || isOwnProfile || followBusy) return;

    setFollowBusy(true);

    try {
      if (following) {
        await unfollowUser(viewerId, userId);
        setFollowing(false);
        setCounts((prev) => ({ ...prev, followerCount: Math.max(0, prev.followerCount - 1) }));
      } else {
        const viewer = getCurrentUser();
        const followerName = viewer
          ? `${viewer.get("firstName") || ""} ${viewer.get("lastName") || ""}`.trim() || viewer.get("username")
          : "Unknown user";

        await followUser({
          followerId: viewerId,
          followerName,
          followingId: userId,
          followingName: getDisplayName(profile),
        });
        setFollowing(true);
        setCounts((prev) => ({ ...prev, followerCount: prev.followerCount + 1 }));
      }
    } catch (error) {
      console.error("Error updating follow status:", error);
      alert("Could not update follow status. Please try again.");
    } finally {
      setFollowBusy(false);
    }
  };

  const startEditing = () => {
    setEditFirstName(profile?.get("firstName") || "");
    setEditLastName(profile?.get("lastName") || "");
    setEditBio(profile?.get("bio") || "");
    setEditAvatarFile(null);
    setEditError("");
    setIsEditing(true);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setEditError("");

    try {
      const avatarUrl = editAvatarFile ? await uploadProfilePicture(editAvatarFile) : undefined;

      await updateUserProfile(userId, {
        firstName: editFirstName,
        lastName: editLastName,
        bio: editBio,
        ...(avatarUrl ? { avatarUrl } : {}),
      });

      const refreshed = await getUserProfile(userId);
      setProfile(refreshed);
      setIsEditing(false);
    } catch (error) {
      console.error("Error saving profile:", error);
      setEditError("Could not save your profile. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading) {
    return (
      <p className="flex items-center gap-2 py-10 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        Loading profile...
      </p>
    );
  }

  const displayName = getDisplayName(profile);
  const avatarUrl = profile?.get("avatarUrl");

  return (
    <Card>
      <CardContent className="flex flex-col gap-6 sm:flex-row sm:items-start">
        <UserAvatar name={displayName} src={avatarUrl} size="lg" className="ring-4 ring-secondary" />

        <div className="grid min-w-0 flex-1 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl">{displayName}</h1>

            {!isOwnProfile && viewerId && (
              <Button
                type="button"
                variant={following ? "outline" : "default"}
                onClick={handleFollowToggle}
                disabled={followBusy}
              >
                {following ? <UserCheck aria-hidden="true" /> : <UserPlus aria-hidden="true" />}
                {following ? "Unfollow" : "Follow"}
              </Button>
            )}

            {isOwnProfile && !isEditing && (
              <Button type="button" variant="outline" onClick={startEditing}>
                <Pencil aria-hidden="true" />
                Edit Profile
              </Button>
            )}
          </div>

          {profile?.get("bio") && <p className="text-foreground/90">{profile.get("bio")}</p>}

          <p className="flex gap-4 text-sm text-muted-foreground">
            <button
              type="button"
              onClick={() => setFollowListMode("followers")}
              className="hover:underline"
            >
              <strong className="text-foreground">{counts.followerCount}</strong> Followers
            </button>
            <button
              type="button"
              onClick={() => setFollowListMode("following")}
              className="hover:underline"
            >
              <strong className="text-foreground">{counts.followingCount}</strong> Following
            </button>
          </p>

          <FollowListDialog
            userId={userId}
            mode={followListMode}
            open={Boolean(followListMode)}
            onOpenChange={(isOpen) => setFollowListMode(isOpen ? followListMode : null)}
          />

          {isOwnProfile && isEditing && (
            <form onSubmit={handleProfileSave} className="edit-profile-form mt-2 grid gap-4 rounded-xl border bg-muted/40 p-4">
              <div className="flex flex-wrap items-center gap-4">
                {editAvatarPreview && (
                  <img
                    src={editAvatarPreview}
                    alt="New profile picture preview"
                    className="size-20 rounded-full object-cover"
                  />
                )}
                <div className="grid gap-2">
                  <Label htmlFor="edit-avatar">Profile Picture</Label>
                  <PhotoDropzone
                    id="edit-avatar"
                    label="Choose a photo"
                    variant="replace"
                    onFileSelected={setPendingAvatarFile}
                  />
                </div>
              </div>

              {pendingAvatarFile && (
                <ImageCropModal
                  imageFile={pendingAvatarFile}
                  aspect={1}
                  cropShape="round"
                  onCancel={() => setPendingAvatarFile(null)}
                  onConfirm={(croppedFile) => {
                    setEditAvatarFile(croppedFile);
                    setPendingAvatarFile(null);
                  }}
                />
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="edit-first-name">First Name</Label>
                  <Input
                    id="edit-first-name"
                    type="text"
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    required
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="edit-last-name">Last Name</Label>
                  <Input
                    id="edit-last-name"
                    type="text"
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="edit-bio">Bio</Label>
                <Textarea
                  id="edit-bio"
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  placeholder="Tell people a bit about yourself"
                />
              </div>

              {editError && (
                <p role="alert" className="text-sm text-destructive">
                  {editError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => setIsEditing(false)} disabled={savingProfile}>
                  Cancel
                </Button>
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {savingProfile ? "Saving..." : "Save"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
