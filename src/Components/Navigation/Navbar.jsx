import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { logoutUser, getCurrentUser } from "../../Services/AuthService.js";
import styles from "./Navbar.module.css";
import CreatePost from "../CreatePost/CreatePost.jsx";
import CreatePostModal from "../CreatePost/CreatePostModal.jsx";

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
    <>
    <nav className={styles.navigation} aria-label="Main navigation">
      <Link className={styles.logo} to="/">
        Campus Food
      </Link>

      <div className={styles.links}>
        <Link className={styles.link} to="/"> Home </Link>
        <Link className={styles.link} to="/messages"> Messages </Link>
        <Link className={styles.link} to={`/Profile/${currentUser?.id}`}> Profile </Link>

        <button className={styles.link} type="button" onClick={() => setShowCreatePost(true)}>
          + Post
        </button>

        <button className={styles.link} type="button" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </nav>

    <CreatePostModal isOpen={showCreatePost} onClose={() => setShowCreatePost(false)}>
      <CreatePost onCancel={() => setShowCreatePost(false)} />
    </CreatePostModal>
    </>
  );
}

export default Navbar;