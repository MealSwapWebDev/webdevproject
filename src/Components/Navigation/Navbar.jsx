import { Link, NavLink } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { House, LogOut, MessageCircle, Plus, User, UtensilsCrossed } from "lucide-react";
import { logoutUser, getCurrentUser } from "../../Services/AuthService.js";
import CreatePost from "../CreatePost/CreatePost.jsx";
import { Button, buttonVariants } from "../ui/button.jsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog.jsx";
import { cn } from "../../lib/utils.js";

// Ghost-button look for nav links, highlighted on the current page.
const navLinkClass = ({ isActive }) =>
  cn(
    buttonVariants({ variant: "ghost", size: "sm" }),
    isActive && "bg-secondary text-secondary-foreground"
  );

function Navbar() {
  const navigate = useNavigate();
  const [showCreatePost, setShowCreatePost] = useState(false);
  const currentUser = getCurrentUser();

  const handleLogout = async () => {
    try {
      await logoutUser();
      navigate("/auth/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
      alert("Unable to log out. Please try again.");
    }
  };

  return (
    // Sticky above page content (z-40); Leaflet maps are isolated at z-0 and
    // dialogs/dropdowns (z-50) still render above the header.
    <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
      <nav
        className="mx-auto flex min-h-16 w-full max-w-[1760px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:px-6 lg:px-8"
        aria-label="Main navigation"
      >
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-foreground">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <UtensilsCrossed className="size-4" aria-hidden="true" />
          </span>
          Campus Food
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            <House aria-hidden="true" />
            Home
          </NavLink>
          <NavLink to="/messages" className={navLinkClass}>
            <MessageCircle aria-hidden="true" />
            Messages
          </NavLink>
          <NavLink to={`/Profile/${currentUser?.id}`} className={navLinkClass}>
            <User aria-hidden="true" />
            Profile
          </NavLink>

          <Button type="button" size="sm" className="ml-1" onClick={() => setShowCreatePost(true)}>
            <Plus aria-hidden="true" />
            Post
          </Button>

          <Button type="button" variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut aria-hidden="true" />
            Log out
          </Button>
        </div>
      </nav>

      {/* Closing unmounts CreatePost, so its form resets each time, same as
          the old modal (which rendered nothing while closed). */}
      <Dialog open={showCreatePost} onOpenChange={setShowCreatePost}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl">Create a Food Post</DialogTitle>
            <DialogDescription>
              Share a meal you've cooked so others nearby can swap for it or buy it.
            </DialogDescription>
          </DialogHeader>
          <CreatePost onCancel={() => setShowCreatePost(false)} />
        </DialogContent>
      </Dialog>
    </header>
  );
}

export default Navbar;
