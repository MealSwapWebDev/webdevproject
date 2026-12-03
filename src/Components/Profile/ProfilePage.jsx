// import React, { useState, useEffect } from "react";
import ProfileHeader from "./ProfileHeader";
import ProfileGrid from "./ProfileGrid";
import Navbar from "../Navigation/Navbar.jsx";
import { getCurrentUser } from "../../Services/AuthService.js";

export default function ProfilePage() {

    const currentUser = getCurrentUser();
    const userId = currentUser?.id;

    return (
        <div className="profilePage">
            <Navbar />
            <h1>This is the Profile Page</h1>

            <ProfileHeader userId={userId} />
            <hr />
            <ProfileGrid userId={userId} />
        </div>
    );
}



