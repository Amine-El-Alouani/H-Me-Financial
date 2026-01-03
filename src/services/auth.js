

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updatePassword,
    reauthenticateWithCredential,
    EmailAuthProvider,
    sendPasswordResetEmail,
} from "firebase/auth";
import { auth } from "./firebaseConfig";


const getAuthErrorMessage = (errorCode) => {
    const errorMessages = {
        
        "auth/email-already-in-use": "This email is already registered. Please try logging in instead.",
        "auth/invalid-email": "Please enter a valid email address.",
        "auth/operation-not-allowed": "Email/password accounts are not enabled. Please contact support.",
        "auth/weak-password": "Password is too weak. Please use at least 6 characters.",

        
        "auth/user-disabled": "This account has been disabled. Please contact support.",
        "auth/user-not-found": "No account found with this email. Please register first.",
        "auth/wrong-password": "Incorrect password. Please try again.",
        "auth/invalid-credential": "Invalid email or password. Please try again.",
        "auth/too-many-requests": "Too many failed attempts. Please try again later.",

        
        "auth/network-request-failed": "Network error. Please check your internet connection.",

        
        default: "An unexpected error occurred. Please try again.",
    };

    return errorMessages[errorCode] || errorMessages["default"];
};


export const registerUser = async (email, password) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        console.log("[Auth] User registered successfully:", user.uid);

        return {
            success: true,
            user: {
                uid: user.uid,
                email: user.email,
                emailVerified: user.emailVerified,
                createdAt: user.metadata.creationTime,
            },
        };
    } catch (error) {
        console.error("[Auth] Registration error:", error.code, error.message);

        return {
            success: false,
            error: getAuthErrorMessage(error.code),
        };
    }
};


export const loginUser = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        console.log("[Auth] User logged in successfully:", user.uid);

        return {
            success: true,
            user: {
                uid: user.uid,
                email: user.email,
                emailVerified: user.emailVerified,
                lastLoginAt: user.metadata.lastSignInTime,
            },
        };
    } catch (error) {
        console.error("[Auth] Login error:", error.code, error.message);

        return {
            success: false,
            error: getAuthErrorMessage(error.code),
        };
    }
};


export const logout = async () => {
    try {
        await signOut(auth);

        console.log("[Auth] User logged out successfully");

        return {
            success: true,
        };
    } catch (error) {
        console.error("[Auth] Logout error:", error.code, error.message);

        return {
            success: false,
            error: getAuthErrorMessage(error.code),
        };
    }
};


export const changePassword = async (currentPassword, newPassword) => {
    try {
        const user = auth.currentUser;

        if (!user) {
            return {
                success: false,
                error: "No user is currently logged in.",
            };
        }

        
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);

        
        await updatePassword(user, newPassword);

        console.log("[Auth] Password changed successfully");

        return {
            success: true,
        };
    } catch (error) {
        console.error("[Auth] Change password error:", error.code, error.message);

        
        if (error.code === "auth/wrong-password" || error.code === "auth/invalid-credential") {
            return {
                success: false,
                error: "Current password is incorrect.",
            };
        }

        return {
            success: false,
            error: getAuthErrorMessage(error.code),
        };
    }
};


export const resetPassword = async (email) => {
    try {
        await sendPasswordResetEmail(auth, email);

        console.log("[Auth] Password reset email sent to:", email);

        return {
            success: true,
        };
    } catch (error) {
        console.error("[Auth] Reset password error:", error.code, error.message);

        return {
            success: false,
            error: getAuthErrorMessage(error.code),
        };
    }
};

export default {
    registerUser,
    loginUser,
    logout,
    changePassword,
    resetPassword,
};
