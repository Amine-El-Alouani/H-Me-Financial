

import React, { createContext, useState, useEffect, useContext } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../services/firebaseConfig";
import { registerUser, loginUser, logout } from "../services/auth";


const AuthContext = createContext(null);


export const AuthProvider = ({ children }) => {
    
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    
    useEffect(() => {
        console.log("[AuthContext] Setting up auth state listener...");

        const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
            if (firebaseUser) {
                
                console.log("[AuthContext] User authenticated:", firebaseUser.uid);
                setUser({
                    uid: firebaseUser.uid,
                    email: firebaseUser.email,
                    emailVerified: firebaseUser.emailVerified,
                    displayName: firebaseUser.displayName,
                    photoURL: firebaseUser.photoURL,
                });
            } else {
                
                console.log("[AuthContext] No user authenticated");
                setUser(null);
            }
            setIsLoading(false);
        });

        
        return () => {
            console.log("[AuthContext] Cleaning up auth listener");
            unsubscribe();
        };
    }, []);

    
    const register = async (email, password) => {
        setIsLoading(true);
        setError(null);

        const result = await registerUser(email, password);

        if (!result.success) {
            setError(result.error);
        }

        setIsLoading(false);
        return result;
    };

    
    const login = async (email, password) => {
        setIsLoading(true);
        setError(null);

        const result = await loginUser(email, password);

        if (!result.success) {
            setError(result.error);
        }

        setIsLoading(false);
        return result;
    };

    
    const signOut = async () => {
        setIsLoading(true);
        setError(null);

        const result = await logout();

        if (!result.success) {
            setError(result.error);
        }

        setIsLoading(false);
        return result;
    };

    
    const clearError = () => {
        setError(null);
    };

    
    const value = {
        
        user,
        isLoading,
        isAuthenticated: !!user,
        error,

        
        register,
        login,
        signOut,
        clearError,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};


export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }

    return context;
};

export default AuthContext;
