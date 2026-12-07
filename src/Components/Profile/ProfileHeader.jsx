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
    return <p>Loading profile...</p>;
  }

  const displayName = getDisplayName(profile);

  return (
    <div>
      <img
        src={profile?.get("avatarUrl") || "temp/path"}
        alt={`${displayName} profile picture`}
        style={{ width: "100px", height: "100px", borderRadius: "50%", objectFit: "cover" }}
      />
      <h1>{displayName}</h1>

      {profile?.get("bio") && <p>{profile.get("bio")}</p>}

      <p>
        <strong>{counts.followerCount}</strong> Followers · <strong>{counts.followingCount}</strong> Following
      </p>

      {!isOwnProfile && viewerId && (
        <button type="button" onClick={handleFollowToggle} disabled={followBusy}>
          {following ? "Unfollow" : "Follow"}
        </button>
      )}

      {isOwnProfile && !isEditing && (
        <button type="button" onClick={startEditing}>
          Edit Profile
        </button>
      )}

      {isOwnProfile && isEditing && (
        <form onSubmit={handleProfileSave} className="edit-profile-form">
          <label htmlFor="edit-avatar">Profile Picture</label>
          <input
            id="edit-avatar"
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files[0] || null;
              if (file) setPendingAvatarFile(file);
              e.target.value = "";
            }}
          />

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

          {editAvatarPreview && (
            <img
              src={editAvatarPreview}
              alt="New profile picture preview"
              style={{ width: "100px", height: "100px", borderRadius: "50%", objectFit: "cover" }}
            />
          )}

          <label htmlFor="edit-first-name">First Name</label>
          <input
            id="edit-first-name"
            type="text"
            value={editFirstName}
            onChange={(e) => setEditFirstName(e.target.value)}
            required
          />

          <label htmlFor="edit-last-name">Last Name</label>
          <input
            id="edit-last-name"
            type="text"
            value={editLastName}
            onChange={(e) => setEditLastName(e.target.value)}
            required
          />

          <label htmlFor="edit-bio">Bio</label>
          <textarea
            id="edit-bio"
            value={editBio}
            onChange={(e) => setEditBio(e.target.value)}
            placeholder="Tell people a bit about yourself"
          />

          {editError && <p role="alert">{editError}</p>}

          <button type="submit" disabled={savingProfile}>
            {savingProfile ? "Saving..." : "Save"}
          </button>
          <button type="button" onClick={() => setIsEditing(false)} disabled={savingProfile}>
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}
