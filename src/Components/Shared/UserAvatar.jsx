import { cn } from "../../lib/utils.js";

const SIZES = {
  sm: "size-7 text-[0.65rem]",
  md: "size-11 text-sm",
  lg: "size-24 text-2xl",
};

// "Maria Gonzalez" -> "MG"; "maria" -> "M".
const getInitials = (name) =>
  (name || "?")
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

/**
 * Round user avatar: the photo when there is one, otherwise the user's
 * initials on the theme's soft-green background.
 */
export default function UserAvatar({ name, src, size = "md", className }) {
  const label = `${name || "User"} profile picture`;

  if (src) {
    return (
      <img
        src={src}
        alt={label}
        className={cn("shrink-0 rounded-full object-cover", SIZES[size], className)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-secondary-foreground",
        SIZES[size],
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
