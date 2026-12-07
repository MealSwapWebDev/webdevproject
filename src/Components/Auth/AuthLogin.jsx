import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { checkUserAuth, loginUser } from "../../Services/AuthService.js";
import AuthForm from "./AuthForm.jsx";
import AuthCard from "./AuthCard.jsx";
import { Button } from "../ui/button.jsx";


const AuthLogin = () => {
    const navigate = useNavigate();

    // Create state hook for current user
    const [currentUser, setCurrentUser] = useState({
        email: "",
        password: "",
    });
    
    // Redirect already authenticated users back to home
    useEffect(() => {
        if (checkUserAuth()) {
            alert("You are already logged in");
            navigate("/");
        }
    }, [navigate]);
    
    const onSubmitHandler = async (e) => {
        e.preventDefault();
        if (!currentUser ) return;
        try {
            await loginUser(currentUser);
            navigate("/", { replace: true });
        } catch (error) {
            console.error("Login failed:", error);
            alert("Unable to log in. Please check your email and password.");
        }
    }

    const onChangeHandler = (e) => {
        e.preventDefault();
        const { name, value: newValue } = e.target;
        setCurrentUser((user) => ({...user, [name]: newValue}));
    };

    return (
        <AuthCard
            title="Login"
            description="Welcome back to Campus Food."
            footer={
                <>
                    New here?
                    <Button type="button" variant="link" className="h-auto p-0" onClick={() => navigate("/auth/register")}>
                        Register
                    </Button>
                </>
            }
        >
            <AuthForm user={currentUser} isLogin={true} onSubmit={onSubmitHandler} onChildChange={onChangeHandler} />
        </AuthCard>
    );
};
export default AuthLogin;