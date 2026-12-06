// import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import ProfileHeader from "./ProfileHeader";
import ProfileGrid from "./ProfileGrid";
import Navbar from "../Navigation/Navbar.jsx";
import { getCurrentUser } from "../../Services/AuthService.js";

export default function ProfilePage() {

    const { userId: routeUserId } = useParams();
    const currentUser = getCurrentUser();
    // No :userId in the route (or it's missing) falls back to your own profile.
    const profileUserId = routeUserId || currentUser?.id;

    return (
        <div className="profilePage">
            <Navbar />
            <h1>This is the Profile Page</h1>

            <ProfileHeader userId={profileUserId} viewerId={currentUser?.id} />
            <hr />
            <ProfileGrid userId={profileUserId} />
        </div>
    );
}



