// import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import ProfileHeader from "./ProfileHeader";
import ProfileGrid from "./ProfileGrid";
import Navbar from "../Navigation/Navbar.jsx";
import { Separator } from "../ui/separator.jsx";
import { getCurrentUser } from "../../Services/AuthService.js";

export default function ProfilePage() {

    const { userId: routeUserId } = useParams();
    const currentUser = getCurrentUser();
    // No :userId in the route (or it's missing) falls back to your own profile.
    const profileUserId = routeUserId || currentUser?.id;

    return (
        <div className="profilePage min-h-svh">
            <Navbar />

            <main className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-6 sm:px-6">
                <h1 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
                    This is the Profile Page
                </h1>

                <ProfileHeader userId={profileUserId} viewerId={currentUser?.id} />
                <Separator />
                <ProfileGrid userId={profileUserId} />
            </main>
        </div>
    );
}



