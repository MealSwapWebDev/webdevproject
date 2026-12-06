import Home from "./Home/Home.jsx";
import Profile from "./Profile/ProfilePage.jsx";
import PostDetailPage from "./Post/PostDetailPage.jsx";
import MessagesListPage from "./Messages/MessagesListPage.jsx";
import SwapChatPage from "./Messages/SwapChatPage.jsx";
import ConversationPage from "./Messages/ConversationPage.jsx";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../Services/ProtectedRoute.jsx";
import AuthLogin from "./Auth/AuthLogin.jsx";
import AuthRegister from "./Auth/AuthRegister.jsx";
import Auth from "./Auth/Auth.jsx";
import { Navigate } from "react-router-dom";

const Components = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<ProtectedRoute element={Home} />} />
        <Route path="/Profile/:userId" element={<ProtectedRoute element={Profile} />} />
        <Route path="/post/:postId" element={<ProtectedRoute element={PostDetailPage} />} />
        <Route path="/messages" element={<ProtectedRoute element={MessagesListPage} />} />
        <Route path="/messages/:swapId" element={<ProtectedRoute element={SwapChatPage} />} />
        <Route path="/messages/dm/:otherUserId" element={<ProtectedRoute element={ConversationPage} />} />

        {/* Future routes can be added here as needed
        - creating account
        - making post
        - login */}

        <Route path="/auth" element={<Auth />} />
        <Route path="/auth/login" element={<AuthLogin />} />
        <Route path="/auth/register" element={<AuthRegister />} />
        <Route path="*" element={<Navigate to="/auth" replace />} />
      </Routes>
    </Router>
  );
};

export default Components;