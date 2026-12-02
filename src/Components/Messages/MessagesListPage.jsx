import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Parse from "parse";
import Navbar from "../Navigation/Navbar.jsx";
import { getSwapSessionsForUserId, getOtherParticipantName } from "../../Services/SwapService.js";
import "./Messages.css";

export default function MessagesListPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const currentUser = Parse.User.current();

  useEffect(() => {
    const loadSessions = async () => {
      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getSwapSessionsForUserId(currentUser.id);
        setSessions(data);
      } catch (loadError) {
        console.error("Error loading swap sessions:", loadError);
        setError("Could not load your messages. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadSessions();
  }, [currentUser]);

  return (
    <div className="messages-list-page">
      <Navbar />
      <h1>Messages</h1>

      {loading && <p>Loading your conversations...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && sessions.length === 0 && (
        <p>
          No swap chats yet — request a swap on a post from the feed to start
          one.
        </p>
      )}

      <ul className="messages-list">
        {sessions.map((session) => {
          const post = session.get("post");
          const otherUserName = getOtherParticipantName(session, currentUser.id);

          return (
            <li key={session.id} className="messages-list-item">
              <Link to={`/messages/${session.id}`}>
                <strong>{otherUserName}</strong>
                {" — "}
                {post ? post.get("title") || "a meal post" : "a meal post"}
                <span className="messages-list-status">
                  {" "}
                  ({session.get("status") || "pending"})
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
